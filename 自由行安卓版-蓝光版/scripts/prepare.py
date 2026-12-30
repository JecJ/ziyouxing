from pathlib import Path
import gzip, shutil, json, hashlib, zipfile
root=Path(__file__).resolve().parent.parent
desktop=root.parent/'自由行-蓝光版'
for abi,arch in [('arm64-v8a','arm64-v8'),('x86_64','amd64')]:
    target=root/'native'/abi
    target.mkdir(parents=True,exist_ok=True)
    (target/'libmihomo.so').write_bytes(gzip.decompress((root/'downloads'/f'mihomo-{arch}.gz').read_bytes()))
    for lib in (root/'tools/libv2ray/jni'/abi).glob('*.so'): shutil.copy2(lib,target/lib.name)
if desktop.exists():
    for file in ['geoip.dat','geosite.dat']:shutil.copy2(desktop/'resources'/file,root/'assets'/file)
    shutil.copy2(desktop/'assets/icon.png',root/'res/mipmap-xxxhdpi/ic_launcher.png')
    shutil.copy2(desktop/'assets/logo.svg',root/'assets/web/logo.svg')
    for file in ['mihomo.txt','Xray-core.txt']:shutil.copy2(desktop/'resources/licenses'/file,root/'assets/licenses'/file)
    for file in ['mihomo-v1.19.36.zip','Xray-core-v26.12.22.zip']:shutil.copy2(desktop/'resources/source'/file,root/'assets/source'/file)
shutil.copy2(root/'downloads/lib-source.zip',root/'assets/source/AndroidLibXrayLite-v26.12.22.zip')
shutil.copy2(root/'downloads/libv2ray-sources.jar',root/'assets/source/libv2ray-sources.jar')
license_file=root/'tools/lib-source/AndroidLibXrayLite-26.12.22/LICENSE'
if license_file.exists():shutil.copy2(license_file,root/'assets/licenses/AndroidLibXrayLite.txt')
if desktop.exists():shutil.copy2(desktop/'LICENSE',root/'LICENSE')
with zipfile.ZipFile(root/'downloads/snakeyaml.jar') as jar:
    for name in jar.namelist():
        if name.upper().startswith('META-INF/') and ('LICENSE' in name.upper() or 'NOTICE' in name.upper()):
            (root/'assets/licenses'/('SnakeYAML-'+Path(name).name)).write_bytes(jar.read(name))
import tarfile
singHashes={'sing-box-1.14.12-android-amd64.tar.gz': '13c91f222d096c40540d4d1619c814fcbae03cbc1d11a762d814a52761f19bb9', 'sing-box-1.14.12-android-arm64.tar.gz': '21ecf9dd0530d0498bd1e1d18a348754c5ee94b3cd0cb0c902b6653e97f4a070'}
for abi,arch in [('arm64-v8a','arm64'),('x86_64','amd64')]:
    archive=root/'downloads'/f'sing-box-1.14.12-android-{arch}.tar.gz'
    if hashlib.sha256(archive.read_bytes()).hexdigest()!=singHashes[archive.name]:raise ValueError('sing-box checksum mismatch')
    with tarfile.open(archive) as bundle:
        binary=bundle.extractfile(archive.name[:-7]+'/sing-box').read()
        if binary[:4]!=b'\x7fELF' or int.from_bytes(binary[18:20],'little')!=(183 if arch=='arm64' else 62):raise ValueError('sing-box ABI mismatch')
        (root/'native'/abi/'libsingbox.so').write_bytes(binary)
manifest={'versions':{'sing-box':'v1.14.12','Mihomo':'v1.19.36','AndroidLibXrayLite':'v26.12.22','Xray':'cb0b20ee851d','SnakeYAML':'2.4'},'files':{}}
for name in ['geoip.dat','geosite.dat']:manifest['files']['assets/'+name]=hashlib.sha256((root/'assets'/name).read_bytes()).hexdigest()
for f in sorted((root/'native').rglob('*.so')):manifest['files'][str(f.relative_to(root))]=hashlib.sha256(f.read_bytes()).hexdigest()
(root/'assets/core-manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')
print('Native libraries, routing assets and sources prepared')
