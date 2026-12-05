const http=require('node:http'),https=require('node:https'),tls=require('node:tls');
function download(port,url,kind,tlsOptions={}){return new Promise((resolve,reject)=>{
 let done=false,request,agent,timer,socket,tunnel;const start=performance.now();
 const finish=(err,result)=>{if(done)return;done=true;clearTimeout(timer);request?.destroy();socket?.destroy();tunnel?.destroy();agent?.destroy();err?reject(err):resolve(result);};
 timer=setTimeout(()=>finish(Error('测试超时')),15000);const target=new URL(url);
 const response=res=>{
  res.on('error',e=>finish(e));
  if(res.statusCode<200||res.statusCode>=300)return finish(Error('测试服务响应 '+res.statusCode));
  if(kind==='delay'){let received=0;res.on('data',chunk=>{received+=chunk.length;if(received>65536)finish(Error('延迟测试响应过大'));});res.on('end',()=>finish(null,{delay:Math.max(1,Math.round(performance.now()-start))}));return;}
  let bytes=0;const transfer=performance.now();const result=()=>({speed:Math.round(bytes/Math.max(.05,(performance.now()-transfer)/1000)),bytes});
  res.on('data',chunk=>{bytes+=chunk.length;if(bytes>=10000000||performance.now()-transfer>=6000)finish(null,result());});res.on('end',()=>bytes?finish(null,result()):finish(Error('测速未收到数据')));
 };
 if(target.protocol==='http:'){request=http.get({host:'127.0.0.1',port,path:url,agent:false,headers:{Host:target.host,'Accept-Encoding':'identity','Cache-Control':'no-cache'}},response);request.on('error',e=>finish(e));return;}
 tunnel=http.request({host:'127.0.0.1',port,method:'CONNECT',path:target.hostname+':'+(target.port||443),agent:false});
 tunnel.on('error',e=>finish(e));tunnel.on('connect',(res,s)=>{socket=s;if(res.statusCode!==200)return finish(Error('代理连接失败'));agent=new https.Agent({keepAlive:false});agent.createConnection=()=>tls.connect({socket:s,servername:target.hostname,...tlsOptions});request=https.get(target,{agent,headers:{'Accept-Encoding':'identity','Cache-Control':'no-cache'}},response);request.on('error',e=>finish(e));});tunnel.end();
});}
module.exports={download};
