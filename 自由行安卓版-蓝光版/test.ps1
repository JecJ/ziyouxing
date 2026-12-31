$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
$jdk=if($env:JAVA_HOME -and (Test-Path "$env:JAVA_HOME/bin/javac.exe")){Get-Item -LiteralPath $env:JAVA_HOME}else{Get-ChildItem -LiteralPath 'C:\Program Files\Microsoft' -Directory | Where-Object Name -Like 'jdk-17*' | Select-Object -First 1}
$bin=Join-Path $jdk.FullName 'bin'
New-Item -ItemType Directory -Path out\test-classes,out\test-config -Force | Out-Null
$cp='downloads\json-test.jar;downloads\snakeyaml.jar'
& "$bin\javac.exe" '-J-Dfile.encoding=UTF-8' -encoding UTF-8 -classpath $cp -d out\test-classes src\app\ziyouxing\android\Json.java src\app\ziyouxing\android\ShareLinks.java src\app\ziyouxing\android\Profiles.java src\app\ziyouxing\android\NodeBridge.java src\app\ziyouxing\android\LandingProxy.java src\app\ziyouxing\android\Configuration.java src\app\ziyouxing\android\SingBox.java src\app\ziyouxing\android\Groups.java src\app\ziyouxing\android\SubscriptionName.java src\app\ziyouxing\android\NodeEditor.java src\app\ziyouxing\android\SubscriptionDownload.java test\SubscriptionDownloadTest.java src\app\ziyouxing\android\LatencyHistory.java src\app\ziyouxing\android\DelaySampling.java test\DelaySamplingTest.java test\LatencyHistoryTest.java src\app\ziyouxing\android\LiveLatency.java test\LiveLatencyTest.java test\NodeEditorTest.java test\ProfileConfigTest.java test\GroupNameTest.java src\app\ziyouxing\android\GroupTransfer.java test\GroupTransferTest.java src\app\ziyouxing\android\ExitInfo.java test\ExitInfoTest.java test\LandingProxyTest.java test\ShareLinksTest.java test\GroupBatchTest.java src\app\ziyouxing\android\RealDelayHttp.java test\RealDelayHttpTest.java test\SingBoxTest.java
if($LASTEXITCODE -ne 0){throw 'Test compilation failed'}
& "$bin\java.exe" '-Dfile.encoding=UTF-8' -cp "$cp;out\test-classes" app.ziyouxing.blueglass.RealDelayHttpTest
if($LASTEXITCODE -ne 0){throw 'Delay connection reuse tests failed'}
& "$bin\java.exe" '-Dfile.encoding=UTF-8' -cp "$cp;out\test-classes" app.ziyouxing.blueglass.GroupBatchTest
if($LASTEXITCODE -ne 0){throw 'Batch group tests failed'}
& "$bin\java.exe" '-Dfile.encoding=UTF-8' -cp "$cp;out\test-classes" app.ziyouxing.blueglass.ShareLinksTest test/share-links.json out/test-config
if($LASTEXITCODE -ne 0){throw 'Share format tests failed'}
& "$bin\java.exe" '-Dfile.encoding=UTF-8' -cp "$cp;out\test-classes" app.ziyouxing.blueglass.LandingProxyTest
if($LASTEXITCODE -ne 0){throw 'Landing proxy tests failed'}
& "$bin\java.exe" '-Dfile.encoding=UTF-8' -cp "$cp;out\test-classes" app.ziyouxing.blueglass.ProfileConfigTest out\test-config
if($LASTEXITCODE -ne 0){throw 'Profile tests failed'}
& "$bin\java.exe" '-Dfile.encoding=UTF-8' -cp "$cp;out\test-classes" app.ziyouxing.blueglass.GroupNameTest
if($LASTEXITCODE -ne 0){throw 'Group/name tests failed'}
& "$bin\java.exe" '-Dfile.encoding=UTF-8' -cp "$cp;out\test-classes" app.ziyouxing.blueglass.NodeEditorTest
if($LASTEXITCODE -ne 0){throw 'Node edit tests failed'}
& "$bin\java.exe" '-Dfile.encoding=UTF-8' -cp "$cp;out\test-classes" app.ziyouxing.blueglass.SubscriptionDownloadTest
if($LASTEXITCODE -ne 0){throw 'Subscription tests failed'}
& "$bin\java.exe" '-Dfile.encoding=UTF-8' -cp "$cp;out\test-classes" app.ziyouxing.blueglass.LatencyHistoryTest
if($LASTEXITCODE -ne 0){throw 'History tests failed'}
& "$bin\java.exe" '-Dfile.encoding=UTF-8' -cp "$cp;out\test-classes" app.ziyouxing.blueglass.LiveLatencyTest
if($LASTEXITCODE -ne 0){throw 'Live latency tests failed'}
& "$bin\java.exe" '-Dfile.encoding=UTF-8' -cp "$cp;out\test-classes" app.ziyouxing.blueglass.DelaySamplingTest
if($LASTEXITCODE -ne 0){throw 'Delay sampling tests failed'}
& "$bin\java.exe" '-Dfile.encoding=UTF-8' -cp "$cp;out\test-classes" app.ziyouxing.blueglass.GroupTransferTest
if($LASTEXITCODE -ne 0){throw 'Group transfer tests failed'}
& "$bin\java.exe" '-Dfile.encoding=UTF-8' -cp "$cp;out\test-classes" app.ziyouxing.blueglass.ExitInfoTest
if($LASTEXITCODE -ne 0){throw 'Exit identity tests failed'}
$desktop=Get-Item -LiteralPath (Join-Path (Split-Path $PSScriptRoot -Parent) '自由行-蓝光版')
$env:XRAY_LOCATION_ASSET=Join-Path $desktop.FullName 'resources'
& (Join-Path $desktop.FullName 'resources\xray.exe') run -test -c out\test-config\xray.json
if($LASTEXITCODE -ne 0){throw 'Xray rejected configuration'}
& (Join-Path $desktop.FullName 'resources\mihomo.exe') -t -d out\test-config -f out\test-config\mihomo.json
if($LASTEXITCODE -ne 0){throw 'Mihomo rejected configuration'}

& (Join-Path $desktop.FullName 'resources\xray.exe') run -test -c out/test-config/share-xray.json
if($LASTEXITCODE -ne 0){throw 'Xray rejected imported share configuration'}
& (Join-Path $desktop.FullName 'resources\mihomo.exe') -t -d out/test-config -f out/test-config/share-mihomo.json
if($LASTEXITCODE -ne 0){throw 'Mihomo rejected imported share configuration'}

& "$bin\java.exe" '-Dfile.encoding=UTF-8' -cp "$cp;out\test-classes" app.ziyouxing.blueglass.SingBoxTest out/test-config
if($LASTEXITCODE -ne 0){throw 'Engine selection tests failed'}
& (Join-Path $desktop.FullName 'resources\sing-box.exe') check -c out/test-config/sing-box.json
if($LASTEXITCODE -ne 0){throw 'sing-box rejected configuration'}
& (Join-Path $desktop.FullName 'resources\xray.exe') run -test -c out/test-config/sing-xray.json
if($LASTEXITCODE -ne 0){throw 'Xray rejected sing-box bridge'}
