# 在线更新发布

三端从 JecJ/ziyouxing 的 GitHub Releases 获取最新正式版。客户端在设置中提供「检查更新」，每天自动检查一次，下载和安装分别由用户确认。首次部署需要手动安装带有该功能的客户端。

## 生成清单

1. 为 Windows 和 Android 蓝光版、macOS 设置递增版本。Android 同时递增 versionCode。用同一批源码生成五个安装包并验证签名、架构和内容。
2. 把五个文件复制到同一目录，文件名沿用构建脚本。准备只包含新增功能的 UTF-8 更新说明。
3. 在仓库根目录运行以下命令，替换目录、标签和说明路径。

```
node release/sign-update.cjs <安装包目录> build-YYYYMMDD.N <更新说明文件>
node release/check-update.cjs <安装包目录> build-YYYYMMDD.N
```

4. GitHub Release 草稿指向对应源码提交，上传五包、SHA256SUMS.txt 和同一次签名生成的 updates.json。检查每个资产名称、大小和 SHA-256 后发布为最新正式版。标签或任何安装包有变动时重新生成清单。不要重新使用旧标签。
5. 在测试设备使用上一版检查更新。验证下载、安装确认、重启后版本及原配置。build-20261231.1 是最后一个没有签名清单的兼容发布。从首个支持在线更新的版本起，如果发布缺少清单，客户端应报告检查失败。

## 签名材料

发布使用独立的 RSA 更新密钥，私钥以加密 PKCS#8 存在安卓蓝光版的 .signing/update-key.pem，口令读取同目录现有 password.txt。该目录由 Git 忽略。请将这两个文件和 APK 签名材料分别安全备份，不能上传到仓库或发布附件。不要对已部署版本重新初始化密钥。公钥在 release/update-public.pem、两个桌面端的 src/update-public.pem 和安卓 AppUpdates.java 中。客户端仅接受匹配签名、标签、平台、版本、大小和摘要的安装包。

Windows 使用已有 NSIS 安装器，可能请求管理员权限。macOS 下载签名清单指定的 ZIP，自动解压，退出后调用包内安装脚本完成本地签名并备份旧版。Android 通过私有缓存和只读 URI 交给系统安装器，首次安装可能需要允许此来源。