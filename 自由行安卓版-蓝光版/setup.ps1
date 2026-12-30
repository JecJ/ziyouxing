$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
Set-Location -LiteralPath $PSScriptRoot
New-Item -ItemType Directory -Path downloads,tools,tools\web-build -Force | Out-Null
function Download([string]$url,[string]$file,[string]$sha256){
  if((Test-Path -LiteralPath $file) -and (!$sha256 -or (Get-FileHash -LiteralPath $file).Hash -eq $sha256)){return}
  Invoke-WebRequest -UseBasicParsing -Uri $url -OutFile $file -TimeoutSec 300
  if($sha256 -and (Get-FileHash -LiteralPath $file).Hash -ne $sha256){throw "SHA256 mismatch: $file"}
}
Download 'https://dl.google.com/android/repository/platform-35_r02.zip' 'downloads\platform.zip'
Download 'https://dl.google.com/android/repository/build-tools_r35_windows.zip' 'downloads\build-tools.zip'
Expand-Archive -LiteralPath downloads\platform.zip -DestinationPath tools -Force
Expand-Archive -LiteralPath downloads\build-tools.zip -DestinationPath tools -Force
Download 'https://github.com/2dust/AndroidLibXrayLite/releases/download/v26.12.22/libv2ray.aar' 'downloads\libv2ray.aar' '6dd2e2a0d7a07713790b96109020667594db920153c5a0e924a7dbfa166330e0'
Copy-Item -LiteralPath downloads\libv2ray.aar -Destination downloads\libv2ray.zip -Force
Expand-Archive -LiteralPath downloads\libv2ray.zip -DestinationPath tools\libv2ray -Force
Download 'https://github.com/2dust/AndroidLibXrayLite/releases/download/v26.12.22/libv2ray-sources.jar' 'downloads\libv2ray-sources.jar' '2176e9d8745af6b44d353e20c442dce66becf258b9941ebbaada87f72dfed0f0'
Download 'https://codeload.github.com/2dust/AndroidLibXrayLite/zip/refs/tags/v26.12.22' 'downloads\lib-source.zip' 'c1331090939a4fb3436211517eb023da66fe0f534800c3e0daa30714beb382fb'
Expand-Archive -LiteralPath downloads\lib-source.zip -DestinationPath tools\lib-source -Force
Download 'https://github.com/MetaCubeX/mihomo/releases/download/v1.19.36/mihomo-android-arm64-v8-v1.19.36.gz' 'downloads\mihomo-arm64-v8.gz' '940699606b2e00110db6190615cac44201b7bc58ad3dac9bf5e0466a112782e2'
Download 'https://github.com/MetaCubeX/mihomo/releases/download/v1.19.36/mihomo-android-amd64-v1.19.36.gz' 'downloads\mihomo-amd64.gz' '1a3e608c47c40f4051d5b614c4f678ff12b4b79a00c80c2269eefcb3e75bcf10'
Download 'https://repo.maven.apache.org/maven2/org/yaml/snakeyaml/2.4/snakeyaml-2.4.jar' 'downloads\snakeyaml.jar'
Download 'https://repo.maven.apache.org/maven2/org/json/json/20250517/json-20250517.jar' 'downloads\json-test.jar'
npm.cmd install --prefix tools/web-build esbuild@0.28.2
if($LASTEXITCODE -ne 0){throw 'Web build tool installation failed'}
Write-Output 'Build dependencies ready. Install JDK 17 and Python 3.11+ before running build.ps1.'

Download 'https://github.com/SagerNet/sing-box/releases/download/v1.14.12/sing-box-1.14.12-android-arm64.tar.gz' 'downloads\sing-box-1.14.12-android-arm64.tar.gz' '21ecf9dd0530d0498bd1e1d18a348754c5ee94b3cd0cb0c902b6653e97f4a070'

Download 'https://github.com/SagerNet/sing-box/releases/download/v1.14.12/sing-box-1.14.12-android-amd64.tar.gz' 'downloads\sing-box-1.14.12-android-amd64.tar.gz' '13c91f222d096c40540d4d1619c814fcbae03cbc1d11a762d814a52761f19bb9'
