const path=require('node:path'),{execFile}=require('node:child_process'),{promisify}=require('node:util');
const exec=promisify(execFile);
function validRect(r){return r&&['x','y','width','height'].every(k=>Number.isFinite(r[k]))&&r.width>0&&r.height>0;}
function fallbackTarget(display){
 const b=display.bounds,w=display.workArea,gaps=[{edge:'left',size:w.x-b.x},{edge:'top',size:w.y-b.y},{edge:'right',size:b.x+b.width-w.x-w.width},{edge:'bottom',size:b.y+b.height-w.y-w.height}].sort((a,b)=>b.size-a.size),edge=gaps[0].size>0?gaps[0].edge:'bottom',size=Math.max(4,gaps[0].size);
 const x=edge==='left'?b.x+size/2:edge==='right'?b.x+b.width-size/2:b.x+b.width/2,y=edge==='top'?b.y+size/2:edge==='bottom'?b.y+b.height-size/2:b.y+b.height/2;
 return {source:'taskbar-area',rect:{x:Math.round(x-20),y:Math.round(y-16),width:40,height:32}};
}
function motionGeometry(from,target){
 const to={x:Math.round(target.x+target.width/2-20),y:Math.round(target.y+target.height/2-16),width:40,height:32},x=Math.min(from.x,to.x),y=Math.min(from.y,to.y),right=Math.max(from.x+from.width,to.x+to.width),bottom=Math.max(from.y+from.height,to.y+to.height);
 return {bounds:{x,y,width:Math.ceil(right-x),height:Math.ceil(bottom-y)},from:{x:from.x-x,y:from.y-y,width:from.width,height:from.height},to:{x:to.x-x,y:to.y-y,width:to.width,height:to.height}};
}
function attachTaskbarMotion(win,{BrowserWindow,screen,queryTaskbar}){
 let cache=null,query=null,overlay=null,loaded=null,active=null,closed=false,timer;
 function fallback(){return fallbackTarget(screen.getDisplayMatching(win.getBounds()));}
 function createOverlay(){
  if(overlay&&!overlay.isDestroyed())return loaded;
  overlay=new BrowserWindow({show:false,frame:false,thickFrame:false,transparent:true,backgroundColor:'#00000000',hasShadow:false,skipTaskbar:true,focusable:false,resizable:false,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,backgroundThrottling:false}});
  overlay.setIgnoreMouseEvents(true);overlay.setAlwaysOnTop(true,'screen-saver');overlay.setMenu(null);
  loaded=overlay.loadFile(path.join(__dirname,'../ui/taskbar-transition.html')).catch(error=>{if(overlay&&!overlay.isDestroyed())overlay.destroy();overlay=null;loaded=null;throw error;});return loaded;
 }
 async function readTarget(){
  if(queryTaskbar)return queryTaskbar();
  const b=screen.dipToScreenRect(null,win.getBounds()),file=path.join(__dirname.replace('app.asar','app.asar.unpacked'),'taskbar-target.ps1'),{stdout}=await exec('powershell.exe',['-NoLogo','-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',file,'-AppId','app.ziyouxing.blueglass','-Title',win.getTitle(),'-X',String(Math.round(b.x+b.width/2)),'-Y',String(Math.round(b.y+b.height/2))],{windowsHide:true,timeout:2500,maxBuffer:16384,encoding:'utf8'});return JSON.parse(stdout.trim());
 }
 function refreshTarget(){if(closed||query)return query;query=readTarget().then(raw=>{if(!closed&&raw&&validRect(raw.rect))cache={source:raw.source,rect:screen.screenToDipRect(null,raw.rect)};}).catch(()=>{}).finally(()=>{query=null;});return query;}

 function warm(){if(closed)return;void refreshTarget();void createOverlay().catch(()=>{});}
 function cancel(){if(active)active.cancelled=true;if(overlay&&!overlay.isDestroyed()){overlay.hide();void overlay.webContents.executeJavaScript('window.cancelTaskbarTransition()').catch(()=>{});}}
 function schedule(){clearTimeout(timer);timer=setTimeout(()=>void refreshTarget(),250);}
 win.webContents.once('did-finish-load',warm);win.on('show',warm);win.on('focus',schedule);win.on('move',()=>{cache=null;schedule();});win.on('restore',cancel);win.on('close',cancel);
 win.once('closed',()=>{closed=true;clearTimeout(timer);cancel();if(overlay&&!overlay.isDestroyed())overlay.destroy();});
 async function minimize({animate=true}={}){
  if(closed||win.isDestroyed()||win.isMinimized()||active)return;
  if(!animate){win.minimize();return;}
  const run={cancelled:false};active=run;
  try{
   // The screenshot remains in memory and is never written to disk.
   if(!cache&&query)await Promise.race([query,new Promise(resolve=>setTimeout(resolve,80))]);
   const from=win.getBounds(),target=cache||fallback(),geometry=motionGeometry(from,target.rect),image=await win.webContents.capturePage();
   await createOverlay();if(run.cancelled||closed)return;overlay.setBounds(geometry.bounds);
   await overlay.webContents.executeJavaScript('window.prepareTaskbarTransition('+JSON.stringify({...geometry,image:image.toDataURL(),duration:280,targetSource:target.source,targetRect:target.rect})+')');
   if(run.cancelled||closed)return;overlay.showInactive();await overlay.webContents.executeJavaScript('window.taskbarFrameReady()');
   if(run.cancelled||closed)return;win.minimize();await overlay.webContents.executeJavaScript('window.playTaskbarTransition()');
  }catch{if(!run.cancelled&&!closed&&!win.isDestroyed())win.minimize();}
  finally{if(overlay&&!overlay.isDestroyed()){overlay.hide();void overlay.webContents.executeJavaScript('window.cancelTaskbarTransition()').catch(()=>{});}active=null;void refreshTarget();}
 }
 return {minimize,cancel,refreshTarget,getTarget:()=>cache||fallback()};
}
module.exports={attachTaskbarMotion,fallbackTarget,motionGeometry,validRect};
