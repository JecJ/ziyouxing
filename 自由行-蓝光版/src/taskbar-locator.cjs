const path=require('node:path'),{spawn}=require('node:child_process');
function createTaskbarLocator({spawnProcess=spawn,file=path.join(__dirname.replace('app.asar','app.asar.unpacked'),'taskbar-target.ps1'),title='自由行'}={}){
 let child,ready,resolveReady,buffer='',next=0,closed=false;const pending=new Map();
 function stop(){const old=child;child=null;ready=null;if(resolveReady){resolveReady(false);resolveReady=null;}for(const p of pending.values()){clearTimeout(p.timer);p.resolve(null);}pending.clear();old?.kill();}
 function start(){
  if(closed)return Promise.resolve(false);if(child)return ready;
  ready=new Promise(r=>{resolveReady=r;});buffer='';
  child=spawnProcess('powershell.exe',['-NoLogo','-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',file,'-Server','-AppId','app.ziyouxing.blueglass','-Title',title],{windowsHide:true,stdio:['pipe','pipe','pipe']});const process=child;
  child.stdout.setEncoding('utf8');child.stdout.on('data',chunk=>{if(child!==process)return;buffer+=chunk;let end;while((end=buffer.indexOf('\n'))>=0){const line=buffer.slice(0,end);buffer=buffer.slice(end+1);try{const msg=JSON.parse(line);if(msg.ready){resolveReady?.(true);resolveReady=null;}else if(pending.has(msg.id)){const p=pending.get(msg.id);pending.delete(msg.id);clearTimeout(p.timer);p.resolve(msg.result);}}catch{}}});
  child.stderr.resume();child.stdin.on('error',()=>{if(child===process)stop();});child.on('error',()=>{if(child===process)stop();});child.on('exit',()=>{if(child===process)stop();});return ready;
 }
 async function query(point){
  let timeout;const isReady=await Promise.race([start(),new Promise(r=>{timeout=setTimeout(()=>r(false),2500);})]);clearTimeout(timeout);if(!isReady||!child)return null;
  return new Promise(resolve=>{const id=++next,timer=setTimeout(()=>{pending.delete(id);resolve(null);stop();},1200);pending.set(id,{resolve,timer});child.stdin.write(JSON.stringify({id,...point})+'\n');});
 }
 return {warm:start,query,close(){closed=true;stop();}};
}
module.exports={createTaskbarLocator};
