const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),YAML=require('yaml');
const {Runtime}=require('../src/runtime.cjs');
async function fixture(t){
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'zyx-switch-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 const r=new Runtime(dir,dir);await fs.mkdir(r.dir);r.status='connected';r.delay=50;r.ports={mixed:57700,api:57701,dns:57702,geo:57703,bridge:32100};r.token='test';
 const nodes=['a','b'].map(id=>({id,name:id,preference:'xray',xray:{protocol:'socks',settings:{servers:[{address:'example.test',port:1080}]}}}));
 r.state={selected:'a',nodes,apps:[],rules:[],settings:{mode:'smart'}};r.mapping={a:{tag:'n-a',engine:'xray'},b:{tag:'n-b',engine:'xray'}};
 r.stop=r.killCores=r.recover=async()=>assert.fail('Switch must not stop cores or system proxy');r.refreshExitInfo=async()=>{};r.probe=async id=>{assert.equal(id,'b');return 30;};return r;
}
test('connected selection hot reloads and selects the target without stopping; drag order preserves Xray bridge ports',async t=>{
 const r=await fixture(t),calls=[];r.api=async(...args)=>calls.push(args);
 await r.switchNode({...r.state,selected:'b',nodes:[...r.state.nodes].reverse()});
 assert.equal(r.status,'connected');assert.equal(r.state.selected,'b');assert.equal(r.delay,30);assert.equal(r.busy,false);
 const c=YAML.parse(calls[0][2].payload);assert.equal(c.proxies.find(p=>p.name==='n-a').port,32100);assert.equal(c.proxies.find(p=>p.name==='n-b').port,32101);assert.equal(c.listeners[0].proxy,'n-b');assert.deepEqual(calls[1],['/proxies/PROXY','PUT',{name:'n-b'}]);
});
test('unreachable target keeps original connection and does not apply config',async t=>{
 const r=await fixture(t);r.api=async()=>assert.fail('Must probe first');r.probe=async()=>{throw Error('unreachable');};
 await assert.rejects(r.switchNode({...r.state,selected:'b'}),/unreachable/);assert.equal(r.state.selected,'a');assert.equal(r.status,'connected');assert.equal(r.busy,false);
});
test('selector failure restores original configuration and selection',async t=>{
 const r=await fixture(t),calls=[];let failed=false;r.api=async(...args)=>{calls.push(args);if(args[0]==='/proxies/PROXY'&&args[2].name==='n-b'&&!failed){failed=true;throw Error('selector failed');}};
 await assert.rejects(r.switchNode({...r.state,selected:'b'}),/selector failed/);assert.equal(r.state.selected,'a');assert.equal(r.delay,50);assert.equal(r.status,'connected');assert.deepEqual(calls.at(-1),['/proxies/PROXY','PUT',{name:'n-a'}]);
});
