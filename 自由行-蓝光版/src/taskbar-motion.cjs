const path=require('node:path');
const {createTaskbarLocator}=require('./taskbar-locator.cjs');
function validRect(r){return r&&['x','y','width','height'].every(k=>Number.isFinite(r[k]))&&r.width>0&&r.height>0;}
function motionGeometry(from,target){
 const to={x:Math.round(target.x+target.width/2-20),y:Math.round(target.y+target.height/2-16),width:40,height:32},x=Math.min(from.x,to.x),y=Math.min(from.y,to.y),right=Math.max(from.x+from.width,to.x+to.width),bottom=Math.max(from.y+from.height,to.y+to.height);
 return {bounds:{x,y,width:Math.ceil(right-x),height:Math.ceil(bottom-y)},from:{x:from.x-x,y:from.y-y,width:from.width,height:from.height},to:{x:to.x-x,y:to.y-y,width:to.width,height:to.height}};
}
function attachTaskbarMotion(win,{BrowserWindow,screen,queryTaskbar}){
 let cache=null,query=null,overlay=null,loaded=null,active=null,closed=false,timer;
 const locator=queryTaskbar?null:createTaskbarLocator({title:win.getTitle()});
 function createOverlay(){
  if(overlay&&!overlay.isDestroyed())return loaded;
  overlay=new BrowserWindow({show:false,frame:false,thickFrame:false,transparent:true,backgroundColor:'#00000000',hasShadow:false,skipTaskbar:true,focusable:false,resizable:false,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,backgroundThrottling:false}});
  overlay.setIgnoreMouseEvents(true);overlay.setAlwaysOnTop(true,'screen-saver');overlay.setMenu(null);
  loaded=overlay.loadFile(path.join(__dirname,'../ui/taskbar-transition.html')).catch(error=>{if(overlay&&!overlay.isDestroyed())overlay.destroy();overlay=null;loaded=null;throw error;});return loaded;
 }
 async function readTarget(){
  if(queryTaskbar)return queryTaskbar();
  const b=screen.dipToScreenRect(null,win.getBounds());return locator.query({x:Math.round(b.x+b.width/2),y:Math.round(b.y+b.height/2)});
 }
 function refreshTarget(fresh=false){if(closed)return Promise.resolve();if(query)return fresh?query.then(()=>refreshTarget()):query;query=readTarget().then(raw=>{cache=!closed&&raw&&/^taskbar-button(?:-msaa)?$/.test(raw.source)&&validRect(raw.rect)?{source:raw.source,rect:screen.screenToDipRect(null,raw.rect)}:null;}).catch(()=>{cache=null;}).finally(()=>{query=null;});return query;}

 function warm(){if(closed)return;void locator?.warm();void refreshTarget();void createOverlay().catch(()=>{});}
 function cancel(){if(active)active.cancelled=true;if(overlay&&!overlay.isDestroyed()){overlay.hide();void overlay.webContents.executeJavaScript('window.cancelTaskbarTransition()').catch(()=>{});}}
 function schedule(){clearTimeout(timer);timer=setTimeout(()=>void refreshTarget(),250);}
 win.webContents.once('did-finish-load',warm);win.on('show',warm);win.on('focus',schedule);win.on('move',()=>{cache=null;schedule();});win.on('restore',cancel);win.on('close',cancel);
 win.once('closed',()=>{closed=true;clearTimeout(timer);locator?.close();cancel();if(overlay&&!overlay.isDestroyed())overlay.destroy();});
 async function minimize({animate=true}={}){
  if(closed||win.isDestroyed()||win.isMinimized()||active)return;
  if(!animate){win.minimize();return;}
  const run={cancelled:false};active=run;
  try{
   // The screenshot remains in memory and is never written to disk.
   // A cold accessibility provider must not freeze the minimize button.
   let timeout;
   const located = await Promise.race([
     refreshTarget(true).then(() => Boolean(cache)),
     new Promise(resolve => {timeout = setTimeout(() => resolve(false), 180);})
   ]);
   clearTimeout(timeout);
   if(run.cancelled||closed)return;
   if(!located || !cache){
     // Never guess the taskbar location on a different display.
     if(win.webContents.executeJavaScript){
       await Promise.race([
         win.webContents.executeJavaScript('window.zyxWindowExit?.()'),
         new Promise(resolve => {timeout = setTimeout(resolve, 310);})
       ]);
       clearTimeout(timeout);
     }
     if(!run.cancelled&&!closed&&!win.isDestroyed())win.minimize();
     return;
   }
   const from=win.getBounds(),target=cache,geometry=motionGeometry(from,target.rect),image=await win.webContents.capturePage();
   await createOverlay();if(run.cancelled||closed)return;overlay.setBounds(geometry.bounds);
   await overlay.webContents.executeJavaScript('window.prepareTaskbarTransition('+JSON.stringify({...geometry,image:image.toDataURL(),duration:485,targetSource:target.source,targetRect:target.rect})+')');
   if(run.cancelled||closed)return;overlay.showInactive();await overlay.webContents.executeJavaScript('window.taskbarFrameReady()');
   if(run.cancelled||closed)return;win.minimize();await overlay.webContents.executeJavaScript('window.playTaskbarTransition()');
  }catch{if(!run.cancelled&&!closed&&!win.isDestroyed())win.minimize();}
  finally{if(overlay&&!overlay.isDestroyed()){overlay.hide();void overlay.webContents.executeJavaScript('window.cancelTaskbarTransition()').catch(()=>{});}active=null;void refreshTarget();}
 }
 return {minimize,cancel,refreshTarget,getTarget:()=>cache};
}
module.exports={attachTaskbarMotion,motionGeometry,validRect};
