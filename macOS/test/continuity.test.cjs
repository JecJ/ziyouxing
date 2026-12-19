const test=require('node:test');
const assert=require('node:assert/strict');
const {Runtime}=require('../src/runtime.cjs');
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
test('two unreachable targets never tear down an active session',async()=>{
  const rt=new Runtime('unused','unused');
  rt.state={selected:'n',settings:{mode:'smart'}};
  rt.mapping={n:{tag:'n'}};rt.failures=0;rt.status='connected';
  const targets=new Set();
  rt.api=async url=>{targets.add(url);throw Error('timeout');};
  for(let i=0;i<5;i++)await rt.checkHealth();
  assert.equal(targets.size,2);assert.equal(rt.status,'connected');assert.equal(rt.failures,5);
  rt.api=async()=>({delay:34});await rt.checkHealth();assert.equal(rt.failures,0);
});
test('exited core recovers once and intentional shutdown stays stopped',async t=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'zyx-recovery-'));
  t.after(()=>fs.rm(dir,{recursive:true,force:true}));
  const rt=new Runtime('unused',dir);
  rt.status='connected';rt.state={selected:'n'};rt.refreshExitInfo=()=>{};
  let starts=0;
  rt.launch=async state=>{assert.equal(state.selected,'n');starts++;};
  const child=rt.child(process.execPath,['-e','process.exit(3)']);
  await new Promise(resolve=>child.once('exit',resolve));
  while(rt.busy)await new Promise(resolve=>setTimeout(resolve,10));
  assert.equal(starts,1);assert.equal(rt.status,'connected');
  rt.child(process.execPath,['-e','setTimeout(()=>{},5000)']);
  await rt.stop();assert.equal(rt.status,'stopped');assert.equal(starts,1);
});
