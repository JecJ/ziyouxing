"""Build macOS install ZIPs on Windows, preserving Electron's Unix modes/symlinks.

No pretend DMG or Developer ID signature: the bundled installer performs ad-hoc
signing on the destination Mac, verifies it, then installs the app atomically.
"""
import copy
import gzip
import hashlib
import io
import json
import pathlib
import plistlib
import stat
import struct
import zipfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
CACHE = ROOT / '.mac-cache'
DIST = ROOT / 'dist'
DIST.mkdir(exist_ok=True)
VERSION = json.loads((ROOT / 'package.json').read_text(encoding='utf-8'))['version']
DOWNLOADS = json.loads((CACHE / 'downloads.json').read_text(encoding='utf-8'))


def sha(data):
    return hashlib.sha256(data).hexdigest()


def write(z, name, data, mode=0o100644):
    item = zipfile.ZipInfo(name)
    item.create_system = 3
    item.external_attr = mode << 16
    item.compress_type = zipfile.ZIP_DEFLATED
    z.writestr(item, data)


def add_tree(z, directory, prefix):
    for file in sorted(directory.rglob('*')):
        if file.is_file():
            write(z, prefix + file.relative_to(directory).as_posix(), file.read_bytes())


def make_source():
    output = DIST / f'Ziyouxing-{VERSION}-source.zip'
    with zipfile.ZipFile(output, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=6) as z:
        for folder in ['src', 'ui', 'assets', 'scripts', 'test', 'resources']:
            for file in sorted((ROOT / folder).rglob('*')):
                if file.is_file() and file.suffix != '.exe' and '__pycache__' not in file.parts:
                    write(z, file.relative_to(ROOT).as_posix(), file.read_bytes(), 0o100755 if file.suffix == '.command' else 0o100644)
        for name in ['package.json', 'package-lock.json', 'LICENSE', 'THIRD-PARTY-NOTICES.txt', 'MAC_README.txt']:
            write(z, name, (ROOT / name).read_bytes())
        write(z, 'downloads.json', json.dumps(DOWNLOADS, indent=2).encode())
    return output


def build(arch, source):
    prefix = f'自由行-macOS-{arch}/'
    app = prefix + '自由行.app/'
    out = DIST / f'Ziyouxing-{VERSION}-macOS-{arch}.zip'
    electron_file = CACHE / f'electron-v45.6.0-darwin-{arch}.zip'
    m_name = 'mihomo-darwin-arm64-v1.19.36.gz' if arch == 'arm64' else 'mihomo-darwin-amd64-compatible-v1.19.36.gz'
    x_name = 'Xray-macos-arm64-v8a.zip' if arch == 'arm64' else 'Xray-macos-64.zip'
    m_binary = gzip.decompress((CACHE / m_name).read_bytes())
    with zipfile.ZipFile(CACHE / x_name) as x_zip:
        x_binary = x_zip.read('xray')
    import tarfile
    sb_name='sing-box-1.14.12-darwin-'+('arm64' if arch=='arm64' else 'amd64')
    with tarfile.open(CACHE/(sb_name+'.tar.gz')) as bundle:
        sb_binary=bundle.extractfile(sb_name+'/sing-box').read()
    expected_cpu = 0x0100000c if arch == 'arm64' else 0x01000007
    for name, binary in [('mihomo', m_binary), ('xray', x_binary), ('sing-box', sb_binary)]:
        assert binary[:4] == b'\xcf\xfa\xed\xfe', f'{name}: not Mach-O 64'
        assert struct.unpack('<I', binary[4:8])[0] == expected_cpu, f'{name}: wrong architecture'
    print('Packaging ' + arch, flush=True)
    with zipfile.ZipFile(electron_file) as runtime, zipfile.ZipFile(out, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=6) as z:
        for original in runtime.infolist():
            if not original.filename.startswith('Electron.app/'):
                continue
            relative = original.filename[len('Electron.app/'):]
            if relative in ['Contents/Resources/default_app.asar', 'Contents/Info.plist'] or relative.startswith('Contents/_CodeSignature/'):
                continue
            item = copy.copy(original)
            item.filename = app + relative
            z.writestr(item, runtime.read(original))
        info = plistlib.loads(runtime.read('Electron.app/Contents/Info.plist'))
        info.update(CFBundleName='自由行', CFBundleDisplayName='自由行', CFBundleIdentifier='app.ziyouxing.desktop.mac',
                    CFBundleShortVersionString=VERSION.split('-')[0], CFBundleVersion=VERSION.split('-')[0], CFBundleIconFile='ziyouxing.icns',
                    NSCameraUsageDescription='用于扫描节点或订阅二维码。', NSHighResolutionCapable=True)
        write(z, app + 'Contents/Info.plist', plistlib.dumps(info))
        write(z, app + 'Contents/Resources/ziyouxing.icns', (ROOT / 'assets/ziyouxing.icns').read_bytes())
        app_dir = app + 'Contents/Resources/app/'
        for folder in ['src', 'ui', 'assets']:
            add_tree(z, ROOT / folder, app_dir + folder + '/')
        for name in ['package.json', 'LICENSE', 'THIRD-PARTY-NOTICES.txt']:
            write(z, app_dir + name, (ROOT / name).read_bytes())
        for dep in ['yaml', 'jsqr', 'qrcode-generator', 'zxing-wasm', '@types/emscripten']:
            add_tree(z, ROOT / 'node_modules' / dep, app_dir + 'node_modules/' + dep + '/')
        cores = app + 'Contents/Resources/cores/'
        write(z, cores + 'sing-box', sb_binary, 0o100755)
        write(z, cores + 'mihomo', m_binary, 0o100755)
        write(z, cores + 'xray', x_binary, 0o100755)
        for name in ['cn-domain.mrs', 'cn-ip.mrs', 'geoip.dat', 'geosite.dat']:
            write(z, cores + name, (ROOT / 'resources' / name).read_bytes())
        for folder in ['licenses', 'source']:
            add_tree(z, ROOT / 'resources' / folder, cores + folder + '/')
        manifest = {'version': VERSION, 'arch': arch, 'macOSMinimum': info.get('LSMinimumSystemVersion'),
                    'signing': 'ad-hoc signature created and verified by installer on destination Mac',
                    'developerID': False, 'notarized': False, 'macRuntimeTested': False,
                    'downloads': [item for item in DOWNLOADS if item['name'] in [electron_file.name, m_name, x_name]],
                    'routingData': {name: sha((ROOT / 'resources' / name).read_bytes())
                                    for name in ['geoip.dat','geosite.dat','cn-domain.mrs','cn-ip.mrs']},
                    'binaries': {'mihomo': sha(m_binary), 'xray': sha(x_binary), 'sing-box': sha(sb_binary)}}
        write(z, cores + 'manifest.json', json.dumps(manifest, indent=2).encode())
        for name in ['安装自由行.command', '恢复系统代理.command']:
            write(z, prefix + name, (ROOT / 'scripts' / name).read_bytes().replace(b'\r\n', b'\n'), 0o100755)
        write(z, prefix + '架构.txt', ('arm64\n' if arch == 'arm64' else 'x86_64\n').encode())
        write(z, prefix + '先看这里.txt', (ROOT / 'MAC_README.txt').read_bytes())
        write(z, prefix + source.name, source.read_bytes())
        write(z, prefix + 'build-manifest.json', json.dumps(manifest, indent=2).encode())
    with zipfile.ZipFile(out) as z:
        assert z.testzip() is None
        for name in ['mihomo', 'xray', 'sing-box']:
            assert stat.S_IMODE(z.getinfo(cores + name).external_attr >> 16) == 0o755
        assert stat.S_IMODE(z.getinfo(prefix + '安装自由行.command').external_attr >> 16) == 0o755
        symlinks = [item for item in z.infolist() if stat.S_ISLNK(item.external_attr >> 16)]
        assert len(symlinks) == 14
        assert not any(item.filename.endswith('.exe') for item in z.infolist())
        main = z.read(app + 'Contents/MacOS/Electron')
        assert struct.unpack('<I', main[4:8])[0] == expected_cpu
        manifest['archiveChecks'] = {'crc': 'passed', 'symlinks': len(symlinks), 'machoArch': arch, 'executableModes': 'passed'}
    print(f'Ready {out.name} ({out.stat().st_size / 1024**2:.1f} MiB)', flush=True)
    return {'file': out.name, 'sha256': sha(out.read_bytes()), 'size': out.stat().st_size, **manifest}


if __name__ == '__main__':
    # Refuse cache tampering; all release archives have upstream SHA-256 digests.
    for item in DOWNLOADS:
        assert item.get('upstreamDigest') == 'sha256:' + sha((CACHE / item['name']).read_bytes())
    source = make_source()
    report = [build(arch, source) for arch in ['arm64', 'x64']]
    (DIST / 'build-report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    files = [source] + [DIST / item['file'] for item in report]
    (DIST / 'SHA256SUMS.txt').write_text('\n'.join(f'{sha(file.read_bytes())}  {file.name}' for file in files) + '\n', encoding='utf-8')
