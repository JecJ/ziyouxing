$ErrorActionPreference='Stop'
Set-Location -LiteralPath (Split-Path $PSScriptRoot -Parent)
$jdk=Get-ChildItem -LiteralPath 'C:\Program Files\Microsoft' -Directory | Where-Object Name -Like 'jdk-17*' | Select-Object -First 1
$env:JAVA_HOME=$jdk.FullName
$bin=Join-Path $jdk.FullName 'bin'
$env:Path="$bin;$env:Path"
$env:ZYX_KEY_PASSWORD=[IO.File]::ReadAllText((Join-Path (Get-Location).Path '.signing\password.txt'))
$sdk='tools\android-15'
foreach($kind in @('device','probe')){
  $dir="out\$kind"
  New-Item -ItemType Directory -Path $dir,"$dir\classes","$dir\dex" -Force | Out-Null
  & "$sdk\aapt2.exe" link -o "$dir\base.apk" -I tools\android-35\android.jar --manifest "test\$kind\AndroidManifest.xml"
  if($LASTEXITCODE -ne 0){throw 'test APK resources failed'}
  $cp='tools\android-35\android.jar;out\appclasses.jar;tools\libv2ray\classes.jar'
  & "$bin\javac.exe" '-J-Dfile.encoding=UTF-8' -encoding UTF-8 -source 11 -target 11 -cp $cp -d "$dir\classes" "test\$kind\*.java"
  if($LASTEXITCODE -ne 0){throw 'test APK compilation failed'}
  & "$bin\jar.exe" cf "$dir\classes.jar" -C "$dir\classes" .
  & "$sdk\d8.bat" --min-api 29 --lib tools\android-35\android.jar --classpath out\appclasses.jar --classpath tools\libv2ray\classes.jar --output "$dir\dex" "$dir\classes.jar"
  if($LASTEXITCODE -ne 0){throw 'test DEX failed'}
  & 'C:\Users\Administrator\.codex\skills\vps-reality-deploy\.venv\Scripts\python.exe' -c "import zipfile; z=zipfile.ZipFile(r'$dir/base.apk','a',zipfile.ZIP_DEFLATED); z.write(r'$dir/dex/classes.dex','classes.dex'); z.close()"
  & "$sdk\zipalign.exe" -f 4 "$dir\base.apk" "$dir\aligned.apk"
  & "$sdk\apksigner.bat" sign --ks .signing\release.p12 --ks-key-alias ziyouxing --ks-pass env:ZYX_KEY_PASSWORD --out "$dir\test.apk" "$dir\aligned.apk"
  if($LASTEXITCODE -ne 0){throw 'test APK signature failed'}
}
Remove-Item Env:ZYX_KEY_PASSWORD
