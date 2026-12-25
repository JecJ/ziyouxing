const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {Runtime}=require('../src/runtime.cjs');
async function fixture(t){
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'zyx-switch-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 const r=new Runtime(dir,dir);await fs.mkdir(r.dir);r.status='connected';r.delay=50;r.ports={mixed:57700,api:57701,dns:57702,geo:57703,bridge:32100};r.token='test';
 const nodes=['a','b'].map(id=>({id,name:id,preference:'xray',xray:{protocol:'socks',settings:{servers:[{address:'example.test',port:1080}]}}}));
 r.state={selected:'a',nodes,apps:[],rules:[],settings:{mode:'smart'}};r.mapping={a:{tag:'n-a',engine:'xray'},b:{tag:'n-b',engine:'xray'}};
 r.stop=r.killCores=r.recover=async()=>assert.fail('Switch must not stop cores or system proxy');r.refreshExitInfo=async()=>{};r.probe=async id=>{assert.equal(id,'b');return 30;};return r;
}
function controller(r){
 let now='n-a';
 r.api=async(url,method,body)=>{
   assert.equal(url,'/proxies/PROXY');
   if(method==='PUT')now=body.name;
   else return {now};
 };
}
test('switch keeps loaded bridge order and does not reload the config',async t=>{
 const r=await fixture(t);controller(r);
 await r.switchNode({...r.state,selected:'b',nodes:[...r.state.nodes].reverse()});
 assert.equal(r.state.nodes[0].id,'a');assert.equal(r.state.selected,'b');assert.equal(r.delay,30);
});
test('delay endpoint 503 does not prevent selection',async t=>{
 const r=await fixture(t);controller(r);r.probe=async()=>{throw Error('内核接口响应 503')};
 await r.switchNode({...r.state,selected:'b'});
 assert.equal(r.status,'connected');assert.equal(r.state.selected,'b');assert.equal(r.busy,false);
});
test('slow probe never blocks the next switch or overwrites its latency',async t=>{
 const r=await fixture(t);controller(r);let finish;
 r.probe=id=>id==='b'?new Promise(resolve=>{finish=resolve}):Promise.resolve(10);
 await r.switchNode({...r.state,selected:'b'});
 await r.switchNode({...r.state,selected:'a'});
 finish(999);await new Promise(resolve=>setImmediate(resolve));
 assert.equal(r.state.selected,'a');assert.equal(r.delay,10);
});
test('a real selector failure restores previous node and latency',async t=>{
 const r=await fixture(t);controller(r);const api=r.api,puts=[];
 r.api=async(...args)=>{
   if(args[1]==='PUT')puts.push(args[2].name);
   const result=await api(...args);
   if(args[2]?.name==='n-b')throw Error('selector failed');
   return result;
 };
 await assert.rejects(r.switchNode({...r.state,selected:'b'}),/selector failed/);
 assert.deepEqual(puts,['n-b','n-a']);assert.equal(r.state.selected,'a');assert.equal(r.delay,50);assert.equal(r.busy,false);
});
