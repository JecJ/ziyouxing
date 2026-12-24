const path=require('node:path');
const fs=require('node:fs/promises');
const {execFile}=require('node:child_process');
const execute=require('node:util').promisify(execFile);
const isMac=process.platform==='darwin';
function corePaths(resourceDir,target=process.platform){return {singbox:path.join(resourceDir,target==='darwin'?'sing-box':'sing-box.exe'),mihomo:path.join(resourceDir,target==='darwin'?'mihomo':'mihomo.exe'),xray:path.join(resourceDir,target==='darwin'?'xray':'xray.exe')};}
async function applicationInfo(file){
  let executable=file;
  if(file.endsWith('.app')){
    const {stdout}=await execute('/usr/bin/plutil',['-extract','CFBundleExecutable','raw','-o','-',path.join(file,'Contents/Info.plist')],{timeout:10000});
    const name=stdout.trim();if(!name||path.basename(name)!==name)throw Error('应用程序的可执行文件名称无效');
    executable=path.join(file,'Contents/MacOS',name);
  }
  const stat=await fs.stat(executable);if(!stat.isFile())throw Error('请选择有效的应用程序');
  return {name:path.basename(file,'.app'),path:executable,process:path.basename(executable)};
}
async function runningMacApps(){
  const {stdout}=await execute('/bin/ps',['-axo','comm='],{encoding:'utf8',timeout:10000,maxBuffer:2*1024*1024});
  return [...new Set(stdout.split('\n').map(s=>s.trim()).filter(s=>s.startsWith('/')&&s.includes('.app/Contents/MacOS/')))]
    .filter(s=>!s.includes('自由行.app/')&&!s.includes('Electron Helper'))
    .map(file=>({name:path.basename(file.slice(0,file.indexOf('.app/')+4),'.app'),path:file,process:path.basename(file)}));
}
module.exports={isMac,corePaths,applicationInfo,runningMacApps};
