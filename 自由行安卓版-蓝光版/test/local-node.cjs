const net=require('node:net'),tls=require('node:tls');
const proxy=process.env.HTTPS_PROXY||process.env.HTTP_PROXY;let count=0;
function tunnel(host,port,ready){
  if(!proxy){const s=net.connect(port,host,()=>ready(s));s.on('error',()=>s.destroy());return;}
  const u=new URL(proxy),s=(u.protocol==='https:'?tls:net).connect(Number(u.port)||(u.protocol==='https:'?443:80),u.hostname,()=>{const auth=u.username?'Proxy-Authorization: Basic '+Buffer.from(decodeURIComponent(u.username)+':'+decodeURIComponent(u.password)).toString('base64')+'\r\n':'';s.write(`CONNECT ${host}:${port} HTTP/1.1\r\nHost: ${host}:${port}\r\n${auth}\r\n`);});
  let response=Buffer.alloc(0);const header=b=>{response=Buffer.concat([response,b]);const end=response.indexOf('\r\n\r\n');if(end<0)return;s.removeListener('data',header);if(!/^HTTP\/1\.[01] 200/.test(response.toString())){s.destroy();return;}const rest=response.subarray(end+4);if(rest.length)s.unshift(rest);ready(s);};s.on('data',header);s.on('error',()=>s.destroy());
}
const server=net.createServer(client=>{let buffer=Buffer.alloc(0),stage=0,user='anonymous';client.on('error',()=>{});
 const receive=data=>{buffer=Buffer.concat([buffer,data]);
  if(stage===0){if(buffer.length<2||buffer.length<2+buffer[1])return;const auth=buffer.subarray(2,2+buffer[1]).includes(2);buffer=buffer.subarray(2+buffer[1]);client.write(Buffer.from([5,auth?2:0]));stage=auth?1:2;}
  if(stage===1){if(buffer.length<2)return;const len=buffer[1];if(buffer.length<3+len)return;const size=3+len+buffer[2+len];if(buffer.length<size)return;user=buffer.subarray(2,2+len).toString();buffer=buffer.subarray(size);client.write(Buffer.from([1,0]));stage=2;}
  if(stage===2){if(buffer.length<5)return;const type=buffer[3],length=type===1?10:type===3?7+buffer[4]:22;if(buffer.length<length)return;
   const host=type===1?[...buffer.subarray(4,8)].join('.'):type===3?buffer.subarray(5,5+buffer[4]).toString():'::1',port=buffer.readUInt16BE(length-2),rest=buffer.subarray(length);stage=3;client.removeListener('data',receive);count++;
   const success=()=>client.write(Buffer.from([5,0,0,1,127,0,0,1,0,0]));
   if(port===18881){success();let req=rest.toString();const respond=b=>{req+=b.toString();if(!req.includes('\r\n\r\n'))return;client.removeListener('data',respond);const body='ziyouxing-tun-'+user;client.end(`HTTP/1.1 200 OK\r\nContent-Length: ${Buffer.byteLength(body)}\r\nConnection: close\r\n\r\n${body}`);console.log('LOCAL VPN PROBE PASS via '+user);};client.on('data',respond);if(req.includes('\r\n\r\n'))respond(Buffer.alloc(0));}
   else tunnel(host,port,remote=>{success();if(rest.length)remote.write(rest);client.pipe(remote);remote.pipe(client);client.on('close',()=>remote.destroy());remote.on('error',()=>client.destroy());});
  }
 };client.on('data',receive);
});server.listen(18880,'127.0.0.1',()=>console.log('Isolated Android test node listening on 18880'));process.on('SIGTERM',()=>server.close());
