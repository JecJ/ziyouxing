const {test}=require('node:test'),assert=require('node:assert/strict'),net=require('node:net'),http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),{spawn,execFileSync}=require('node:child_process');
const {Runtime,freePort}=require('../src/runtime.cjs'),{NodeTester}=require('../src/node-tester.cjs');
const root=path.resolve(__dirname,'..'),mobile=path.resolve(root,'../自由行安卓版'),delay=ms=>new Promise(r=>setTimeout(r,ms));
function socksServer(route,auth,connections){return net.createServer(socket=>{connections.add(socket);socket.on('close',()=>connections.delete(socket));socket.on('error',()=>{});let data=Buffer.alloc(0),stage=0;
 const read=chunk=>{data=Buffer.concat([data,chunk]);for(;;){if(stage===0){if(data.length<2||data.length<2+data[1])return;data=data.subarray(2+data[1]);socket.write(Buffer.from([5,auth?2:0]));stage=auth?1:2;}
  if(stage===1){if(data.length<2||data.length<3+data[1])return;const end=2+data[1],length=3+data[1]+data[end];if(data.length<length)return;const valid=data.subarray(2,end).toString()==='u'&&data.subarray(end+1,length).toString()==='p';data=data.subarray(length);socket.write(Buffer.from([1,valid?0:1]));if(!valid){socket.end();return;}stage=2;}
  if(stage===2){if(data.length<5)return;const type=data[3],length=type===1?10:type===3?7+data[4]:22;if(data.length<length)return;const host=type===3?data.subarray(5,5+data[4]).toString():type===1?[...data.subarray(4,8)].join('.'):'::1',port=data.readUInt16BE(length-2),target=route(host,port);if(!target){socket.end(Buffer.from([5,1,0,1,0,0,0,0,0,0]));return;}socket.removeListener('data',read);const rest=data.subarray(length),remote=net.connect(target.port,target.host||'127.0.0.1',()=>{socket.write(Buffer.from([5,0,0,1,127,0,0,1,0,0]));if(rest.length)remote.write(rest);socket.pipe(remote);remote.pipe(socket);});remote.on('error',()=>socket.destroy());socket.on('close',()=>remote.destroy());return;}
 }};socket.on('data',read);
});}
function request(port,url='http://destination.ziyouxing.invalid/check'){return new Promise((resolve,reject)=>{const r=http.get({host:'127.0.0.1',port,path:url,headers:{Host:new URL(url).host}},res=>{let data='';res.on('data',c=>data+=c);res.on('end',()=>res.statusCode===200?resolve(data):reject(Error('HTTP '+res.statusCode)));});r.on('error',reject);r.setTimeout(5000,()=>r.destroy(Error('timeout')));});}
test('real two-hop landing chains use both hops, authentication, selected engine and no bypass',{timeout:90000},async()=>{
 const connections=new Set();let upstreamCount=0,landingCount=0,originCount=0,landingPort=0;
 const origin=http.createServer((req,res)=>{originCount++;res.end('two-hop-ok');});await new Promise(r=>origin.listen(0,'127.0.0.1',r));
 const upstream=socksServer((host,port)=>{if(port!==landingPort)return null;upstreamCount++;return {port:landingPort};},false,connections);await new Promise(r=>upstream.listen(0,'127.0.0.1',r));
 const socks=socksServer(()=>{landingCount++;return {port:origin.address().port};},true,connections);await new Promise(r=>socks.listen(0,'127.0.0.1',r));
 const tunnel=http.createServer();tunnel.on('connect',(req,socket,head)=>{connections.add(socket);socket.on('close',()=>connections.delete(socket));socket.on('error',()=>{});if(req.headers['proxy-authorization']!=='Basic '+Buffer.from('u:p').toString('base64')){socket.end('HTTP/1.1 407 Proxy Authentication Required\r\n\r\n');return;}landingCount++;const remote=net.connect(origin.address().port,'127.0.0.1',()=>{socket.write('HTTP/1.1 200 Connection Established\r\n\r\n');if(head.length)remote.write(head);socket.pipe(remote);remote.pipe(socket);});remote.on('error',()=>socket.destroy());socket.on('close',()=>remote.destroy());});await new Promise(r=>tunnel.listen(0,'127.0.0.1',r));
 const dir=path.join(root,'test-output/landing-transport');await fs.mkdir(dir,{recursive:true});let runtime,children=[];
 try{
  const microsoft='C:/Program Files/Microsoft',jdk=(await fs.readdir(microsoft).catch(()=>[])).find(n=>n.startsWith('jdk-17')),java=jdk?path.join(microsoft,jdk,'bin/java.exe'):null,androidReady=!!java&&await fs.access(path.join(mobile,'out/test-classes/app/ziyouxing/android/LandingProxyTest.class')).then(()=>true,()=>false);
  for(const type of ['socks5','http'])for(const engine of ['mihomo','xray']){
   landingPort=(type==='socks5'?socks:tunnel).address().port;
   const up={id:'upstream',name:'upstream',preference:engine,mihomo:{name:'upstream',type:'socks5',server:'127.0.0.1',port:upstream.address().port,udp:true}},n={id:'test',name:'exit',preference:'auto',bridgeNodeId:up.id,mihomo:{name:'exit',type,server:'127.0.0.1',port:landingPort,username:'u',password:'p',udp:type==='socks5'}};
   const state={nodes:[n,up],selected:n.id,apps:[],rules:[],settings:{mode:'global',tun:false,systemProxy:false}};
   runtime=new Runtime(path.join(root,'resources'),dir,()=>{});runtime.busy=true;runtime.token='landing-local-test';runtime.ports={mixed:await freePort(),api:await freePort(),dns:await freePort(),bridge:await freePort(),geo:await freePort()};
   await runtime.launch(state);let u=upstreamCount,l=landingCount;assert.equal(await request(runtime.ports.mixed),'two-hop-ok');assert.ok(upstreamCount>u&&landingCount>l,type+'/'+engine+' did not traverse both hops');
   u=upstreamCount;assert.equal(await request(runtime.ports.geo),'two-hop-ok');assert.ok(upstreamCount>u,'exit lookup bypassed chain');
   if(engine==='mihomo'){const tester=new NodeTester(path.join(root,'resources'),{delay:'http://destination.ziyouxing.invalid/delay'});u=upstreamCount;assert.ok((await tester.run(state,n.id,'delay')).delay>=0);assert.ok(upstreamCount>u,'measurement bypassed landing');}
   await runtime.killCores();runtime=null;
   // Also exercise Android's native Xray -> optional Mihomo bridge graph on the
   // bundled Windows cores, using the actual Java configuration generator.
   if(androidReady){const cp=path.join(mobile,'out/test-classes')+';'+path.join(mobile,'downloads/json-test.jar')+';'+path.join(mobile,'downloads/snakeyaml.jar');
   execFileSync(java,['-cp',cp,'app.ziyouxing.android.LandingProxyTest',dir,String(upstream.address().port),type,String(landingPort),engine],{windowsHide:true});
   const x=JSON.parse(await fs.readFile(path.join(dir,'android-xray.json'),'utf8')),port=await freePort();x.inbounds=[{tag:'local',listen:'127.0.0.1',port,protocol:'http'}];await fs.writeFile(path.join(dir,'android-xray.json'),JSON.stringify(x));
   if(engine==='mihomo'){const c=spawn(path.join(root,'resources/mihomo.exe'),['-d',dir,'-f',path.join(dir,'android-mihomo.json')],{windowsHide:true,stdio:'ignore'});children.push(c);await delay(200);}
   const c=spawn(path.join(root,'resources/xray.exe'),['run','-c',path.join(dir,'android-xray.json')],{windowsHide:true,stdio:'ignore'});children.push(c);await delay(400);u=upstreamCount;l=landingCount;assert.equal(await request(port),'two-hop-ok');assert.ok(upstreamCount>u&&landingCount>l,'Android chain bypassed a hop');
   for(const c of children){c.kill();await new Promise(r=>c.exitCode!==null?r():c.once('exit',r));}children=[];}
   const bad=structuredClone(state);bad.nodes[0].mihomo.password='wrong';runtime=new Runtime(path.join(root,'resources'),dir,()=>{});runtime.busy=true;runtime.token='failure-local-test';runtime.ports={mixed:await freePort(),api:await freePort(),dns:await freePort(),bridge:await freePort()};await runtime.launch(bad);const before=originCount;await assert.rejects(request(runtime.ports.mixed));assert.equal(originCount,before,'failed exit must not fall back to upstream-only');await runtime.killCores();runtime=null;
  }
 }finally{if(runtime)await runtime.killCores();for(const c of children)c.kill();for(const s of connections)s.destroy();for(const s of [upstream,socks,tunnel])s.close();origin.closeAllConnections();origin.close();}
});
