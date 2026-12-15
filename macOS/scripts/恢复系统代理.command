#!/bin/bash
set -euo pipefail
APP="$HOME/Applications/自由行.app"
[[ -d "$APP" ]] || { echo '请先安装自由行。'; exit 1; }
if /usr/bin/pgrep -f "$APP/Contents/MacOS/Electron" >/dev/null; then
  echo '请先退出自由行，再运行恢复工具。'; exit 1
fi
export ELECTRON_RUN_AS_NODE=1
"$APP/Contents/MacOS/Electron" -e '
const path=require("node:path");
const os=require("node:os");
const file=path.join(os.homedir(),"Library/Application Support/Ziyouxing-macOS/proxy-backup.json");
require(process.argv[1]).restore(file).then(()=>console.log("系统代理已恢复；没有备份时不修改设置。"),()=>{console.error("恢复失败，请保留备份并重试，或在系统设置中检查代理。");process.exitCode=1;});
' "$APP/Contents/Resources/app/src/macos-proxy.cjs"
read -r -p '按回车退出…' answer
