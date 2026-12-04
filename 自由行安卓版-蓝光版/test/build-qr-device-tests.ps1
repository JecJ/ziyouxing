param(
  [string]$AndroidSdk=$env:ANDROID_SDK_ROOT,
  [string]$JavaHome=$env:JAVA_HOME,
  [string]$KeyStore,
  [string]$PasswordFile,
  [string]$TargetPackage='app.ziyouxing.blueglass'
)
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot -Parent
Set-Location -LiteralPath $root
if(-not $JavaHome){throw 'Set JAVA_HOME or pass -JavaHome'}
$env:JAVA_HOME=$JavaHome
$bin=Join-Path $JavaHome 'bin'
if($AndroidSdk){$sdk=Join-Path $AndroidSdk 'build-tools/35.0.0';$jar=Join-Path $AndroidSdk 'platforms/android-35/android.jar'}
else{$sdk=Join-Path $root 'tools/android-15';$jar=Join-Path $root 'tools/android-35/android.jar'}
if(-not $KeyStore){$KeyStore=Join-Path $root '.signing/release.p12'}
if(-not $PasswordFile){$PasswordFile=Join-Path $root '.signing/password.txt'}
foreach($p in @($KeyStore,$PasswordFile,$jar)){if(-not(Test-Path -LiteralPath $p)){throw "Missing required local file: $p"}}
if($TargetPackage -notmatch '^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z0-9_]+)+$'){throw 'Invalid target package'}
$out='out/qr-device'
New-Item -ItemType Directory -Path $out,"$out/classes","$out/dex" -Force | Out-Null
$manifest='<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="app.ziyouxing.qrtest"><uses-sdk android:minSdkVersion="29" android:targetSdkVersion="35"/><application android:label="Blueglass QR checks"/><instrumentation android:name="app.ziyouxing.qrtest.QrProbe" android:targetPackage="'+$TargetPackage+'" android:functionalTest="true"/></manifest>'
[IO.File]::WriteAllText((Join-Path $root "$out/AndroidManifest.xml"),$manifest,[Text.UTF8Encoding]::new($false))
function Check([string]$step){if($LASTEXITCODE -ne 0){throw "$step failed: $LASTEXITCODE"}}
try{
  $env:ZYX_KEY_PASSWORD=[IO.File]::ReadAllText($PasswordFile).Trim()
  & "$sdk/aapt2.exe" link -o "$out/base.apk" -I $jar --manifest "$out/AndroidManifest.xml" -A test/qr-device/assets
  Check 'resources'
  & "$bin/javac.exe" -encoding UTF-8 -source 11 -target 11 -cp $jar -d "$out/classes" test/qr-device/QrProbe.java
  Check 'javac'
  & "$bin/jar.exe" cf "$out/classes.jar" -C "$out/classes" .
  Check 'jar'
  & "$sdk/d8.bat" --min-api 29 --lib $jar --output "$out/dex" "$out/classes.jar"
  Check 'dex'
  python -c "import zipfile,pathlib; z=zipfile.ZipFile(r'$out/base.apk','a',zipfile.ZIP_DEFLATED); [z.write(p,p.name) for p in pathlib.Path(r'$out/dex').glob('*.dex')]; z.close()"
  Check 'test assembly'
  & "$sdk/zipalign.exe" -f 4 "$out/base.apk" "$out/aligned.apk"
  Check 'alignment'
  & "$sdk/apksigner.bat" sign --ks $KeyStore --ks-key-alias ziyouxing --ks-pass env:ZYX_KEY_PASSWORD --out "$out/test.apk" "$out/aligned.apk"
  Check 'signature'
}finally{Remove-Item Env:ZYX_KEY_PASSWORD -ErrorAction SilentlyContinue}
Write-Output "Built $out/test.apk for $TargetPackage"
