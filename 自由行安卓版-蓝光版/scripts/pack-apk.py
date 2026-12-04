from pathlib import Path
import zipfile,sys
root=Path(__file__).resolve().parent.parent
architectures=sys.argv[1:]
dest=root/'out/unsigned.apk'
with zipfile.ZipFile(dest,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as out:
    with zipfile.ZipFile(root/'out/base.apk') as base:
        for info in base.infolist():out.writestr(info,base.read(info))
    for file in (root/'out/dex').glob('*.dex'):out.write(file,file.name)
    for abi in architectures:
        for file in (root/'native'/abi).glob('*.so'):out.write(file,'lib/'+abi+'/'+file.name)
print(dest)
