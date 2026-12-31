(function(){
 'use strict';
 const TTL=120000, REFRESH=60000;
 const results=new Map();
 let host,running=false,cancel=false,progress='',epoch='',serial=0,timer,expiry,disconnectedAt=0;
 const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const valid=(ms)=>Number.isFinite(ms)&&ms>0;
 function currentKey(s){
   const r=s.runtime;
   return [s.selected,r.status,r.delaySession,r.delayNodeId].join('/');
 }
 function routeKey(n){return [n.id,n.type,n.preference,n.bridgeNodeId].join('/');}
 function fresh(at){const age=Date.now()-at;return age>=0&&age<TTL;}
 function latest(id){
   const s=host.state(),n=s.nodes.find(n=>n.id===id),r=s.runtime;
   if(!n)return {};
   const current=s.selected===id,live=current&&r.status==='connected';
   if(current&&['starting','switching','stopping'].includes(r.status))return {delayPending:r.status!=='stopping'};
   const cached=results.get(id);
   const local=cached&&cached.route===routeKey(n)&&(!current||cached.epoch===currentKey(s))?cached:null;
   if(local&&local.delayPending)return local;
   if(live&&r.delayNodeId!==id)return {};
   // A new tunnel never inherits timings from a previous connection or an offline test.
   const at=live?r.delayAt:n.lastDelayAt;
   if(!live&&current&&disconnectedAt&&(!at||at<=disconnectedAt)&&!local)return {};
   if(local&&fresh(local.at)&&!(at>local.at))return local;
   if(!fresh(at)&&!(!live&&at===undefined))return {};
   const error=live?r.delayFailed:n.lastDelayError;
   const ms=live?r.delay:n.lastDelay;
   return error?{delayError:'延迟失败',at}:valid(ms)?{delay:ms,at}:{};
 }
 function stamp(at){
   if(!at)return '';
   const d=new Date(at);
   return [d.getHours(),d.getMinutes(),d.getSeconds()].map(n=>String(n).padStart(2,'0')).join(':');
 }
 function result(id){
   const r=latest(id);
   return '<div class="nt-results" aria-live="polite"><span class="'+(r.delayPending?'':r.delayError?'nt-failed':r.delay!=null?'nt-success':'')+'" title="'+esc(r.delayError||r.delayTarget||'代理请求延迟')+'">延迟 '+(r.delayPending?'测试中…':r.delayError?'失败':r.delay==null?'—':r.delay+' ms')+(r.at?' · '+stamp(r.at):'')+'</span></div>';
 }
 function tools(){
   return '<button type="button" class="nd-test-all" data-action="'+(running?'ntCancel':'ntAllDelay')+'">'+(running?'停止测速':'全部测速')+'</button>';
 }
 function sync(){
   const s=host.state();
   if(!s)return;
   const next=currentKey(s);
   if(next!==epoch){
     if(epoch&&s.runtime.status==='stopped')disconnectedAt=Date.now();
     epoch=next;serial++;
     results.clear();
     progress='';
     if(running)cancel=true;
   }
   clearTimeout(timer);
   clearTimeout(expiry);
   if(document.hidden)return;
   // Expire inactive rows even while the VPN isn't sending traffic updates.
   let nextExpiry=Infinity;
   for(const n of s.nodes){
     const cached=results.get(n.id);
     for(const at of [n.lastDelayAt,cached&&cached.at]){
       if(fresh(at))nextExpiry=Math.min(nextExpiry,at+TTL);
     }
   }
   if(Number.isFinite(nextExpiry))expiry=setTimeout(()=>{host.render();sync();},Math.max(1,nextExpiry-Date.now()+1));
   const id=s.selected,r=s.runtime;
   if(!id||r.status!=='connected'||r.delayNodeId!==id||running)return;
   const latestAt=latest(id).at||0;
   const wait=Math.max(0,Math.min(REFRESH,latestAt+REFRESH-Date.now()));
   timer=setTimeout(()=>{
     if(!document.hidden&&epoch===next&&!running)void run([id],true);
   },wait);
 }
 async function run(ids,automatic){
   if(running||!ids.length)return;
   clearTimeout(timer);
   const sequence=serial;
   running=true;cancel=false;
   let failures=0;
   try{
     for(let i=0;i<ids.length&&!cancel;i++){
       const s=host.state(),id=ids[i],n=s.nodes.find(n=>n.id===id);
       if(!n)continue;
       const r={epoch:currentKey(s),route:routeKey(n),delayPending:true};
       results.set(id,r);
       progress=automatic?'':'测延迟 '+(i+1)+' / '+ids.length+' · '+n.name;
       host.render();
       try{
         const data=await host.call('testNode',{id,kind:'delay',session:s.runtime.delaySession});
         if(!valid(data.delay))throw Error('测试未返回有效结果');
         r.delay=Math.round(data.delay);r.delayTarget=data.target;
         r.at=data.measuredAt||Date.now();
       }catch(e){r.delayError=e.message||'延迟失败';r.at=Date.now();failures++;}
       finally{
         r.delayPending=false;
         if(sequence!==serial||currentKey(host.state())!==r.epoch){results.delete(id);cancel=true;}
         host.render();
       }
     }
     progress=automatic?'':cancel?'已停止后续测试':'测试完成'+(failures?'，'+failures+' 个失败（可查看结果提示）':'');
   }finally{
     running=false;host.render();sync();
     if(progress&&host.notice&&sequence===serial)host.notice(progress,3000);
   }
 }
 function invalidate(){
   results.clear();serial++;
   if(running)cancel=true;
 }
 window.addEventListener('bridgeChanged',invalidate);
 document.addEventListener('visibilitychange',()=>{if(host)sync();});
 window.ZyxNodeTests={status:()=>({running,progress,cancel}),latest,result,stamp,tools,sync,invalidate,
   init(h){
     host=h;
     document.addEventListener('click',e=>{
       const el=e.target.closest('[data-action^="nt"]');
       if(!el)return;
       e.preventDefault();e.stopImmediatePropagation();
       const a=el.dataset.action;
       if(a==='ntGroupDelay'&&host.close)host.close();
       if(a==='ntCancel'){cancel=true;progress='当前节点完成后停止';host.render();return;}
       if(!a.endsWith('Delay'))return;
       const ids=a==='ntAllDelay'?host.state().nodes.map(n=>n.id):
         a==='ntGroupDelay'?host.state().nodes.filter(n=>ZyxGroups.nodeGroup(n)===el.dataset.id).map(n=>n.id):[el.dataset.id];
       void run(ids,false);
     },true);
   }
 };
})();
