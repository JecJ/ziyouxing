'use strict';
const windowOptions={frame:false,thickFrame:false,transparent:true,resizable:true,roundedCorners:true,backgroundColor:'#00000000'};
function attachWindowChrome(win,ipcMain){
 const snapshot=()=>({maximized:win.isMaximized(),fullscreen:win.isFullScreen(),minimized:win.isMinimized()});
 const update=()=>{if(win.isDestroyed())return;const s=snapshot();if(!win.webContents.isDestroyed())win.webContents.send('zyx:window-state',s);};
 for(const name of ['restore','minimize','resize','maximize','unmaximize','enter-full-screen','leave-full-screen'])win.on(name,update);
 win.webContents.on('did-finish-load',update);
 ipcMain.handle('zyx:window',async(event,action)=>{
  if(event.sender!==win.webContents||event.senderFrame!==win.webContents.mainFrame)return {ok:false};
  if(action==='state')return {ok:true,...snapshot()};
  if(action==='minimize')win.minimize();
  else if(action==='maximize'){if(win.isMaximized())win.unmaximize();else win.maximize();}
  else if(action==='close')win.close();
  else return {ok:false};
  return {ok:true};
 });
 win.once('closed',()=>ipcMain.removeHandler('zyx:window'));update();
}
module.exports={windowOptions,attachWindowChrome};
