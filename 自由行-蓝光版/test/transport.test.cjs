const {test}=require('node:test'),assert=require('node:assert/strict');const http=require('node:http'),net=require('node:net'),fs=require('node:fs/promises'),path=require('node:path');const {Runtime,freePort}=require('../src/runtime.cjs');
const root=path.resolve(__dirname,'..');
test('live switching routes normal and exit requests through each of three distinct local proxies despite probe 503; direct LAN bypasses proxy',{timeout:60000},async()=>{
  const origin=http.createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/plain'});res.end('ziyouxing-local-ok');});await new Promise(r=>origin.listen(0,'127.0.0.1',r));let count=0;const sockets=new Set();
  const paths=[];const makeProxy=id=>net.createServer(socket=>{sockets.add(socket);socket.on('close',()=>sockets.delete(socket));let buffer=Buffer.alloc(0),stage=0;const receive=data=>{buffer=Buffer.concat([buffer,data]);if(stage===0){if(buffer.length<2||buffer.length<2+buffer[1])return;buffer=buffer.subarray(2+buffer[1]);socket.write(Buffer.from([5,0]));stage=1;}
    if(stage===1){if(buffer.length<5)return;const length=buffer[3]===1?10:buffer[3]===3?7+buffer[4]:22;if(buffer.length<length)return;stage=2;count++;paths.push(id);socket.removeListener('data',receive);const remain=buffer.subarray(length);const remote=net.connect(origin.address().port,'127.0.0.1',()=>{socket.write(Buffer.from([5,0,0,1,127,0,0,1,0,0]));if(remain.length)remote.write(remain);socket.pipe(remote);remote.pipe(socket);});remote.on('error',()=>socket.destroy());socket.on('close',()=>remote.destroy());}}
    socket.on('data',receive);socket.on('error',()=>{});
  });const servers=['mihomo-test','xray-test','sb-test'].map(makeProxy);const socks=servers[0];for(const server of servers)await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const dir=path.join(root,'test-output/transport');await fs.mkdir(dir,{recursive:true});const runtime=new Runtime(path.join(root,'resources'),dir,()=>{});runtime.busy=true;runtime.token='local-test-only';runtime.ports={mixed:await freePort(),api:await freePort(),dns:await freePort(),bridge:await freePort(),geo:await freePort()};
  const base={type:'socks5',name:'local',server:'127.0.0.1',port:socks.address().port,udp:true};const nodes=[{id:'mihomo-test',name:'M',preference:'mihomo',mihomo:base},{id:'xray-test',name:'X',preference:'xray',mihomo:base}];
  nodes.push({id:'sb-test',name:'S',preference:'singbox',mihomo:base});
  nodes.forEach((n,i)=>{n.mihomo={...base,port:servers[i].address().port};});
  const state={nodes,selected:nodes[0].id,apps:[],rules:[{domain:'blocked.invalid',mode:'reject'},{domain:'allowed.blocked.invalid',mode:'proxy'}],settings:{mode:'smart',tun:false,systemProxy:false}};
  try{
    await runtime.launch(state);
    assert.equal(runtime.mapping['sb-test'].engine,'singbox');
    assert.ok(runtime.children.some(c=>c.spawnfile.includes('sing-box')));
    for(const n of nodes){const before=count;const response=await runtime.api(`/proxies/${encodeURIComponent(runtime.mapping[n.id].tag)}/delay?timeout=8000&url=${encodeURIComponent('http://transport.ziyouxing.invalid/check')}`);assert.ok(response.delay>=0);assert.ok(count>before,`${n.id} did not reach SOCKS upstream`);}
    const request=(url,port=runtime.ports.mixed)=>new Promise((resolve,reject)=>{const req=http.get({host:'127.0.0.1',port,path:url,headers:{Host:new URL(url).host}},res=>{let b='';res.on('data',c=>b+=c);res.on('end',()=>resolve(b));});req.on('error',reject);req.setTimeout(8000,()=>req.destroy(Error('timeout')));});
    const before=count;assert.equal(await request(`http://127.0.0.1:${origin.address().port}/direct`),'ziyouxing-local-ok');assert.equal(count,before,'LAN traffic must bypass proxy');
    assert.equal(await request('http://transport.ziyouxing.invalid/proxy'),'ziyouxing-local-ok');assert.ok(count>before,'foreign traffic must use proxy');
    const hits=count;
    const denied=await request('http://ads.blocked.invalid/test').catch(()=>null);
    assert.notEqual(denied,'ziyouxing-local-ok');assert.equal(count,hits,'blocked website reached upstream');
    assert.equal(await request('http://allowed.blocked.invalid/test'),'ziyouxing-local-ok');
    assert.ok(count>hits,'specific exception must override parent domain');
    runtime.busy=false;runtime.status='connected';runtime.state=structuredClone(state);
    const pids=runtime.children.map(c=>c.pid),ports={...runtime.ports};
    runtime.probe=async()=>{throw Error('内核接口响应 503')};
    runtime.refreshExitInfo=async()=>{};
    const {realDelay}=require('../src/real-delay.cjs');
    const localUrl='http://transport.ziyouxing.invalid/latency';
    runtime.nodeLatency.measure=(port,signal)=>realDelay(port,[localUrl],undefined,signal);
    for(const n of [nodes[1],nodes[2],nodes[0]]){
      paths.length=0;
      await runtime.switchNode({...state,selected:n.id});
      const measurement=await runtime.testLatency(n.id,()=>assert.fail('should use live node'));
      assert.ok(measurement.delay>0);
      assert.equal(runtime.snapshot().nodeDelays[n.id].delay,measurement.delay);
      assert.equal(paths.at(-1),n.id,'latency test did not use the selected proxy');
      assert.equal((await runtime.api('/proxies/PROXY')).now,runtime.mapping[n.id].tag);
      assert.deepEqual(runtime.children.map(c=>c.pid),pids);
      paths.length=0;
      assert.equal(await request('http://transport.ziyouxing.invalid/switch',runtime.ports.geo),'ziyouxing-local-ok');
      assert.equal(paths.at(-1),n.id);paths.length=0;
      assert.equal(await request('http://transport.ziyouxing.invalid/switch'),'ziyouxing-local-ok');
      assert.equal(paths.at(-1),n.id);
    }
    for(const mode of ['direct','global','smart']){
      const next={...state,settings:{...state.settings,mode}};
      await runtime.reloadMode(next);
      paths.length=0;
      await runtime.testLatency(next.selected);
      assert.equal(paths.at(-1),next.selected,'latency bypassed live node in '+mode);
      assert.equal(runtime.status,'connected');assert.deepEqual(runtime.children.map(c=>c.pid),pids);assert.deepEqual(runtime.ports,ports);
      const rules=await runtime.api('/rules');assert.equal(rules.rules.at(-1).proxy,mode==='direct'?'DIRECT':'PROXY');
      const c=count;assert.equal(await request(`http://127.0.0.1:${origin.address().port}/still-connected`),'ziyouxing-local-ok');assert.equal(count,c);
      assert.equal(await request('http://transport.ziyouxing.invalid/exit-info',runtime.ports.geo),'ziyouxing-local-ok');assert.ok(count>c,'exit-info listener must always use selected node');
      if(mode!=='direct'){assert.equal(await request('http://transport.ziyouxing.invalid/switched'),'ziyouxing-local-ok');assert.ok(count>c);}
    }
    const {NodeTester}=require('../src/node-tester.cjs');const tester=new NodeTester(path.join(root,'resources'),{delay:'http://transport.ziyouxing.invalid/delay',speed:'http://transport.ziyouxing.invalid/speed'});
    const unchanged=structuredClone(state);
    for(const n of nodes){const before=count;const delay=await tester.run(state,n.id,'delay');assert.ok(delay.delay>=0);const speed=await tester.run(state,n.id,'speed');assert.ok(speed.speed>0);assert.equal(speed.bytes,Buffer.byteLength('ziyouxing-local-ok'));assert.ok(count>before);assert.equal(tester.busy,false);assert.deepEqual(runtime.children.map(c=>c.pid),pids);assert.equal(runtime.status,'connected');assert.deepEqual(state,unchanged);}
  }finally{runtime.nodeLatency.clear();await runtime.killCores();for(const socket of sockets)socket.destroy();for(const server of servers)server.close();origin.closeAllConnections();origin.close();}
});
