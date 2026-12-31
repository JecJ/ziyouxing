const {createDelayClient}=require('./delay-client.cjs');
const targets=['https://www.google.com/generate_204','https://www.gstatic.com/generate_204','https://cp.cloudflare.com/generate_204'];
// v2rayN ConnectionHandler.GetRealPingTime: two proxied GETs, 100 ms apart,
// report the smaller valid duration. Isolated core startup is outside the timer.
async function realDelay(port,urls=targets,request,signal){
 const client=request?null:createDelayClient(port);request ||= url=>client.request(url);
 const abort=()=>client?.close();
 signal?.addEventListener('abort',abort,{once:true});
 try{
 for(const url of urls){let best=Infinity;for(let i=0;i<2;i++){signal?.throwIfAborted();try{const r=await request(url);if(Number.isFinite(r.delay)&&r.delay>0)best=Math.min(best,r.delay);}catch{}if(i===0)await new Promise(r=>setTimeout(r,100));}if(best!==Infinity)return {delay:Math.max(1,Math.round(best)),target:new URL(url).hostname,method:'real-http-get',samples:2};}
 throw Error('真连接延迟测试失败：测试地址均未响应，节点可能仍可访问其他网站');
 }finally{signal?.removeEventListener('abort',abort);client?.close();}
}
function liveDelay(port,signal){
 return realDelay(port,targets,undefined,AbortSignal.any([signal,AbortSignal.timeout(20000)]));
}
module.exports={realDelay,liveDelay};
