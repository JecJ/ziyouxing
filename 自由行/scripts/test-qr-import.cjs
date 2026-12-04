// Optional QR_PRIVATE_IMAGE is read locally only. No QR contents enter reports.
const {app,BrowserWindow,ipcMain}=require('electron'),fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const {parseProfile}=require('../src/profiles.cjs'),qrcode=require('qrcode-generator');
const root=path.resolve(__dirname,'..'),mobile=path.resolve(root,'../自由行安卓版');
app.on('window-all-closed',()=>{});
let win,state,imports=0;const wait=ms=>new Promise(r=>setTimeout(r,ms));
app.setPath('userData',path.join(root,'test-output/qr-profile'));
function action(a,p){if(a==='importText'||a==='import'){const r=parseProfile(p.text);imports+=r.nodes.length;return {count:r.nodes.length,warnings:r.warnings};}return state;}
ipcMain.handle('zyx:action',(_,a,p)=>({ok:true,value:action(a,p)}));
ipcMain.on('android-preview',async(_,message)=>{const r=JSON.parse(message),value=action(r.action,r.payload);await win.webContents.executeJavaScript('receiveReply('+JSON.stringify({id:r.id,ok:true,value})+')');});
app.whenReady().then(async()=>{
 await fs.mkdir(path.join(root,'test-output'),{recursive:true});const reports=[];
 let photos=[];for(const key of ['QR_PRIVATE_IMAGE','QR_PRIVATE_IMAGE_2'])if(process.env[key])photos.push(await fs.readFile(process.env[key]));
 const vmess='vmess://'+Buffer.from(JSON.stringify({v:'2',ps:'UTF8-测试',add:'example.test',port:'443',id:'11111111-1111-4111-8111-111111111111',aid:'0',scy:'auto',net:'ws',type:'none',host:'example.test',path:'/path?padding='+('a'.repeat(150)),tls:'tls',sni:'example.test'})).toString('base64');
 const matrix=qrcode(0,'H');matrix.addData(vmess);matrix.make();const cells=Array.from({length:matrix.getModuleCount()},(_,y)=>Array.from({length:matrix.getModuleCount()},(_,x)=>matrix.isDark(y,x)));
 for(const platform of ['windows','android']){
  state={version:'1.0.1',nodes:[],groups:[{id:'',name:'未分组',kind:'default',count:0}],subscriptions:[],apps:[],rules:[],settings:{theme:'dark',mode:'smart',language:'zh-CN',localPort:57700},runtime:{status:'stopped',logs:[]},dark:true};
  win=new BrowserWindow({show:false,width:platform==='windows'?1240:410,height:890,webPreferences:{preload:platform==='windows'?path.join(root,'src/preload.cjs'):path.join(mobile,'test/preview-preload.cjs'),sandbox:true,contextIsolation:true,backgroundThrottling:false}});
  const js=s=>win.webContents.executeJavaScript(s);await win.loadFile(platform==='windows'?path.join(root,'ui/index.html'):path.join(mobile,'assets/web/index.html'));await wait(150);
  // Test the packaged reader in the real renderer under the product CSP,
  // without a camera or external connection. High-ECC dense VMess is synthetic.
  assert.equal(await js(`(async()=>{const cells=${JSON.stringify(cells)},scale=5,size=(cells.length+8)*scale,c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,size,size);x.fillStyle='#000';cells.forEach((row,y)=>row.forEach((v,i)=>{if(v)x.fillRect((i+4)*scale,(y+4)*scale,scale,scale)}));const d=x.getImageData(0,0,size,size);return await ZyxQrAdvanced.decode(d)===${JSON.stringify(vmess)}})()`),true,await js("JSON.stringify({error:ZyxQrAdvanced.lastError})"));
  for(const photo of photos){
   await js(`document.querySelector('[data-page=nodes]').click()`);await wait(60);
   await js(`Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:async()=>{throw Object.assign(Error(),{name:'NotAllowedError'})}}});document.querySelector('[data-action=scanQr]').click()`);
   await wait(50);
   // File selection follows the actual scanner -> import-modal callback path.
   await js(`{const b=atob(${JSON.stringify(photo.toString('base64'))}),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);const dt=new DataTransfer();dt.items.add(new File([a],'test.jpg',{type:'image/jpeg'}));const el=document.querySelector('.qr-dialog input');el.files=dt.files;el.dispatchEvent(new Event('change'));}`);
   for(let i=0;i<100&&!await js(`!!document.querySelector('#modal[open] #import-form') && !document.querySelector('.qr-dialog[open]')`);i++)await wait(50);
   assert.equal(await js(`!!document.querySelector('#modal[open] #import-form') && !document.querySelector('.qr-dialog[open]')`),true,platform+' photo did not reach import confirmation');
   const text=await js(`document.querySelector('#import-form [name=text]').value`),parsed=parseProfile(text);assert.equal(parsed.nodes.length,1);assert.equal(parsed.nodes[0].mihomo?.type||parsed.nodes[0].xray?.protocol,process.env.QR_PRIVATE_EXPECTED_TYPE||'vless');
   const before=imports;await js(`document.querySelector('#import-form').requestSubmit()`);await wait(400);assert.equal(imports,before+1);
  }
  reports.push({platform,passed:true,syntheticDenseVmess:true,userPhotosImported:photos.length,networkRequired:false});win.destroy();
 }
 await fs.writeFile(path.join(root,'test-output/qr-import.json'),JSON.stringify(reports,null,2));app.quit();
}).catch(async e=>{await fs.mkdir(path.join(root,'test-output'),{recursive:true});await fs.writeFile(path.join(root,'test-output/qr-import-error.txt'),e.stack);app.exit(1);});


