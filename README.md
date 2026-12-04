# 自由行 · Windows / Android 1.1.1

Mihomo / Xray 双内核客户端。[安装包、对应源码及使用说明](https://github.com/JecJ/ziyouxing/releases/tag/v1.1.1)。

本次更新统一扫码和导入解析，修复 v2rayN 新旧 SOCKS/HTTP 代理分享码，补充 HTTPS、SSR、TUIC、AnyTLS、WireGuard、SSH、Hysteria 等常见分享格式及 SS 插件。支持 VMess、VLESS、Trojan、Hysteria2、Clash YAML/JSON 和 Base64 节点列表。具体参数仍以集成内核能力为准，其他内核专有协议明确提示不支持。

保留每节点手动桥接：本机 → 所选中转 → SOCKS5/HTTP 出口 → 网站。

- `自由行/`：Windows 源码、测试、固定内核资源与许可。
- `自由行安卓版/`：Android 源码、测试、固定内核资源与许可。
- 各目录 `使用说明.txt` 包含对应版本使用与构建说明。

仓库不含真实节点、订阅、签名私钥或本机用户资料。原创代码采用 GPL-3.0-or-later；第三方组件遵循原有许可。
