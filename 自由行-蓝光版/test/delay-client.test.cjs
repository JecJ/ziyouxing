const {test}=require('node:test'),assert=require('node:assert/strict'),https=require('node:https'),http=require('node:http'),net=require('node:net'),fs=require('node:fs'),path=require('node:path');
const {createDelayClient}=require('../src/delay-client.cjs');
test('two real delay samples reuse one verified TLS tunnel; different node tests use separate pools',{timeout:15000},async()=>{
 const key=fs.readFileSync(path.join(__dirname,'fixtures/tls/test-only-key.pem')),cert=fs.readFileSync(path.join(__dirname,'fixtures/tls/test-only-cert.pem'));let connections=0,requests=0;const sockets=new Set();
 const origin=https.createServer({key,cert},(req,res)=>{requests++;res.writeHead(204);res.end();});await new Promise(r=>origin.listen(0,'127.0.0.1',r));
 const proxy=http.createServer();proxy.on('connect',(req,s)=>{assert.equal(req.url,'localhost:443');connections++;sockets.add(s);s.on('close',()=>sockets.delete(s));s.on('error',()=>{});const remote=net.connect(origin.address().port,'127.0.0.1',()=>{s.write('HTTP/1.1 200 Connection Established\r\n\r\n');s.pipe(remote);remote.pipe(s);});remote.on('error',()=>s.destroy());s.on('close',()=>remote.destroy());});await new Promise(r=>proxy.listen(0,'127.0.0.1',r));
 const port=proxy.address().port,bad=createDelayClient(port),a=createDelayClient(port,{ca:cert}),b=createDelayClient(port,{ca:cert});
 try{
  await assert.rejects(bad.request('https://localhost/204'));assert.equal(requests,0,'Untrusted certificate accepted');
  await a.request('https://localhost/204');await new Promise(r=>setTimeout(r,100));await a.request('https://localhost/204');assert.equal(connections,2,'Second sample opened a new CONNECT/TLS tunnel');assert.equal(requests,2);
  await b.request('https://localhost/204');assert.equal(connections,3,'Another node reused the old node tunnel');a.close();await assert.rejects(a.request('https://localhost/204'),/结束/);
 }finally{bad.close();a.close();b.close();for(const s of sockets)s.destroy();origin.closeAllConnections();origin.close();proxy.close();}
});
test('proxy failure is surfaced with no direct fallback',{timeout:10000},async()=>{
 let count=0;const proxy=http.createServer();proxy.on('connect',(req,s)=>{count++;s.end('HTTP/1.1 403 Forbidden\r\n\r\n');});await new Promise(r=>proxy.listen(0,'127.0.0.1',r));const client=createDelayClient(proxy.address().port);
 try{await assert.rejects(client.request('https://example.test/204'),/代理连接失败/);assert.equal(count,1);}finally{client.close();proxy.close();}
});
