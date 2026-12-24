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
Download 'https://github.com/2dust/AndroidLibXrayLite/releases/download/v26.12.11/libv2ray.aar' 'downloads\libv2ray.aar' '228e169a49c44a7f49474c8eff900201c035f2e1abe16088dfeeaee491544d20'
Copy-Item -LiteralPath downloads\libv2ray.aar -Destination downloads\libv2ray.zip -Force
Expand-Archive -LiteralPath downloads\libv2ray.zip -DestinationPath tools\libv2ray -Force
Download 'https://github.com/2dust/AndroidLibXrayLite/releases/download/v26.12.11/libv2ray-sources.jar' 'downloads\libv2ray-sources.jar' '12e0b5d7fb4b55298a26b73e1816513540220b0bfb4f5998781b20c2c676c725'
Download 'https://codeload.github.com/2dust/AndroidLibXrayLite/zip/refs/tags/v26.12.11' 'downloads\lib-source.zip' 'da92b8bbb7f277d710cf0bb2cda9e9f9a1fddc42708dc0c71f8992eb40c1bdd7'
Expand-Archive -LiteralPath downloads\lib-source.zip -DestinationPath tools\lib-source -Force
Download 'https://github.com/MetaCubeX/mihomo/releases/download/v1.19.35/mihomo-android-arm64-v8-v1.19.35.gz' 'downloads\mihomo-arm64-v8.gz' 'e4392f29e9f9858772570c5bac5e5e21d64e8cd7794759c2fdffad17a3201824'
Download 'https://github.com/MetaCubeX/mihomo/releases/download/v1.19.35/mihomo-android-amd64-v1.19.35.gz' 'downloads\mihomo-amd64.gz' 'b1ebbd021eef483d04395cd51178ac2e875f31aeabb6325fbcc9bed852f21692'
Download 'https://repo.maven.apache.org/maven2/org/yaml/snakeyaml/2.4/snakeyaml-2.4.jar' 'downloads\snakeyaml.jar'
Download 'https://repo.maven.apache.org/maven2/org/json/json/20250517/json-20250517.jar' 'downloads\json-test.jar'
npm.cmd install --prefix tools/web-build esbuild@0.28.2
if($LASTEXITCODE -ne 0){throw 'Web build tool installation failed'}
Write-Output 'Build dependencies ready. Install JDK 17 and Python 3.11+ before running build.ps1.'

Download 'https://github.com/SagerNet/sing-box/releases/download/v1.14.11/sing-box-1.14.11-android-arm64.tar.gz' 'downloads\sing-box-1.14.11-android-arm64.tar.gz' '04aa5868820357d39117ae30ac895651338947fa8d4b1c200206ece192258406'

Download 'https://github.com/SagerNet/sing-box/releases/download/v1.14.11/sing-box-1.14.11-android-amd64.tar.gz' 'downloads\sing-box-1.14.11-android-amd64.tar.gz' '7b19a2b181be2aca66cb909ec45516b61f7057b08554487fab1d0328a0fd56da'
