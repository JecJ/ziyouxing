const http = require('node:http');
const https = require('node:https');
const net = require('node:net');
const tls = require('node:tls');
const { once } = require('node:events');
const { setTimeout: pause } = require('node:timers/promises');

// Resolve the test host at the isolated node, never on the system connection.
async function tunnel(port, target, signal) {
  const socket = net.connect({host:'127.0.0.1', port, signal});
  async function read(size) {
    for (;;) {
      const bytes = socket.read(size);
      if (bytes) return bytes;
      if (socket.destroyed || socket.readableEnded) throw Error('本地代理已断开');
      await once(socket, 'readable', {signal});
    }
  }
  try {
    await once(socket, 'connect', {signal});
    socket.write(Buffer.from([5,1,0]));
    if ((await read(2)).readUInt16BE() !== 0x0500) throw Error('本地代理握手失败');
    const host = Buffer.from(target.hostname);
    const dest = Number(target.port || (target.protocol === 'https:' ? 443 : 80));
    socket.write(Buffer.from([5,1,0,3,host.length,...host,dest >> 8,dest & 255]));
    const [version,status,,type] = await read(4);
    if (version !== 5 || status !== 0) throw Error('代理连接失败');
    const size = type === 1 ? 4 : type === 4 ? 16 : type === 3 ? (await read(1))[0] : 0;
    if (!size) throw Error('代理响应无效');
    await read(size+2);
    if (target.protocol === 'http:') return socket;
    const secure = tls.connect({socket,servername:target.hostname,signal});
    await once(secure,'secureConnect',{signal});
    return secure;
  } catch (err) {
    socket.destroy();
    throw err;
  }
}

async function realDelay(port, url='https://www.google.com/generate_204', parentSignal) {
  const target = new URL(url);
  const client = target.protocol === 'https:' ? https : http;
  const agent = new client.Agent({keepAlive:true,maxSockets:1});
  const controller = new AbortController();
  const signal = parentSignal ? AbortSignal.any([parentSignal,controller.signal]) : controller.signal;
  agent.createConnection = (_,done) => {
    tunnel(port,target,signal).then(s=>done(null,s),err=>done(err));
  };
  const samples = [];
  try {
    if (!parentSignal) await pause(1000);
    const timer = setTimeout(()=>controller.abort(),5000);
    try {
      for (let i=0;i<2;i++) {
        const start = performance.now();
        await new Promise((resolve,reject)=>{
          client.get(target,{agent,signal},res=>{
            if (res.statusCode < 200 || res.statusCode >= 300) {
              res.destroy();
              return reject(Error('测试服务响应 '+res.statusCode));
            }
            res.on('error',reject);
            res.on('end',resolve);
            res.resume();
          }).on('error',reject);
        });
        samples.push(Math.floor(performance.now()-start));
        await pause(100,undefined,{signal});
      }
    } finally { clearTimeout(timer); }
    const delay = Math.min(...samples.filter(ms=>ms>0));
    if (!Number.isFinite(delay)) throw Error('无有效延迟');
    return {delay,samples,target:target.hostname};
  } catch (err) {
    if (signal.aborted) throw Error('真连接延迟测试超时（5 秒）');
    throw err;
  } finally { agent.destroy(); }
}
async function liveDelay(port,signal) {
  for (const host of ['www.google.com','www.gstatic.com','cp.cloudflare.com']) {
    signal.throwIfAborted();
    try { return await realDelay(port,'https://'+host+'/generate_204',signal); }
    catch { signal.throwIfAborted(); }
  }
  throw Error('测试地址均未响应');
}
module.exports={realDelay,liveDelay};
