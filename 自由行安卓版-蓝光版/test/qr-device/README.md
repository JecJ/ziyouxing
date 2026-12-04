# 真机扫码兼容性测试

这个测试仅打开 UI、用合成二维码验证本地图片解码、检查实际相机画面，以及暂停/恢复/关闭生命周期。不调用 Store、节点导入、订阅或 VPN 控制；不保存相机照片或视频。运行前先断开正在使用的 VPN，因为启动 Instrumentation 会重启目标应用进程。

先在目标应用内通过正常流程授予相机权限。然后使用与目标 APK 相同的签名构建测试 APK：

```powershell
./test/build-qr-device-tests.ps1 -AndroidSdk $env:ANDROID_SDK_ROOT -JavaHome $env:JAVA_HOME -KeyStore <本地签名文件> -PasswordFile <本地密码文件>
adb install -r out/qr-device/test.apk
adb shell am instrument --user 0 -w app.ziyouxing.qrtest/app.ziyouxing.qrtest.QrProbe
```

可用 `-TargetPackage app.ziyouxing.blueglass.compat` 对隔离测试包执行。默认目标是正式蓝光版；请勿运行旧的 `test/device/DeviceTests.java` 来代替此测试，因为旧的完整 VPN 测试会写入测试节点资料。

通过要求：图片二维码被识别为合成节点，实际预览尺寸至少 320×240，相机恢复后仍保持有效画面，最后关闭相机。2×2 黑帧属于失败。`camera`、`cameraStable`、`cameraResumed` 中的 label 可检查所用镜头；不记录设备不透明标识、节点凭据或相机像素。
