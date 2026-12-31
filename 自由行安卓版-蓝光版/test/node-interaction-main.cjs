const {app,BrowserWindow,ipcMain}=require('electron');const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),calls=[];let win;
const state={nodes:['a','b','c'].map((id,i)=>({id,name:['香港节点','日本节点','新加坡节点'][i],source:'界面测试',type:'vless',preference:'auto',mihomo:true,xray:true})),selected:'a',apps:[],rules:[],subscriptions:[],settings:{mode:'smart',theme:'light'},dark:false,version:'0.1.20',runtime:{status:'stopped',engine:'',error:'',delay:0,up:0,down:0,upload:0,download:0,logs:[]}};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
app.setPath('userData',path.join(root,'out/node-interaction-profile'));
app.whenReady().then(async()=>{
 win=new BrowserWindow({width:410,height:890,show:false,webPreferences:{preload:path.join(__dirname,'preview-preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,backgroundThrottling:false}});
 ipcMain.on('android-preview',(_,message)=>{const r=JSON.parse(message);calls.push(r);if(r.action==='select')state.selected=r.payload.id;const value=r.action==='nodeShareData'?{name:'香港节点',text:'vless://11111111-1111-4111-8111-111111111111@example.com:443?security=tls#'+encodeURIComponent('香港节点')}:state;void win.webContents.executeJavaScript('window.receiveReply('+JSON.stringify({id:r.id,ok:true,value})+');window.receiveState('+JSON.stringify(state)+')');});
 const js=s=>win.webContents.executeJavaScript(s);const count=()=>calls.filter(c=>c.action==='select').length;
 await win.loadFile(path.join(root,'assets/web/index.html'));await win.webContents.insertCSS('.node-swipe-row>*{transition:none!important}');await wait(250);await js(`document.querySelector('[data-page="nodes"]').click()`);
 assert.equal(await js(`document.querySelectorAll('[data-action="select"]').length`),0);
 assert.equal(await js(`[...document.querySelectorAll('.node-delete')].every(b=>b.hidden)`),true);
 assert.equal(await js(`document.querySelectorAll('.node-selectable [data-change="node-group"]').length`),0);
 const geometry=()=>js(`Array.from(document.querySelectorAll('.node-selectable,.node-content,.node-content .name,.node-content .node-more'),e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height]})`);

 await js(`document.querySelector('[data-node-id="b"] .name').click()`);await wait(100);assert.equal(state.selected,'b');assert.equal(count(),1);
 await js(`document.querySelector('[data-node-id="b"] .name').click()`);await wait(50);assert.equal(count(),1);
 await js(`document.querySelector('[data-node-id="a"] .node-more').click(); document.querySelector('#modal select[data-change=preference]').click();document.querySelector('#close').click()`);await wait(50);assert.equal(count(),1);
 await js(`document.querySelector('[data-node-id="a"]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:1,isPrimary:true,clientX:90,clientY:100}))`);await wait(550);
 await js(`{const c=document.querySelector('[data-node-id="a"]');c.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:1,clientX:90,clientY:100}));c.click();}`);
 assert.equal(await js(`!!document.querySelector('.node-context-options [data-action="shareNode"]')&&!!document.querySelector('.node-context-options [data-action="deleteNode"]')`),true);assert.equal(count(),1);
 await js(`document.querySelector('.node-context-options [data-action="shareNode"]').click()`);assert.equal(await js(`!!document.querySelector('[data-action="nodeQr"]')&&!!document.querySelector('[data-action="nodeCopy"]')`),true);
 await js(`document.querySelector('[data-action="nodeQr"]').click()`);await wait(150);
 const shared=await js(`(async()=>{const src=document.querySelector('.node-qr-image img').src;const bytes=Uint8Array.from(atob(src.split(',')[1]),c=>c.charCodeAt(0));return ZyxQr.decodeImageFile(new File([bytes],'share.png',{type:'image/png'}));})()`);assert.equal(shared.kind,'node');assert.ok(shared.value.includes('example.com:443'));
 await js(`document.querySelector('[data-action="nodeCopy"]').click()`);await wait(50);assert.equal(calls.filter(c=>c.action==='copyNode').length,1);assert.equal(calls.find(c=>c.action==='copyNode').payload.id,'a');await js(`document.querySelector('#close').click()`);
 assert.equal(await js(`{const r=document.querySelector('.node-swipe-row');Math.abs(r.getBoundingClientRect().width-r.querySelector('.node-selectable').getBoundingClientRect().width)<1}`),true);
 const beforeSwipe=await geometry();
 const checkSliding=async(id,offset)=>{const g=await geometry();const base=beforeSwipe;const indices=id==='b'?[4,5,6,7]:[8,9,10,11];for(let i=0;i<g.length;i++){assert.equal(g[i][2],base[i][2]);assert.equal(g[i][3],base[i][3]);assert.ok(Math.abs(g[i][0]-base[i][0]-(indices.includes(i)?offset:0))<1);}assert.equal(await js(`{const b=document.querySelector('[data-node-id="${id}"]').parentElement.querySelector('${offset>0?'.node-share':'.node-delete'}');const r=b.getBoundingClientRect();r.left>=0&&r.right<=innerWidth&&r.width>=64&&getComputedStyle(b).opacity==='1'}`),true);};

 await js(`{const c=document.querySelector('[data-node-id="b"]');for(const [type,x] of [['pointerdown',80],['pointermove',126],['pointerup',126]])c.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:7,isPrimary:true,clientX:x,clientY:204}));}`);assert.equal(await js(`!document.querySelector('[data-node-id="b"]').parentElement.querySelector('.node-share').hidden&&document.querySelector('[data-node-id="b"]').parentElement.querySelector('.node-delete').hidden`),true);assert.equal(count(),1);
 await wait(260);

 assert.equal(await js(`{const c=document.querySelector('[data-node-id="b"]');c.parentElement.querySelector('.node-share').getBoundingClientRect().right<c.getBoundingClientRect().left}`),true,await js(`{const c=document.querySelector('[data-node-id="b"]');JSON.stringify({card:c.getBoundingClientRect().toJSON(),button:c.parentElement.querySelector('.node-share').getBoundingClientRect().toJSON(),transform:getComputedStyle(c).transform,style:c.parentElement.style.cssText})}`));
 await checkSliding('b',76);
 await js(`document.querySelector('#search').click()`);await wait(260);
 await js(`{const c=document.querySelector('[data-node-id="c"]');for(const [type,x,y] of [['pointerdown',150,200],['pointermove',108,204]])c.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:2,isPrimary:true,clientX:x,clientY:y}));}`);
 assert.equal(await js(`!document.querySelector('[data-node-id="c"]').parentElement.querySelector('.node-delete').hidden`),true);
 await js(`document.querySelector('[data-node-id="c"]').dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:2,clientX:108,clientY:204}))`);
 assert.equal(await js(`!document.querySelector('[data-node-id="c"]').parentElement.querySelector('.node-delete').hidden`),true);assert.equal(count(),1);
 await wait(260);

 assert.equal(await js(`{const c=document.querySelector('[data-node-id="c"]');c.parentElement.querySelector('.node-delete').getBoundingClientRect().left>c.getBoundingClientRect().right}`),true);
 assert.equal(await js(`{const row=document.querySelector('[data-node-id="c"]').parentElement;Number(row.style.getPropertyValue('--action-progress'))===1}`),true);
 await checkSliding('c',-76);
 await js(`document.querySelector('[data-node-id="c"]').scrollIntoView({block:'center'})`);
 await wait(250);
 assert.equal(await js(`getComputedStyle(document.querySelector('[data-node-id="c"]').parentElement.querySelector('.node-delete')).display!=='none'`),true);
 await fs.writeFile(path.join(root,'dist/nodes-delete-preview.png'),(await win.webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).toPNG());
 await js(`document.querySelector('[data-node-id="c"]').parentElement.querySelector('.node-delete').click();document.querySelector('[data-action="confirmDelete"]').click()`);await wait(60);assert.equal(calls.filter(c=>c.action==='deleteNode').length,1);assert.equal(calls.find(c=>c.action==='deleteNode').payload.id,'c');
 await fs.writeFile(path.join(root,'out/node-interaction-report.json'),JSON.stringify({passed:true,checks:['card uses full available width without reserved gutters','entire card translates 76px with unchanged width and internal layout','share and delete buttons fully visible within viewport','no group dropdown inside nodes','whole-card selection','reselect no-op','kernel dropdown independent','delete hidden by default','long press opens share and delete menu','share offers QR and clipboard','generated QR decodes to the current node','clipboard targets current node only','left swipe reveals delete without selection','right swipe reveals share without selection','deletion requires explicit confirmation']},null,2));app.quit();
}).catch(async e=>{await fs.writeFile(path.join(root,'out/node-interaction-error.txt'),e.stack);app.exit(1);});
