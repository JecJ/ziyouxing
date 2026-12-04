// Runs as a separate Node process and restores the user's proxy if the UI crashes.
const fs=require('node:fs');const {execFileSync}=require('node:child_process');
const [parent,backup,script,childFile,runtimeDir]=process.argv.slice(2);
setInterval(()=>{
  try{process.kill(Number(parent),0);return;}catch{}
  if(fs.existsSync(backup)){
    try{execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',script,'-Action','restore','-Backup',backup],{windowsHide:true});fs.unlinkSync(backup);}catch{}
  }
  try{for(const pid of JSON.parse(fs.readFileSync(childFile,'utf8'))){try{process.kill(pid);}catch{}}}catch{}
  for(const file of ['mihomo.yaml','xray.json']){try{fs.unlinkSync(require('node:path').join(runtimeDir,file));}catch{}}
  process.exit(0);
},1500);
