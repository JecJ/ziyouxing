# 自由行 · 蓝光版 0.1.2

Windows / Android 双内核网络客户端。安装包、源码和使用说明：[0.1.2 发布](https://github.com/JecJ/ziyouxing/releases/tag/v0.1.2)。

## 本次更新

- 两端排序旁新增六点拖动把手，同组内上下拖动，支持边缘滚动；原四项排序保留，顺序保存且不切换当前节点。
- PC 首页当前节点改为分组节点选择弹窗。连接中选择节点由运行内核接续，探测失败保留原节点；排序后切换也保留原 Xray 桥接端口分配。
- 手机节点采用紧凑两行，只保留名称、协议、最近延迟、选中标记及排序/更多。内核、桥接、编辑、分享、删除和延迟测试移至操作菜单，行滑动和长按保留。
- PC 侧栏选中块滑动，页面缩放淡入；窗口最大化、还原和最小化附带轻微过渡。
- 关闭单节点、分组与全部下载测速，以及速度测试结果；保留真连接延迟。
- 真连接延迟参考 v2rayN：经被测节点的独立代理发送两次 HTTPS GET，间隔 100 ms，取较小有效耗时。Google 204 优先，失败再尝试备用目标，结果记录实际目标。测试不修改系统代理或切换当前节点。

## 目录与版本

`自由行-蓝光版/` 为 Windows 0.1.2；`自由行安卓版-蓝光版/` 为 Android 0.1.2，versionCode 7，沿用原签名。原稳定版目录和发布记录保留，蓝光版应用标识和资料独立。

源码不含真实节点、订阅、签名私钥或用户资料。原创源码采用 GPL-3.0-or-later，第三方许可见对应说明。延迟方法参考：[v2rayN ConnectionHandler](https://github.com/2dust/v2rayN/blob/master/v2rayN/ServiceLib/Handler/ConnectionHandler.cs)。不同平台、内核、连接复用和网络环境会影响数值。

## Android 扫码修复已合并

包含内部版本 5 的离线扫码、原生主后摄选择、授权后镜头确认及相机中断重试修复。真机验证记录与复现步骤保留在 Android test/qr-device/。历史修复发布：https://github.com/JecJ/ziyouxing/releases/tag/v0.1.0-android-hotfix.1 。本次内部版本为 7。
