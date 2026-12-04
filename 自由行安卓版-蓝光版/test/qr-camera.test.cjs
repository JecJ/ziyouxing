const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'../assets/web/qr-scanner.js'),'utf8');
function harness(platform='desktop'){
  const android=path.join(__dirname,'../../自由行安卓版/assets/web/qr-scanner.js');
  const source=platform==='android'&&fs.existsSync(android)?fs.readFileSync(android,'utf8'):code;
  let timers=[],pending=[],requests=0,stopped=0,results=[],frames=0,throws=0,decoded=null;
  const nodes={},dialog={open:false,remove(){this.removed=true},setAttribute(){},showModal(){this.open=true},close(){this.open=false},addEventListener(){},querySelector(s){return nodes[s]||(nodes[s]={textContent:'',files:[],click(){},play:async()=>{},readyState:2,videoWidth:1920,videoHeight:1080})}};
  const canvas={getContext:()=>({drawImage(){frames++;if(throws>0){throws--;throw Error('one bad frame')}},getImageData:()=>({data:new Uint8ClampedArray(4)})})};
  const context={ZyxShare:require('../assets/web/share-codec.js'),module:{exports:{}},URL,Uint8ClampedArray,Date,Promise,Error,document:{hidden:false,createElement:t=>t==='dialog'?dialog:canvas,body:{appendChild(){}},addEventListener(){}},navigator:{mediaDevices:{getUserMedia(){requests++;return new Promise((resolve,reject)=>pending.push({resolve:()=>resolve({getTracks:()=>[{stop(){stopped++}}]}),reject}))}}},jsQR:()=>decoded?{data:decoded}:null,setTimeout:f=>{timers.push(f);return f},clearTimeout:f=>{timers=timers.filter(t=>t!==f)}};
  vm.runInNewContext(source,context);const qr=context.module.exports;
  return {qr,dialog,nodes,results,stats:()=>({requests,stopped,frames,timers:timers.length}),resolve:()=>pending.shift().resolve(),reject:()=>pending.shift().reject(Object.assign(Error(),{name:'NotAllowedError'})),flush:async()=>{for(let i=0;i<12;i++)await Promise.resolve()},tick:async()=>{const f=timers.shift();if(f)await f()},bad:()=>{throws=1},decoded:t=>{decoded=t},open:()=>qr.open({onResult:r=>results.push(r)})};
}
for(const platform of ['android'])test(platform+' camera survives permission pause, background/resume, bad frames, and releases tracks',async()=>{
  const h=harness(platform);h.open();assert.equal(h.stats().requests,1);
  h.qr.pause();h.resolve();await h.flush();assert.equal(h.stats().stopped,1);assert.equal(h.stats().timers,0);
  h.qr.resume();assert.equal(h.stats().requests,2);h.resolve();await h.flush();assert.ok(h.stats().timers>0);
  h.bad();await h.tick();assert.ok(h.stats().timers>0,'transient pixel error must not terminate the scan loop');
  h.qr.pause();h.qr.resume();assert.equal(h.stats().requests,3);h.resolve();await h.flush();
  h.decoded('vless://11111111-1111-4111-8111-111111111111@example.test:443?security=reality#Test');await h.tick();
  assert.equal(h.results.length,1);assert.equal(h.results[0].kind,'node');assert.equal(h.dialog.removed,true);assert.equal(h.stats().stopped,3);assert.equal(h.stats().timers,0);
});
test('permission denial is visible and camera can be retried',async()=>{const h=harness();h.open();h.reject();await h.flush();assert.match(h.nodes['.qr-status'].textContent,/权限/);h.nodes['[data-qr="camera"]'].onclick();h.resolve();await h.flush();assert.ok(h.stats().timers>0);h.qr.stop();});
test('unsupported QR is reported while scanning continues; then node is accepted',async()=>{const h=harness();h.decoded('https://');h.open();h.resolve();await h.flush();assert.equal(h.results.length,0);assert.ok(h.stats().timers>0);h.decoded('trojan://password@example.test:443#node');await h.tick();assert.equal(h.results.length,1);});
test('closing before permission resolves prevents a late camera or import',async()=>{const h=harness();h.open();h.qr.stop();h.resolve();await h.flush();assert.equal(h.stats().stopped,1);assert.equal(h.stats().timers,0);assert.equal(h.results.length,0);});
