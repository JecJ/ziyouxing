const {test}=require('node:test'),assert=require('node:assert/strict'),{EventEmitter}=require('node:events');
const {motionGeometry,attachTaskbarMotion}=require('../src/taskbar-motion.cjs');
test('taskbar landing geometry keeps the whole source frame and lands on the icon across displays',()=>{
 for(const from of [{x:100,y:50,width:1240,height:850},{x:-1800,y:100,width:1000,height:700}])for(const target of [{x:700,y:1040,width:60,height:40},{x:-1920,y:400,width:50,height:48},{x:2500,y:-60,width:50,height:40}]){
  const g=motionGeometry(from,target);assert.equal(g.bounds.x+g.from.x,from.x);assert.equal(g.bounds.y+g.from.y,from.y);assert.equal(g.from.width,from.width);
  assert.ok(Math.abs(g.bounds.x+g.to.x+g.to.width/2-(target.x+target.width/2))<=.5);assert.ok(Math.abs(g.bounds.y+g.to.y+g.to.height/2-(target.y+target.height/2))<=.5);
  assert.ok(g.to.x>=0&&g.to.y>=0&&g.to.x+g.to.width<=g.bounds.width&&g.to.y+g.to.height<=g.bounds.height);
 }
});
function fixture({captureFails=false,hold=false,targetSource='taskbar-button',targetX=()=>800}={}){
 const win=new EventEmitter();let minimized=false;win.getBounds=()=>({x:100,y:50,width:1000,height:700});win.getTitle=()=>'Test';win.isDestroyed=()=>false;win.isMinimized=()=>minimized;win.minimize=()=>{minimized=true;win.emit('minimize');};
 win.webContents=new EventEmitter();win.webContents.capturePage=async()=>{if(captureFails)throw Error('No capture');return {toDataURL:()=> 'data:image/png;base64,test'};};
 let overlay,release;class Overlay{constructor(){overlay=this;this.visible=false;this.dead=false;this.calls=[];this.webContents={executeJavaScript:async script=>{this.calls.push(script);if(script==='window.playTaskbarTransition()'&&hold)await new Promise(r=>{release=r;});if(script==='window.cancelTaskbarTransition()'&&release)release();}};}isDestroyed(){return this.dead;}setIgnoreMouseEvents(){}setAlwaysOnTop(){}setMenu(){}loadFile(){return Promise.resolve();}setBounds(b){this.bounds=b;}showInactive(){this.visible=true;}hide(){this.visible=false;}destroy(){this.dead=true;}}
 const screen={getDisplayMatching:()=>({bounds:{x:0,y:0,width:1920,height:1080},workArea:{x:0,y:0,width:1920,height:1040}}),screenToDipRect:(_,r)=>({...r,x:r.x/2,y:r.y/2,width:r.width/2,height:r.height/2})};
 const motion=attachTaskbarMotion(win,{BrowserWindow:Overlay,screen,queryTaskbar:async()=>({source:targetSource,rect:{x:targetX(),y:2080,width:120,height:80}})});
 return {win,motion,get overlay(){return overlay;},get minimized(){return minimized;},release:()=>release?.(),restore:()=>{minimized=false;}};
}
test('whole-window overlay lands on DPI-converted button, then hides without changing original bounds',async()=>{
 const f=fixture(),before=f.win.getBounds();await f.motion.refreshTarget();await f.motion.minimize();assert.equal(f.minimized,true);assert.equal(f.overlay.visible,false);assert.deepEqual(f.win.getBounds(),before);
 const prepare=f.overlay.calls.find(s=>s.startsWith('window.prepareTaskbarTransition('));const p=JSON.parse(prepare.slice('window.prepareTaskbarTransition('.length,-1));assert.equal(p.targetSource,'taskbar-button');assert.equal(p.bounds.y+p.to.y+p.to.height/2,1060);f.win.emit('closed');
});
test('capture failure and reduced motion still minimize safely without an overlay',async()=>{
 const f=fixture({captureFails:true});await f.motion.minimize();assert.equal(f.minimized,true);assert.equal(f.overlay,undefined);f.win.emit('closed');
 const quiet=fixture();await quiet.motion.minimize({animate:false});assert.equal(quiet.minimized,true);assert.equal(quiet.overlay,undefined);quiet.win.emit('closed');
});
test('restore during the shrinking animation cancels the overlay and keeps the restored window available',async()=>{
 const f=fixture({hold:true});const pending=f.motion.minimize();for(let i=0;i<20&&!f.minimized;i++)await new Promise(r=>setTimeout(r,1));assert.equal(f.minimized,true);assert.equal(f.overlay.visible,true);f.win.emit('restore');await pending;assert.equal(f.overlay.visible,false);f.win.emit('closed');
});

test('unknown/area-only taskbar locations never animate towards the taskbar center',async()=>{
 for(const targetSource of ['taskbar-area',null]){const f=fixture({targetSource});await f.motion.minimize();assert.equal(f.minimized,true);assert.equal(f.overlay,undefined);assert.equal(f.motion.getTarget(),null);f.win.emit('closed');}
});
test('MSAA icon is accepted and each click refreshes a moved taskbar icon',async()=>{
 let x=800;const f=fixture({targetSource:'taskbar-button-msaa',targetX:()=>x});await f.motion.minimize();f.restore();x=1200;await f.motion.minimize();const prepares=f.overlay.calls.filter(s=>s.startsWith('window.prepareTaskbarTransition(')).map(s=>JSON.parse(s.slice('window.prepareTaskbarTransition('.length,-1)));assert.equal(prepares.length,2);assert.equal(prepares[0].targetRect.x,400);assert.equal(prepares[1].targetRect.x,600);f.win.emit('closed');
});

test('missing taskbar target plays a local transition without inventing a landing point',async()=>{
 const f=fixture({targetSource:'taskbar-area'});
 const scripts=[];
 f.win.webContents.executeJavaScript=async s=>{scripts.push(s);};
 await f.motion.minimize();
 assert.deepEqual(scripts,['window.zyxWindowExit?.()']);
 assert.equal(f.minimized,true);
 assert.equal(f.overlay,undefined);
 f.win.emit('closed');
});
test('unresponsive taskbar lookup cannot hold up minimization indefinitely',async()=>{
 const f=fixture();
 const slow=attachTaskbarMotion(f.win,{queryTaskbar:()=>new Promise(()=>{})});
 await slow.minimize();
 assert.equal(f.minimized,true);
 f.win.emit('closed');
});
