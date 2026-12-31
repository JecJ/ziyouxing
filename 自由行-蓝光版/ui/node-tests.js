(function(){
  'use strict';
  const supportsSpeed = false;
  const speeds = new Map();
  let host, running=false, cancel=false, progress='', lastVersion;
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  window.addEventListener('bridgeChanged',()=>speeds.clear());

  // All four surfaces use the same snapshot, including isolated tests. Never
  // fall back to a previous selection or the startup/health-check duration.
  function reading(id) {
    const s=host?.state(), r=s?.runtime, entry=r?.nodeDelays?.[id];
    const empty={text:'—',title:'暂无测速结果'};
    if(!entry || (entry.live && (r.status!=='connected'||s.selected!==id)))return empty;
    if(entry.pending)return {text:'测速中…',title:'测速中…',pending:true};
    const now=Date.now();
    if(!Number.isFinite(entry.time)||!Number.isFinite(entry.expiresAt)||entry.time>now||entry.expiresAt<=now)
      return {...empty,title:'测速已过期'};
    if(!Number.isFinite(entry.delay)||entry.delay<=0)return {text:'失败',title:'测试失败',failed:true};
    const time=new Date(entry.time).toTimeString().slice(0,8);
    return {text:entry.delay+' ms',title:'上次测速 '+time,time,value:entry.delay};
  }
  function status(id) {
    const r=reading(id);
    return '<strong title="'+r.title+'">'+r.text+'</strong>';
  }
  function metric(mac=false) {
    const s=host?.state(), id=s?.selected, r=reading(id);
    const disabled=!id||s.runtime.busy||running||r.pending;
    const value=r.value ? r.value+'<small>ms</small>' : r.text==='—'?'—':'<small class="nt-progress">'+r.text+'</small>';
    return '<div class="card node-delay '+(mac?'mac-delay':'glass-metric')+'">'+
      (mac?'':'<span class="metric-symbol lilac">⌁</span>')+
      '<div class="nt-reading" title="'+r.title+'"><span class="muted tiny">节点延迟'+(r.time?'<time> · '+r.time+'</time>':'')+'</span>'+
      '<div class="metric">'+value+'</div></div>'+
      '<button type="button" class="measure" aria-label="重新测延迟" title="重新测延迟" data-action="ntDelay" data-id="'+esc(id)+'"'+
      (disabled?' disabled':'')+(r.pending?' aria-busy="true"':'')+'>'+
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-.9 5M20 4v7h-7"/></svg></button></div>';
  }
  function result(id) {
    const r=reading(id), speed=speeds.get(id);
    const css=r.failed?'nt-failed':r.value?'nt-success':'';
    return '<div class="nt-results" data-nt-id="'+esc(id)+'" aria-live="polite"><span class="'+css+'" title="'+r.title+'">延迟 '+r.text+'</span>'+
      (speed?'<span>速度 '+esc(speed)+'</span>':'')+'</div>';
  }
  // A periodic result may arrive while the node page has a search, drag
  // operation or menu open. Update its readings without replacing the page.
  function sync() {
    const version=host?.state()?.runtime.delayVersion;
    if(version===lastVersion)return;
    lastVersion=version;
    document.querySelectorAll('#content .nt-results[data-nt-id]').forEach(el=>{
      const id=el.dataset.ntId, r=reading(id), value=el.firstElementChild;
      value.className=r.failed?'nt-failed':r.value?'nt-success':'';
      value.title=r.title;
      value.textContent='延迟 '+r.text;
    });
  }
  function testButton(scope,id,kind,label) {
    return '<button type="button" class="small" data-action="nt'+scope+kind+'" data-id="'+esc(id)+'"'+(running?' disabled':'')+'>'+label+'</button>';
  }
  function buttons(id,scope='',prefix='') {
    return testButton(scope,id,'Delay',prefix+'测延迟')+(supportsSpeed?testButton(scope,id,'Speed',prefix+'测速'):'');
  }
  function tools() {
    return '<div class="nt-tools">'+buttons('','All','全部')+(running?'<button type="button" data-action="ntCancel">停止后续测试</button>':'')+
      '<span class="muted tiny">'+esc(progress||'无需连接即可测延迟。')+'</span></div>';
  }
  function renderStable(){
    const tables=Array.from(document.querySelectorAll('.scroll-table'),el=>el.scrollLeft);
    const parents=[];
    for(let el=document.querySelector('#content');el;el=el.parentElement)parents.push([el,el.scrollTop,el.scrollLeft]);
    const search=document.querySelector('#search')?.value;
    host.render();
    if(search){const input=document.querySelector('#search');if(input){input.value=search;input.dispatchEvent(new Event('input',{bubbles:true}));}}
    document.querySelectorAll('.scroll-table').forEach((el,i)=>el.scrollLeft=tables[i]||0);
    for(const [el,top,left] of parents){el.scrollTop=top;el.scrollLeft=left;}
  }
  async function run(ids,kind) {
    if(running||(!supportsSpeed&&kind==='speed'))return;
    running=true;cancel=false;let failures=0;
    try {
      for(let i=0;i<ids.length&&!cancel;i++){
        const id=ids[i], n=host.state().nodes.find(n=>n.id===id);
        if(!n)continue;
        if(kind==='speed')speeds.set(id,'测试中…');
        progress=(kind==='delay'?'测延迟':'测速')+' '+(i+1)+' / '+ids.length+' · '+n.name;
        renderStable();
        try {
          const data=await host.call('testNode',{id,kind});
          if(!Number.isFinite(data[kind])||data[kind]<0||(kind==='delay'&&data[kind]===0))throw Error('测试未返回有效结果');
          if(kind==='speed')speeds.set(id,(data.speed/1000000).toFixed(2)+' MB/s');
        } catch {
          if(kind==='speed')speeds.set(id,'失败');
          failures++;
        }
      }
      progress=cancel?'已停止后续测试':'测试完成'+(failures?'，'+failures+' 个失败':'');
    } finally {
      running=false;renderStable();host.notice?.(progress,3000);
    }
  }
  function init(h) {
    host=h;
    document.addEventListener('click',e=>{
      const el=e.target.closest('[data-action^="nt"]');if(!el)return;
      const a=el.dataset.action, id=el.dataset.id;
      if(!/^nt(?:(?:Group|All)?(?:Delay|Speed)|GroupMenu|Cancel)$/.test(a))return;
      e.preventDefault();e.stopImmediatePropagation();
      if(a==='ntGroupMenu') {
        const g=host.state().groups.find(g=>g.id===id);
        host.modal(g?g.name:'分组测试','<div class="node-context-options">'+buttons(id,'Group','本组')+'</div><p class="note">无需连接即可测延迟。</p>');
        return;
      }
      if(a==='ntCancel'){cancel=true;progress='当前节点完成后停止';renderStable();return;}
      const nodes=host.state().nodes;
      const ids=a.startsWith('ntAll')?nodes.map(n=>n.id):a.startsWith('ntGroup')?
        nodes.filter(n=>ZyxGroups.nodeGroup(n)===id).map(n=>n.id):[id];
      if(a.startsWith('ntGroup')&&el.closest('dialog'))host.close?.();
      void run(ids,a.endsWith('Delay')?'delay':'speed');
    },true);
  }
  window.ZyxNodeTests={result,tools,buttons,init,sync,metric,status,supportsSpeed,isRunning:()=>running};
})();
