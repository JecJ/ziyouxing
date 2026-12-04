$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
Set-Location -LiteralPath $PSScriptRoot
New-Item -ItemType Directory -Path downloads,tools,tools\web-build -Force | Out-Null
function Download([string]$url,[string]$file){if(-not(Test-Path -LiteralPath $file)){Invoke-WebRequest -UseBasicParsing -Uri $url -OutFile $file -TimeoutSec 300}}
Download 'https://dl.google.com/android/repository/platform-35_r02.zip' 'downloads\platform.zip'
Download 'https://dl.google.com/android/repository/build-tools_r35_windows.zip' 'downloads\build-tools.zip'
Expand-Archive -LiteralPath downloads\platform.zip -DestinationPath tools -Force
Expand-Archive -LiteralPath downloads\build-tools.zip -DestinationPath tools -Force
Download 'https://github.com/2dust/AndroidLibXrayLite/releases/download/v26.12.2/libv2ray.aar' 'downloads\libv2ray.aar'
Copy-Item -LiteralPath downloads\libv2ray.aar -Destination downloads\libv2ray.zip -Force
Expand-Archive -LiteralPath downloads\libv2ray.zip -DestinationPath tools\libv2ray -Force
Download 'https://github.com/2dust/AndroidLibXrayLite/releases/download/v26.12.2/libv2ray-sources.jar' 'downloads\libv2ray-sources.jar'
Download 'https://codeload.github.com/2dust/AndroidLibXrayLite/zip/refs/tags/v26.12.2' 'downloads\lib-source.zip'
Expand-Archive -LiteralPath downloads\lib-source.zip -DestinationPath tools\lib-source -Force
Download 'https://github.com/MetaCubeX/mihomo/releases/download/v1.19.34/mihomo-android-arm64-v8-v1.19.34.gz' 'downloads\mihomo-arm64-v8.gz'
Download 'https://github.com/MetaCubeX/mihomo/releases/download/v1.19.34/mihomo-android-amd64-v1.19.34.gz' 'downloads\mihomo-amd64.gz'
Download 'https://repo.maven.apache.org/maven2/org/yaml/snakeyaml/2.4/snakeyaml-2.4.jar' 'downloads\snakeyaml.jar'
Download 'https://repo.maven.apache.org/maven2/org/json/json/20250517/json-20250517.jar' 'downloads\json-test.jar'
npm.cmd install --prefix tools/web-build esbuild@0.28.2
if($LASTEXITCODE -ne 0){throw 'Web build tool installation failed'}
Write-Output 'Build dependencies ready. Install JDK 17 and Python 3.11+ before running build.ps1.'
