// Runs as a separate Node process and restores the user's proxy if the UI crashes.
const fs=require('node:fs');const {execFileSync}=require('node:child_process');
const [parent,backup,script,childFile,runtimeDir]=process.argv.slice(2);
setInterval(()=>{
  try{process.kill(Number(parent),0);return;}catch{}
  // A new instance may already own the same profile after a quick relaunch.
  if(!fs.existsSync(childFile))return process.exit(0);
  if(fs.readFileSync(childFile,'utf8').trim()==='[]'){
    try{fs.unlinkSync(childFile);}catch{}
    return process.exit(0);
  }
  if(fs.existsSync(backup)){
    try{execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',script,'-Action','restore','-Backup',backup],{windowsHide:true});fs.unlinkSync(backup);}catch{}
  }
  try{for(const pid of JSON.parse(fs.readFileSync(childFile,'utf8'))){try{process.kill(pid);}catch{}}}catch{}
  for(const file of ['mihomo.yaml','xray.json']){try{fs.unlinkSync(require('node:path').join(runtimeDir,file));}catch{}}
  try{fs.unlinkSync(childFile);}catch{}
  process.exit(0);
},1500);
