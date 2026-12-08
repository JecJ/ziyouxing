const http=require('node:http'),https=require('node:https'),tls=require('node:tls');
// One pool per isolated node test: never share a tunnel with another node.
function createDelayClient(port,tlsOptions={}){
 const sockets=new Set(),pending=new Set();let closed=false;
 const plain=new http.Agent({keepAlive:true,maxSockets:1}),secure=new https.Agent({keepAlive:true,maxSockets:1});
 secure.createConnection=(options,callback)=>{
  const target=options.hostname||options.host;let settled=false,socket;
  const connect=http.request({host:'127.0.0.1',port,method:'CONNECT',path:target+':'+(options.port||443),agent:false});pending.add(connect);
  const finish=(error,s)=>{if(settled)return;settled=true;pending.delete(connect);clearTimeout(timer);if(error){socket?.destroy();connect.destroy();}callback(error,s);};
  const timer=setTimeout(()=>finish(Error('代理连接超时')),6000);
  connect.on('error',error=>finish(error));
  connect.on('connect',(res,s,head)=>{socket=s;sockets.add(s);s.on('close',()=>sockets.delete(s));if(res.statusCode!==200)return finish(Error('代理连接失败'));if(head.length)s.unshift(head);const encrypted=tls.connect({socket:s,servername:target,...tlsOptions});sockets.add(encrypted);encrypted.on('close',()=>sockets.delete(encrypted));encrypted.once('error',error=>finish(error));encrypted.once('secureConnect',()=>finish(null,encrypted));});
  connect.end();
 };
 function request(url){return new Promise((resolve,reject)=>{
  if(closed)return reject(Error('延迟测试已结束'));const target=new URL(url);if(!['http:','https:'].includes(target.protocol))return reject(Error('测试地址协议无效'));
  let done=false,received=0;const start=performance.now();
  const finish=(error)=>{if(done)return;done=true;clearTimeout(timer);pending.delete(req);if(error){req.destroy();reject(error);}else resolve({delay:Math.max(1,Math.round(performance.now()-start))});};
  const options={headers:{'Accept-Encoding':'identity','Cache-Control':'no-cache'}};
  const req=target.protocol==='https:'?https.get(target,{...options,agent:secure},response):http.get({host:'127.0.0.1',port,path:target.href,...options,headers:{...options.headers,Host:target.host},agent:plain},response);
  pending.add(req);const timer=setTimeout(()=>finish(Error('测试超时')),15000);req.on('error',finish);
  function response(res){if(res.statusCode<200||res.statusCode>=300){res.destroy();return finish(Error('测试服务响应 '+res.statusCode));}res.on('error',finish);res.on('aborted',()=>finish(Error('测试响应中断')));res.on('data',chunk=>{received+=chunk.length;if(received>65536){res.destroy();finish(Error('延迟测试响应过大'));}});res.on('end',()=>finish());}
 });}
 function close(){closed=true;for(const req of pending)req.destroy();for(const s of sockets)s.destroy();secure.destroy();plain.destroy();}
 return {request,close};
}
module.exports={createDelayClient};
