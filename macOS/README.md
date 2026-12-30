# 自由行 macOS 测试版

1.1.10-mac.11，适用于 macOS 13 及以上。请查看[安装说明](MAC_README.txt)和[测试版下载](https://github.com/JecJ/ziyouxing/releases/tag/build-20261222.2)。尚未完成 Mac 实机测试，未做 Apple 公证，暂不支持 TUN。

## 在 Windows 上重建两个架构的 ZIP

在本目录使用 Node.js、npm 和 Python 3.12 运行以下命令。

```sh
npm ci --ignore-scripts
python scripts/download-mac.py
npm run dist:mac
```

下载脚本从官方发布页获取两个架构的 Electron、Mihomo 和 Xray，构建时检查 SHA-256。输出位于 dist。运行完整的 Windows 转发测试还需要单独准备 Windows 内核。使用 node --test test/macos.test.cjs 可检查代理备份与恢复逻辑及断线检测。

安装脚本在当前用户的应用目录内创建副本，移除该副本的下载隔离标记，执行本地临时签名并验证。启用系统代理会修改所有已启用网络服务的代理设置，断开时请求授权恢复。
