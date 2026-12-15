const {app,BrowserWindow,ipcMain}=require('electron');const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const desktop=path.resolve(__dirname,'..'),mobile=path.resolve(desktop,'../自由行安卓版');let win,current;const reports=[];
const wait=ms=>new Promise(r=>setTimeout(r,ms));
app.setPath('userData',path.join(desktop,'test-output/features-ui-profile'));
app.on('window-all-closed',()=>{});
function fixture(){return {nodes:[{id:'a',name:'本地节点',source:'手动',groupId:''},{id:'b',name:'香港01',source:'机场一',groupId:'sub:s1'},{id:'c',name:'Tokyo',source:'机场二',groupId:'sub:s2'}].map(n=>({...n,type:'vless',preference:'auto',supportsMihomo:true,supportsXray:true,mihomo:true,xray:true})),groups:[{id:'',name:'未分组',kind:'default',count:1},{id:'sub:s1',name:'机场一',kind:'subscription',count:1},{id:'sub:s2',name:'机场二',kind:'subscription',count:1}],expandedGroups:null,selected:'b',apps:[],rules:[],subscriptions:[{id:'s1',name:'机场一',count:1},{id:'s2',name:'机场二',count:1}],settings:{theme:'light',mode:'smart',tun:false,systemProxy:false},dark:false,version:'0.1.2',runtime:{status:'stopped',busy:false,logs:[],mapping:{},transfer:{up:0,down:0,uploadTotal:0,downloadTotal:0},up:0,down:0,upload:0,download:0}};}
async function handle(action,payload){const s=current.state;current.calls.push({action,payload});if(action==='saveGroup'){let g=payload.id&&s.groups.find(g=>g.id===payload.id);if(g)g.name=payload.name;else s.groups.push({id:'test-group',name:payload.name,kind:'custom',count:0});}if(action==='nodeEditData')return {text:'socks5://example.com:1080'};if(action==='saveNode')s.nodes.find(n=>n.id===payload.id).name=payload.name;if(action==='moveNodeGroup')s.nodes.find(n=>n.id===payload.id).groupId=payload.groupId;if(action==='deleteNode')s.nodes=s.nodes.filter(n=>n.id!==payload.id);if(action==='testNode'){if(payload.kind==='speed'&&payload.id==='b')throw Error('Synthetic timeout');return payload.kind==='delay'?{delay:42}:{speed:2500000};}if(action==='apps')return Array.from({length:40},(_,i)=>({name:'测试应用'+i+' LongApplicationName'.repeat(12),package:'app.example.'+'verylongpackagename'.repeat(12)+i,uid:10000+i}));if(action==='groupExpansion')s.expandedGroups=payload.ids;if(action==='select'||action==='selectNode')s.selected=payload.id;if(action==='connect'){s.runtime.status='connected';s.runtime.engine='Mihomo';s.runtime.delay=28;s.runtime.mapping={b:{engine:'mihomo'}};s.runtime.ports={mixed:20808};}if(action==='disconnect')s.runtime.status='stopped';return s;}
ipcMain.handle('zyx:action',async(_,action,payload={})=>{const value=await handle(action,payload);win.webContents.send('zyx:state',current.state);return {ok:true,value};});
ipcMain.on('android-preview',async(_,message)=>{const r=JSON.parse(message);let reply;try{reply={id:r.id,ok:true,value:await handle(r.action,r.payload||{})};}catch(e){reply={id:r.id,ok:false,error:e.message};}await win.webContents.executeJavaScript('window.receiveReply('+JSON.stringify(reply)+');window.receiveState('+JSON.stringify(current.state)+')');});
async function run(platform){
 current={state:fixture(),calls:[]};const errors=[];win=new BrowserWindow({width:platform==='android'?410:1240,height:890,show:false,webPreferences:{preload:platform==='android'?path.join(mobile,'test/preview-preload.cjs'):path.join(desktop,'src/preload.cjs'),nodeIntegration:false,contextIsolation:true,sandbox:true,backgroundThrottling:false}});
 win.webContents.on('console-message',(_,level,message)=>{if(level>=3&&!message.includes('Content Security Policy'))errors.push(message);});
 const js=s=>win.webContents.executeJavaScript(s).catch(e=>{throw Error(platform+': '+s+'\n'+e.message)});const click=async selector=>{await js(`document.querySelector(${JSON.stringify(selector)}).click()`);await wait(100);};
 const bulk=async kind=>{if(platform==='windows')return click('[data-action="ntAll'+kind+'"]');for(const g of [...current.state.groups]){await click('[data-action="ntGroupMenu"][data-id="'+g.id+'"]');await click('[data-action="ntGroup'+kind+'"][data-id="'+g.id+'"]');}};
 await win.loadFile(platform==='android'?path.join(mobile,'assets/web/index.html'):path.join(desktop,'ui/index.html'));await wait(250);await click('[data-page="nodes"]');
 assert.equal(await js(`document.querySelectorAll('.node-group-body:not([hidden])').length`),1);
 await click('[data-action="ntDelay"][data-id="b"]');assert.equal(current.calls.filter(c=>c.action==='testNode').length,1);
 await click('[data-action="ntSpeed"][data-id="a"]');
 assert.equal(await js(`document.querySelectorAll('.nt-results').length>=3`),true);
 await bulk('Delay');await wait(150);
 assert.ok(current.state.nodes.every(n=>current.calls.some(c=>c.action==='testNode'&&c.payload.kind==='delay'&&c.payload.id===n.id)));
 await bulk('Speed');await wait(150);
 assert.ok(current.state.nodes.every(n=>current.calls.some(c=>c.action==='testNode'&&c.payload.kind==='speed'&&c.payload.id===n.id)));
 assert.equal(current.calls.some(c=>['connect','disconnect','selectNode','select'].includes(c.action)),false);
 if(platform==='windows')assert.equal(await js(`{const tops=[...document.querySelectorAll('.node-toolbar button')].map(b=>b.getBoundingClientRect().top);Math.max(...tops)-Math.min(...tops)<1}`),true);else assert.equal(await js(`!document.querySelector('.page-title')&&!document.querySelector('.node-toolbar')&&!!document.querySelector('.mobile-group-actions')&&!document.querySelector('.group-kind')`),true);
 assert.equal(await js(`document.querySelector('#toast').textContent.includes('测试完成')&&document.querySelector('#toast').matches(':popover-open')`),true);
 await wait(3100);assert.equal(await js(`document.querySelector('#toast').matches(':popover-open')`),false);

 assert.equal(await js(`document.querySelector('#content').textContent.includes('2.50 MB/s')&&document.querySelector('#content').textContent.includes('42 ms')&&document.querySelector('#content').textContent.includes('失败')`),true);

 if(platform==='android'){await click('[data-action="geOpen"]');await click('[data-action="geManage"]');}else await click('[data-action="manageGroups"]');await click('[data-action="newGroup"]');
 await js(`document.querySelector('#group-form [name="name"]').value='Created group';document.querySelector('#group-form [type="submit"]').click()`);await wait(150);
 assert.ok(current.calls.some(c=>c.action==='saveGroup'&&c.payload.name==='Created group'));
 assert.equal(await js(`document.querySelector('#modal').open`),false);
 assert.equal(await js(`document.querySelector('[data-node-group="test-group"] .group-title').textContent`),'Created group');
 if(platform==='android'){await click('[data-action="geOpen"]');await click('[data-action="geManage"]');}else await click('[data-action="manageGroups"]');await click('[data-action="editGroup"][data-id="test-group"]');
 await js(`document.querySelector('#group-form [name="name"]').value='Renamed group';document.querySelector('#group-form [type="submit"]').click()`);await wait(150);
 assert.ok(current.calls.some(c=>c.action==='saveGroup'&&c.payload.id==='test-group'&&c.payload.name==='Renamed group'));
 assert.equal(await js(`document.querySelector('[data-node-group="test-group"] .group-title').textContent`),'Renamed group');
 if(platform==='android'){await click('[data-action="geOpen"]');await click('[data-action="geManage"]');}else await click('[data-action="manageGroups"]');await click('[data-action="geOpen"][data-id="sub:s2"]');
 assert.equal(await js(`document.querySelectorAll('.ge-node').length`),1);
 await click('[data-action="geEdit"][data-id="c"]');
 await js(`document.querySelector('#ge-edit [name="name"]').value='Edited Tokyo';document.querySelector('#ge-edit [type="submit"]').click()`);await wait(150);
 assert.equal(current.state.nodes.find(n=>n.id==='c').name,'Edited Tokyo');
 await click('[data-action="geMove"][data-id="c"]');
 await js(`document.querySelector('#ge-move [name="groupId"]').value='test-group';document.querySelector('#ge-move [type="submit"]').click()`);await wait(150);
 assert.equal(current.state.nodes.find(n=>n.id==='c').groupId,'test-group');
 await click('[data-action="geManage"]');await click('[data-action="geOpen"][data-id="test-group"]');
 await click('[data-action="geDelete"][data-id="c"]');assert.ok(current.state.nodes.some(n=>n.id==='c'));
 await click('[data-action="geConfirmDelete"][data-id="c"]');assert.equal(current.state.nodes.some(n=>n.id==='c'),false);
 current.state.nodes.push({...fixture().nodes.find(n=>n.id==='c')});
 await click('[data-action="geManage"]');
 await js(`{const d=document.querySelector('#modal');d.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:1,clientY:1}));d.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:1,clientY:1}));}`);
 assert.equal(await js(`document.querySelector('#modal').open`),false);
 current.state.groups=current.state.groups.filter(g=>g.id!=='test-group');await click('[data-page="nodes"]');

 assert.equal(await js(`document.querySelector('[data-node-group="sub:s2"] .node-group-body').hidden`),true);
 await click('[data-action="toggleGroup"][data-id="sub:s2"]');assert.ok(current.state.expandedGroups.includes('sub:s2'));
 if(platform==='android'){await handle('groupExpansion',{ids:[]});await js('window.receiveState('+JSON.stringify(current.state)+')');}else await click('[data-action="collapseGroups"]');assert.equal(await js(`document.querySelectorAll('.node-group-body:not([hidden])').length`),0);
 await js(`{const i=document.querySelector('#search');i.value='Tokyo';i.dispatchEvent(new Event('input',{bubbles:true}));}`);assert.equal(await js(`document.querySelector('[data-node-group="sub:s2"] .node-group-body').hidden`),false);assert.deepEqual(current.state.expandedGroups,[]);
 await js(`{const i=document.querySelector('#search');i.value='';i.dispatchEvent(new Event('input',{bubbles:true}));}`);assert.equal(await js(`document.querySelectorAll('.node-group-body:not([hidden])').length`),0);
 if(platform==='android'){await handle('groupExpansion',{ids:current.state.groups.map(g=>g.id)});await js('window.receiveState('+JSON.stringify(current.state)+')');}else await click('[data-action="expandGroups"]');assert.equal(await js(`document.querySelectorAll('.node-group-body:not([hidden])').length`),3);win.setSize(platform==='android'?412:1242,890);await wait(150);await fs.writeFile(path.join(desktop,'test-output',`groups-${platform}.png`),(await win.webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).toPNG());
 for(const kind of ['node','subscription']){
   if(platform==='android'){await click('#header-add');await click('[data-action="scanQr"]');}else await click('[data-action="scanQr"]');const bytes=(await fs.readFile(path.join(desktop,'test/fixtures/qr',kind+'.png'))).toString('base64');
   await js(`{const bytes=Uint8Array.from(atob(${JSON.stringify(bytes)}),c=>c.charCodeAt(0));const file=new File([bytes],'qr.png',{type:'image/png'}),data=new DataTransfer();data.items.add(file);const input=document.querySelector('.qr-dialog input');input.files=data.files;input.dispatchEvent(new Event('change',{bubbles:true}));}`);await wait(500);
   const selector=kind==='node'?'#import-form textarea':'#subscription-form [name=url]';assert.equal(await js(`!!document.querySelector(${JSON.stringify(selector)})`),true);
   const metadata=JSON.parse(await fs.readFile(path.join(desktop,'test/fixtures/qr',kind+'.json'),'utf8'));assert.equal(await js(`document.querySelector(${JSON.stringify(selector)}).value`),metadata.text);
   await click(platform==='android'?'#close':'#modal-close');
 }
 await js(`{const canvas=document.createElement('canvas');canvas.width=32;canvas.height=32;window.__testStream=canvas.captureStream(1);Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:async()=>window.__testStream}});HTMLMediaElement.prototype.play=function(){return Promise.resolve();};ZyxQr.open({onResult:()=>{}});document.querySelector('[data-qr=camera]').click();}`);await wait(100);await js(`ZyxQr.stop()`);assert.equal(await js(`window.__testStream.getTracks().every(t=>t.readyState==='ended')`),true);
 if(platform==='android'){
   current.state.nodes.push({id:'history',name:'Saved delay',lastDelay:91},{id:'error',name:'Failed delay',lastDelayError:'timeout'},{id:'untested',name:'Never tested'});
   await click('[data-page="home"]');await js('window.receiveState('+JSON.stringify(current.state)+')');await click('.node-current');
   assert.equal(await js(`document.querySelectorAll('.node-picker-item').length`),6);await fs.writeFile(path.join(mobile,'dist/home-node-picker-preview.png'),(await win.webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).toPNG());
   assert.equal(await js(`document.querySelector('[data-action="pickHomeNode"][data-id="history"] .picker-delay').textContent`),'91 ms');
   assert.equal(await js(`document.querySelector('[data-action="pickHomeNode"][data-id="error"] .picker-delay').textContent`),'延迟失败');
   assert.equal(await js(`document.querySelector('[data-action="pickHomeNode"][data-id="untested"] .picker-delay').textContent`),'未测试');
   assert.equal(await js(`document.querySelector('[data-action="pickHomeNode"][data-id="a"] .picker-delay').textContent`),'42 ms');
   await js(`{const i=document.querySelector('#node-picker-search');i.value='Tokyo';i.dispatchEvent(new Event('input',{bubbles:true}));}`);
   assert.equal(await js(`document.querySelectorAll('.node-picker-item:not([hidden])').length`),1);
   await click('[data-action="pickHomeNode"][data-id="c"]');assert.equal(current.state.selected,'c');assert.equal(await js(`document.querySelector('#modal').open`),false);
   assert.equal(await js(`!!document.querySelector('.hero')&&document.querySelector('header').getBoundingClientRect().height<=68`),true);
   current.state.nodes=current.state.nodes.filter(n=>!['history','error','untested'].includes(n.id));
   await click('[data-page="apps"]');await click('#header-add');await wait(100);
   assert.equal(await js(`{const list=document.querySelector('.pick-list');list.scrollWidth<=list.clientWidth+1&&list.scrollHeight>list.clientHeight}`),true);
   assert.equal(await js(`{const dialog=document.querySelector('#modal');dialog.scrollWidth<=dialog.clientWidth+1}`),true);
   await js(`document.querySelector('.pick-list').scrollTop=100`);assert.ok(await js(`document.querySelector('.pick-list').scrollTop>0`));await click('#close');
   await click('[data-page="home"]');assert.equal(await js(`document.querySelector('.connect')===null`),true);await click('.power[data-action="connect"]');assert.equal(await js(`document.querySelector('.power').getAttribute('aria-pressed')`),'true');await click('.power[data-action="disconnect"]');assert.equal(current.state.runtime.status,'stopped');win.setSize(410,890);await wait(250);await fs.writeFile(path.join(desktop,'test-output/android-power-switch.png'),(await win.webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).toPNG());
 }
 assert.deepEqual(errors,[]);reports.push({platform,passed:true,checks:['single-row toolbar','test completion notice auto dismisses','single latency and download speed without connection','bulk tests include collapsed groups and continue after failure','results displayed per node','enter group and edit node','move node between groups','delete requires confirmation','tap backdrop closes dialog','new group saved by actual submit button','group rename saved and displayed','subscription group names','default selected group expansion','collapse persistence','search temporarily opens matching group','QR image import to correct confirmation form','camera stream released on close',...(platform==='android'?['application picker scrolls vertically without horizontal overflow','round power connect/disconnect without extra button','compact header','home node picker displays recent saved delay, failed and untested states','picker search and direct selection stay on home page']:[])]});win.destroy();
}
app.whenReady().then(async()=>{await fs.mkdir(path.join(desktop,'test-output'),{recursive:true});await run('windows');await run('android');await fs.writeFile(path.join(desktop,'test-output/features-ui-report.json'),JSON.stringify(reports,null,2));app.quit();}).catch(e=>{require('node:fs').writeFileSync(path.join(desktop,'test-output/features-ui-error.txt'),e.stack||String(e));app.exit(1);});
