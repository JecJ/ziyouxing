'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const {Runtime}=require('../src/runtime.cjs');
const {NodeLatency}=require('../src/node-latency.cjs');
const tick=()=>new Promise(resolve=>setImmediate(resolve));

function connected(measure){
  const r=new Runtime('unused','unused',()=>{},measure);
  r.status='connected';r.failures=0;r.ports={geo:7101,mixed:7102};
  r.state={selected:'a',nodes:[{id:'a',name:'A'},{id:'b',name:'B'}],settings:{mode:'smart'}};
  r.mapping={a:{tag:'n-a'},b:{tag:'n-b'}};
  let now='n-a';
  r.api=async(url,method,body)=>{
    assert.equal(url,'/proxies/PROXY');
    if(method==='PUT')now=body.name;
    return {now};
  };
  r.refreshExitInfo=async()=>{};
  r.probe=async()=>2196;
  return r;
}

test('live and manual probes share one pinned measurement, independent of health',async()=>{
  let calls=0;
  const r=connected(async port=>{calls++;assert.equal(port,r.ports.geo);return {delay:78};});
  r.refreshLatency();
  assert.equal(r.snapshot().nodeDelays.a.pending,true);
  assert.equal(r.snapshot().delay,null);
  const result=await r.testLatency('a',()=>assert.fail('must use the live listener'));
  assert.equal(result.delay,78);
  assert.equal(calls,1);
  await r.checkHealth();
  assert.equal(r.delay,2196);
  assert.equal(r.snapshot().delay,78);
  assert.equal(r.snapshot().nodeDelays.a.delay,78);
  assert.ok(r.snapshot().nodeDelays.a.time>0);
  r.probe=async()=>{throw Error('503');};
  await r.checkHealth();
  assert.equal(r.failures,1);
  assert.equal(r.snapshot().delay,78);
  assert.equal(r.status,'connected');
  r.nodeLatency.clear();
});

test('A -> B -> A discards late success and rejection; cleanup cancels in-flight measurements',async()=>{
  const tasks=[];
  const r=connected((port,signal)=>new Promise((resolve,reject)=>tasks.push({resolve,reject,signal})));
  r.refreshLatency();await tick();
  await r.switchNode({...r.state,selected:'b'});await tick();
  assert.equal(tasks[0].signal.aborted,true);
  assert.equal(r.snapshot().nodeDelays.a,undefined);
  await r.switchNode({...r.state,selected:'a'});await tick();
  tasks[2].resolve({delay:45});await tick();
  tasks[0].resolve({delay:999});tasks[1].reject(Error('late'));await tick();
  assert.equal(r.snapshot().delay,45);
  assert.equal(r.snapshot().nodeDelays.b,undefined);
  const pending=r.testLatency('a');await tick();
  r.killCores=r.recover=async()=>{};
  r.dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'latency-'));
  try {await r.stop();} finally {fs.rmdirSync(r.dir);}
  assert.equal(tasks[3].signal.aborted,true);
  tasks[3].resolve({delay:999});await assert.rejects(pending);
  assert.equal(r.snapshot().delay,null);
  assert.deepEqual(Object.keys(r.snapshot().nodeDelays),[]);
});

test('invalid and failed samples erase an earlier success and never drop the connection',async()=>{
  const r=connected(async()=>({delay:78}));
  await r.testLatency('a');
  for(const invalid of [0,null,undefined,NaN,Infinity,-1,'78']){
    r.nodeLatency.measure=async()=>({delay:invalid});
    await assert.rejects(r.testLatency('a'));
    assert.equal(r.snapshot().delay,null);
    assert.equal(r.snapshot().nodeDelays.a.pending,false);
  }
  r.nodeLatency.measure=async()=>{throw Error('timeout');};
  await assert.rejects(r.testLatency('a'),/timeout/);
  assert.equal(r.status,'connected');
  assert.equal(r.failures,0);
  r.nodeLatency.clear();
});

test('isolated results expire, are invalidated by edits, and cannot override a live switch',async t=>{
  t.mock.timers.enable({apis:['Date'],now:1700000000000});
  const l=new NodeLatency();
  await l.run('b',async()=>({delay:99}),false);
  assert.equal(l.snapshot(null).nodeDelays.b.delay,99);
  assert.equal(l.snapshot(null).delay,null);
  t.mock.timers.tick(300000);
  assert.equal(l.snapshot(null).nodeDelays.b,undefined);
  l.clear();
  const r=connected(async()=>({delay:23}));
  let finish;
  const stale=r.testLatency('b',()=>new Promise(resolve=>{finish=resolve;}));await tick();
  await r.switchNode({...r.state,selected:'b'});await tick();
  finish({delay:999});await assert.rejects(stale);
  assert.equal(r.snapshot().delay,23);
  t.mock.timers.tick(120000);
  assert.equal(r.snapshot().delay,null);
  r.status='stopped';
  const edited=r.testLatency('b',()=>new Promise(resolve=>{finish=resolve;}));await tick();
  r.nodeLatency.clear();
  finish({delay:50});await assert.rejects(edited);
  assert.equal(r.snapshot().nodeDelays.b,undefined);
});

test('overview, status, rows and picker share positive, pending, failed and stale states',()=>{
  const window={addEventListener(){}}, document={addEventListener(){}};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../ui/node-tests.js'),'utf8'),{document,window});
  const ui=window.ZyxNodeTests, now=Date.now();
  const entry={live:true,delay:78,time:now,expiresAt:now+120000,pending:false};
  const state={selected:'a',runtime:{status:'connected',delay:2196,nodeDelays:{a:entry}}};
  ui.init({state:()=>state});
  const views=()=>[ui.metric(),ui.metric(true),ui.status(state.selected),ui.result(state.selected)];
  for (const html of views()) {
    assert.match(html,/78/);assert.doesNotMatch(html,/2196/);
    assert.match(html,/\d{2}:\d{2}:\d{2}/);
  }
  assert.match(ui.metric(),/data-action="ntDelay" data-id="a"/);
  entry.pending=true;
  for (const html of views())assert.match(html,/测速中/);
  entry.pending=false;entry.delay=0;
  for (const html of views()){assert.match(html,/失败/);assert.doesNotMatch(html,/0 ms/);}
  entry.delay=78;entry.expiresAt=now;
  for (const html of views())assert.doesNotMatch(html,/78|2196|undefined ms|null ms/);
  entry.expiresAt=now+120000;state.selected='b';
  assert.doesNotMatch(ui.result('a'),/78/);
  state.selected='a';state.runtime.status='stopped';
  for(const html of views())assert.doesNotMatch(html,/78|2196/);
  entry.live=false;
  assert.match(ui.result('a'),/78 ms/);
});
