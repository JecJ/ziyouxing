"""Download pinned official macOS runtime and cores with GitHub asset digests."""
import concurrent.futures, hashlib, json, pathlib, urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[1]
CACHE = ROOT / '.mac-cache'
CACHE.mkdir(exist_ok=True)
UA = {'User-Agent': 'Ziyouxing-local-mac-build'}

def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=90)

def release(repo, tag):
    with get(f'https://api.github.com/repos/{repo}/releases/tags/{tag}') as response:
        return json.load(response)

def download(item):
    dest = CACHE / item['name']
    expected = item.get('digest')
    if not dest.exists() or (expected and 'sha256:' + hashlib.sha256(dest.read_bytes()).hexdigest() != expected):
        part = dest.with_suffix(dest.suffix + '.part')
        print('Downloading ' + item['name'], flush=True)
        with get(item['browser_download_url']) as response, part.open('wb') as output:
            while chunk := response.read(1024 * 1024):
                output.write(chunk)
        part.replace(dest)
    digest = hashlib.sha256(dest.read_bytes()).hexdigest()
    if expected and expected != 'sha256:' + digest:
        raise ValueError('Checksum mismatch: ' + item['name'])
    print('Ready ' + item['name'], flush=True)
    return {'name': item['name'], 'url': item['browser_download_url'], 'sha256': digest, 'upstreamDigest': expected}

if __name__ == '__main__':
    selected = []
    specs = [
        ('electron/electron', 'v45.6.0', ['electron-v45.6.0-darwin-arm64.zip', 'electron-v45.6.0-darwin-x64.zip']),
        ('MetaCubeX/mihomo', 'v1.19.36', ['mihomo-darwin-arm64-v1.19.36.gz', 'mihomo-darwin-amd64-compatible-v1.19.36.gz']),
        ('XTLS/Xray-core', 'v26.12.22', ['Xray-macos-arm64-v8a.zip', 'Xray-macos-64.zip']),
        ('SagerNet/sing-box','v1.14.12',['sing-box-1.14.12-darwin-arm64.tar.gz','sing-box-1.14.12-darwin-amd64.tar.gz']),
    ]
    for repo, tag, names in specs:
        data = release(repo, tag)
        for name in names:
            selected.append(next(asset for asset in data['assets'] if asset['name'] == name))
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        manifest = list(pool.map(download, selected))
    (CACHE / 'downloads.json').write_text(json.dumps(manifest, indent=2), encoding='utf-8')
