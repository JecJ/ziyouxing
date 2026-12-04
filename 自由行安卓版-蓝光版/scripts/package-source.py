from pathlib import Path
import zipfile,hashlib
root=Path(__file__).resolve().parent.parent
target=root/'dist/Ziyouxing-Blueglass-Android-Source-0.1.0.zip'
with zipfile.ZipFile(target,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as out:
    for name in ['src','res','assets','web-src','test']:
        for file in (root/name).rglob('*'):
            if file.is_file() and '__pycache__' not in file.parts:out.write(file,file.relative_to(root))
    for name in ['build-web.cjs','pack-apk.py','prepare.py','package-source.py']:out.write(root/'scripts'/name,'scripts/'+name)
    for name in ['AndroidManifest.xml','build.ps1','setup.ps1','test.ps1','LICENSE','THIRD-PARTY-NOTICES.txt','使用说明.txt','.gitignore']:out.write(root/name,name)
print(target)
