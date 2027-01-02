#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
SOURCE="$PWD/自由行.app"
TARGET="$HOME/Applications/自由行.app"
fail() { printf '\n安装失败：%s\n' "$1"; read -r -p '按回车退出…' answer; exit 1; }
[[ -d "$SOURCE/Contents/MacOS" ]] || fail '请先完整解压安装包，再运行此脚本。'
HOST_ARCH="$(/usr/bin/uname -m)"
EXPECTED="$(cat "$PWD/架构.txt")"
[[ "$HOST_ARCH" == "$EXPECTED" ]] || fail "这是 $EXPECTED 安装包，当前 Mac 为 $HOST_ARCH，请换用对应芯片的安装包。"
if /usr/bin/pgrep -f "$TARGET/Contents/MacOS/Electron" >/dev/null; then
  fail '请先从自由行菜单选择退出，再安装。'
fi
mkdir -p "$HOME/Applications"
STAGING="$(/usr/bin/mktemp -d "$HOME/Applications/.ziyouxing-install.XXXXXX")"
trap 'if [[ "$STAGING" == "$HOME/Applications/.ziyouxing-install."* ]]; then /bin/rm -rf "$STAGING"; fi' EXIT
printf '正在安装自由行，首次处理签名需要一些时间…\n'
/usr/bin/ditto "$SOURCE" "$STAGING/自由行.app"
APP="$STAGING/自由行.app"
# This operation only clears quarantine on the app being installed from this package.
/usr/bin/xattr -dr com.apple.quarantine "$APP" 2>/dev/null || true
/bin/chmod +x "$APP/Contents/MacOS/Electron" "$APP/Contents/Resources/cores/mihomo" "$APP/Contents/Resources/cores/xray" "$APP/Contents/Resources/cores/sing-box"
/usr/bin/codesign --force --sign - "$APP/Contents/Resources/cores/mihomo"
/usr/bin/codesign --force --sign - "$APP/Contents/Resources/cores/xray"
/usr/bin/codesign --force --sign - "$APP/Contents/Resources/cores/sing-box"
/usr/bin/codesign --force --deep --sign - "$APP"
/usr/bin/codesign --verify --deep --strict "$APP"
if [[ -e "$TARGET" ]]; then
  BACKUP="$HOME/Applications/自由行.app.backup-$(date +%Y%m%d-%H%M%S)-$$"
  /bin/mv "$TARGET" "$BACKUP"
  printf '旧版已备份到：%s\n' "$BACKUP"
fi
if ! /bin/mv "$APP" "$TARGET"; then
  if [[ -n "${BACKUP:-}" && ! -e "$TARGET" ]]; then /bin/mv "$BACKUP" "$TARGET"; fi
  fail '更新未完成，请检查磁盘空间和权限。'
fi
printf '\n安装完成：%s\n连接时 macOS 可能请求修改系统代理的管理员授权。\n' "$TARGET"
/usr/bin/open "$TARGET"
