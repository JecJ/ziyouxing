const {app,BrowserWindow,ipcMain}=require('electron');const fs=require('node:fs/promises'),path=require('node:path');
const root=path.resolve(__dirname,'..');let win;const errors=[];
const state={nodes:[],selected:'',apps:[],rules:[],subscriptions:[],settings:{mode:'smart',theme:'light'},dark:false,version:'0.1.0 Android',runtime:{status:'stopped',engine:'',error:'',delay:0,up:0,down:0,upload:0,download:0,logs:[]}};
app.setPath('userData',path.join(root,'out/preview-profile'));
app.whenReady().then(async()=>{
 win=new BrowserWindow({width:400,height:890,show:false,webPreferences:{preload:path.join(__dirname,'preview-preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,backgroundThrottling:false}});
 win.webContents.on('console-message',(_,level,message)=>{if(level>=3)errors.push(message);});
 ipcMain.on('android-preview',(_,message)=>{const r=JSON.parse(message);if(r.action==='settings'){Object.assign(state.settings,r.payload);state.dark=state.settings.theme==='dark';}void win.webContents.executeJavaScript('window.receiveReply('+JSON.stringify({id:r.id,ok:true,value:state})+');window.receiveState('+JSON.stringify(state)+')');});
 await win.loadFile(path.join(root,'assets/web/index.html'));await new Promise(r=>setTimeout(r,500));
 const text=await win.webContents.executeJavaScript('document.body.innerText');if(!text.includes('自由行'))throw Error('Mobile interface failed to render');
 for(const theme of ['light','dark']){state.dark=theme==='dark';state.settings.theme=theme;await win.webContents.executeJavaScript('window.receiveState('+JSON.stringify(state)+')');await new Promise(r=>setTimeout(r,100));await fs.writeFile(path.join(root,'dist',`interface-preview-${theme}.png`),(await win.webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).toPNG());}
 await fs.writeFile(path.join(root,'out/ui-preview-report.json'),JSON.stringify({rendered:true,errors,note:'Desktop rendering of Android UI assets; not an Android device test.'},null,2));
 if(errors.length)throw Error(errors.join('\n'));app.quit();
}).catch(async e=>{await fs.writeFile(path.join(root,'out/ui-preview-error.txt'),e.stack);app.exit(1);});
