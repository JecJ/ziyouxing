const {app,BrowserWindow,ipcMain}=require('electron');
const fs=require('node:fs/promises'),path=require('node:path');
const root=path.resolve(__dirname,'..');
app.setPath('userData',path.join(root,'test-output/home-preview-profile'));
const state={nodes:[],selected:null,apps:[],rules:[],subscriptions:[],groups:[],settings:{theme:'dark',mode:'smart',tun:false},dark:true,version:'0.1.5',runtime:{status:'stopped',busy:false,mapping:{},logs:[],transfer:{up:0,down:0,uploadTotal:0,downloadTotal:0}}};
ipcMain.handle('zyx:action',()=>({ok:true,value:state}));
app.whenReady().then(async()=>{
 const win=new BrowserWindow({width:1240,height:850,show:false,webPreferences:{preload:path.join(root,'src/preload.cjs'),sandbox:true,contextIsolation:true,backgroundThrottling:false}});
 await win.loadFile(path.join(root,'ui/index.html'));
 await new Promise(r=>setTimeout(r,350));
 const layout=await win.webContents.executeJavaScript(`({hero:document.querySelectorAll('.connection-hero').length,connectButtons:document.querySelectorAll('[data-action="connect"]').length,status:document.querySelector('#status-bar').getBoundingClientRect().toJSON(),mode:document.querySelector('.mode-bar').getBoundingClientRect().toJSON()})`);
 if(layout.hero!==0||layout.connectButtons!==1||layout.mode.top-layout.status.bottom>30)throw Error(JSON.stringify(layout));
 await fs.writeFile(path.join(root,'test-output/home-layout.json'),JSON.stringify(layout,null,2));
 await fs.writeFile(path.join(root,'dist/home-preview-0.1.5.png'),(await win.webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).toPNG());
 app.quit();
}).catch(async e=>{await fs.writeFile(path.join(root,'test-output/home-preview-error.txt'),e.stack);app.exit(1);});
