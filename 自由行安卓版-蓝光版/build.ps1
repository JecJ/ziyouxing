$ErrorActionPreference='Stop'
$root=$PSScriptRoot
Set-Location -LiteralPath $root
$jdk=if($env:JAVA_HOME -and (Test-Path "$env:JAVA_HOME/bin/javac.exe")){Get-Item -LiteralPath $env:JAVA_HOME}else{Get-ChildItem -LiteralPath 'C:\Program Files\Microsoft' -Directory | Where-Object Name -Like 'jdk-17*' | Select-Object -First 1}
if(-not $jdk){throw '需要 JDK 17'}
$env:JAVA_HOME=$jdk.FullName
$javaBin=Join-Path $jdk.FullName 'bin'
$env:Path="$javaBin;$env:Path"
$python=Join-Path $env:LOCALAPPDATA 'Programs\Python\Python313\python.exe'
if(-not (Test-Path -LiteralPath $python)){$python=(Get-Command python -ErrorAction Stop).Source}
$sdk=Join-Path $root 'tools\android-15'
$androidJar='tools\android-35\android.jar'
New-Item -ItemType Directory -Path out,out\generated,out\classes,out\dex,dist,.signing -Force | Out-Null
function Check([string]$step){if($LASTEXITCODE -ne 0){throw "$step failed: $LASTEXITCODE"}}
& $python scripts\prepare.py
Check 'prepare'
node scripts\build-web.cjs
Check 'web compatibility'
& "$sdk\aapt2.exe" compile --dir res -o out\compiled.zip
Check 'resources'
& "$sdk\aapt2.exe" link -o out\base.apk -I $androidJar --manifest AndroidManifest.xml --java out\generated -A assets --auto-add-overlay out\compiled.zip
Check 'link'
$sources=@(Get-ChildItem -LiteralPath src,out\generated -Recurse -Filter '*.java' | ForEach-Object { '"'+$_.FullName.Substring($root.Length+1).Replace('\','/')+'"' })
[IO.File]::WriteAllLines((Join-Path $root 'out\sources.txt'),$sources,[Text.UTF8Encoding]::new($false))
$classpath="$androidJar;tools\libv2ray\classes.jar;downloads\snakeyaml.jar"
& "$javaBin\javac.exe" '-J-Dfile.encoding=UTF-8' -encoding UTF-8 -source 11 -target 11 -classpath $classpath -d out\classes '@out/sources.txt'
Check 'javac'
& "$javaBin\jar.exe" cf out\appclasses.jar -C out\classes .
Check 'jar'
& "$sdk\d8.bat" --release --min-api 29 --lib $androidJar --output out\dex out\appclasses.jar tools\libv2ray\classes.jar downloads\snakeyaml.jar
Check 'dex'
$key=Join-Path $root '.signing\release.p12'
$passwordFile=Join-Path $root '.signing\password.txt'
if(-not (Test-Path -LiteralPath $key)){
  $env:ZYX_KEY_PASSWORD=[guid]::NewGuid().ToString('N')+[guid]::NewGuid().ToString('N')
  [IO.File]::WriteAllText($passwordFile,$env:ZYX_KEY_PASSWORD,[Text.UTF8Encoding]::new($false))
  & "$javaBin\keytool.exe" -genkeypair -keystore $key -storetype PKCS12 -storepass:env ZYX_KEY_PASSWORD -alias ziyouxing -keyalg RSA -keysize 3072 -validity 10000 -dname 'CN=Ziyouxing Android, O=Ziyouxing'
  Check 'signing key'
}else{$env:ZYX_KEY_PASSWORD=[IO.File]::ReadAllText($passwordFile)}
foreach($variant in @('arm64-v8a','universal')){
  if($variant -eq 'universal'){& $python scripts\pack-apk.py arm64-v8a x86_64}else{& $python scripts\pack-apk.py arm64-v8a}
  Check 'APK assembly'
  & "$sdk\zipalign.exe" -f -P 16 4 out\unsigned.apk out\aligned.apk
  Check 'zipalign'
  $target="dist\Ziyouxing-Blueglass-Android-0.1.15-$variant.apk"
  & "$sdk\apksigner.bat" sign --ks $key --ks-key-alias ziyouxing --ks-pass env:ZYX_KEY_PASSWORD --out $target out\aligned.apk
  Check 'sign'
  & "$sdk\apksigner.bat" verify --verbose $target
  Check 'signature verify'
}
Remove-Item Env:ZYX_KEY_PASSWORD
Get-FileHash -LiteralPath dist\Ziyouxing-Blueglass-Android-0.1.15-arm64-v8a.apk,dist\Ziyouxing-Blueglass-Android-0.1.15-universal.apk | ForEach-Object {$_.Hash.ToLower()+'  '+[IO.Path]::GetFileName($_.Path)} | Set-Content -LiteralPath dist\SHA256SUMS.txt -Encoding UTF8
