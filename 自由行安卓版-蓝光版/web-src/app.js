'use strict';
const $=s=>document.querySelector(s),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let state=null,page='home',sequence=0,pending=new Map(),modalData=null,toastTimer,renderKey='';
const labels={home:'首页',nodes:'节点',apps:'分流',subscriptions:'订阅',settings:'设置'};
const themeLabels={light:'浅色',dark:'深色',system:'跟随系统'},modeLabels={smart:'智能分流',global:'全局代理',direct:'全部直连'},appModes={default:'跟随默认',direct:'直连',proxy:'走代理',smart:'智能分流'};
const icons={home:'<path d="m3 10 9-7 9 7v11h-6v-7H9v7H3V10Z"/>',nodes:'<rect x="3" y="3" width="18" height="7" rx="2"/><rect x="3" y="14" width="18" height="7" rx="2"/><path d="M7 6h.1M7 17h.1M12 7h5M12 18h5"/>',apps:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><path d="M14 18h7m-3.5-4v7"/>',subscriptions:'<path d="m12 3 10 5-10 5L2 8l10-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',settings:'<path d="m9 3-1 3-3 1-2 4 2 2v4l4 2 3-1 3 1 4-2v-4l2-2-2-4-3-1-1-3H9Z"/><circle cx="12" cy="11" r="3"/>'};
function call(action,payload={}){return new Promise((resolve,reject)=>{const id=++sequence;pending.set(id,{resolve,reject});Native.post(JSON.stringify({id,action,payload}));setTimeout(()=>{if(pending.has(id)){pending.delete(id);reject(Error('操作等待超时，请稍后查看状态'));}},90000);});}
window.receiveReply=r=>{const p=pending.get(r.id);if(!p)return;pending.delete(r.id);if(r.ok)p.resolve(r.value);else p.reject(Error(r.error));};
window.receiveState=s=>{state=s;if(!uiSuspended)render();};
window.notice=(message,duration=10000)=>{const el=$('#toast');el.textContent=message;clearTimeout(toastTimer);if(el.showPopover){if(el.matches(':popover-open'))el.hidePopover();el.showPopover();}else{($('#modal').open?$('#modal'):document.body).appendChild(el);el.style.display='block';}toastTimer=setTimeout(()=>{if(el.hidePopover&&el.matches(':popover-open'))el.hidePopover();else el.style.display='none';},duration);};
window.goBack=()=>{if(window.ZyxGroupWorkflows&&ZyxGroupWorkflows.closeIfOpen())return;if(document.querySelector('.qr-dialog[open]'))ZyxQr.stop();else if($('#modal').open)close();else if(page==='rules')switchMainPage('apps');else if(page==='logs')switchMainPage('settings');else if(page!=='home')switchMainPage('home');else call('background').catch(e=>notice(e.message));};
const connected=()=>state.runtime.status==='connected';
const busy=()=>['starting','switching','stopping'].includes(state.runtime.status);
let powerClock={phase:'off',since:performance.now()};
const powerPhase=()=>state.runtime.status==='stopping'?'stopping':connected()?'on':busy()?'pending':'off';
const nodeName=id=>state.nodes.find(n=>n.id===id)?.name||'未选择节点';
const button=(action,label,cls='',id='')=>`<button type="button" class="${cls}" data-action="${action}" data-id="${esc(id)}">${label}</button>`;
const options=(map,selected)=>Object.entries(map).map(([k,v])=>`<option value="${esc(k)}"${k===selected?' selected':''}>${esc(v)}</option>`).join('');
const nodeOptions=id=>`<option value="">默认节点</option>`+state.nodes.map(n=>`<option value="${n.id}"${id===n.id?' selected':''}>${esc(n.name)}</option>`).join('');
const bytes=n=>n<1024?Math.round(n)+' B':n<1048576?(n/1024).toFixed(1)+' KB':n<1073741824?(n/1048576).toFixed(1)+' MB':(n/1073741824).toFixed(2)+' GB';
function empty(symbol,title,text){
 return `<div class="card empty">${symbol?`<div class="empty-icon">${symbol}</div>`:''}<h2>${title}</h2><p>${text}</p></div>`;
}

function modes(){return `<div class="segments">${Object.entries(modeLabels).map(([k,v])=>button('mode',v,state.settings.mode===k?'active':'',k)).join('')}</div>`;}
function syncNavIndicator(){const nav=$('#nav'),selected=nav.querySelector('button.active .nav-icon');let indicator=nav.querySelector('.nav-selection-indicator');if(!indicator){indicator=document.createElement('span');indicator.className='nav-selection-indicator';indicator.setAttribute('aria-hidden','true');nav.prepend(indicator);}if(!selected){indicator.style.opacity='0';return;}const r=selected.getBoundingClientRect(),n=nav.getBoundingClientRect();indicator.style.opacity='1';indicator.style.width=r.width+'px';indicator.style.height=r.height+'px';indicator.style.top=(r.top-n.top)+'px';indicator.style.transform='translateX('+(r.left-n.left)+'px)';}
// One shared navigation entry, with independent fold state for each list.
const routeFolds = new Set();
const routeCounts = {};
let routeObserver, routeFrame, routeView, routeSchedule;
window.addEventListener('resize',()=>{if(routeSchedule)routeSchedule()});
function mountRouteTabs(view, data) {
  if (routeObserver) routeObserver.disconnect();
  cancelAnimationFrame(routeFrame);
  routeSchedule = null;
  const previous = routeView;
  routeView = view;
  if (view !== 'apps' && view !== 'rules') return;
  const count = data[view].length;
  if (count > routeCounts[view]) routeFolds.delete(view);
  routeCounts[view] = count;
  const mobile = document.getElementById('page-viewport');
  const main = document.querySelector('main');
  const scroller = mobile || (/auto|scroll/.test(getComputedStyle(main).overflowY) ? main : document.scrollingElement);
  if (previous !== view) scroller.scrollTop = 0;
  const content = document.getElementById('content');
  const panel = document.createElement('div');
  panel.className = 'route-panel';
  panel.id = 'route-panel';
  const body = document.createElement('div');
  body.className = 'route-body';
  for (const child of Array.from(content.children)) {
    if (!child.classList.contains('glass-page-label')) body.appendChild(child);
  }
  panel.appendChild(body);
  const bar = document.createElement('div');
  bar.className = 'route-tabs';
  const sites = view === 'rules';
  bar.innerHTML = `<button type="button" data-page="apps" aria-pressed="${!sites}"><span>应用分流</span><b>${data.apps.length}</b></button>
    <button type="button" ${mobile?'data-action="goRules"':'data-page="rules"'} aria-pressed="${sites}"><span>网站分流</span><b>${data.rules.length}</b></button>
    <button type="button" class="route-fold" aria-controls="route-panel" hidden></button>`;
  content.appendChild(bar);
  content.appendChild(panel);
  const fold = bar.querySelector('.route-fold');
  function measure() {
    if (!body.isConnected) return;
    const root = scroller === document.scrollingElement;
    const bounds = scroller.getBoundingClientRect();
    const height = root ? window.innerHeight : scroller.clientHeight;
    const top = panel.getBoundingClientRect().top - (root ? 0 : bounds.top) + scroller.scrollTop;
    const reserve = mobile ? document.getElementById('nav').offsetHeight + 12 : 16;
    const last = body.querySelectorAll('.app-route-row,tbody tr,.route-site');
    let end = null;
    for (let i=last.length-1;i>=0;i--) {
      if (last[i].offsetHeight) { end=last[i]; break; }
    }
    const needed = end ? end.getBoundingClientRect().bottom - body.getBoundingClientRect().top : 0;
    const overflow = !!end && top + needed + reserve > height + 1;
    if (!overflow) routeFolds.delete(view);
    const closed = overflow && routeFolds.has(view);
    if(panel.dataset.closed!==String(closed)){
      if(panel.dataset.closed===undefined)panel.hidden=closed;
      else ZyxDialogMotion.fold(panel,closed);
      panel.dataset.closed=String(closed);
    }
    fold.hidden = !overflow;
    fold.setAttribute('aria-expanded', String(!closed));
    const label = closed ? '展开' : '收起';
    if (fold.dataset.label !== label) {
      fold.dataset.label = label;
      fold.innerHTML = '<span>'+label+'</span>';
    }
  }
  fold.onclick = () => {
    if (routeFolds.has(view)) routeFolds.delete(view); else routeFolds.add(view);
    scroller.scrollTop = 0;
    measure();
  };
  const schedule = () => {if(body.isConnected){cancelAnimationFrame(routeFrame);routeFrame=requestAnimationFrame(measure)}};
  routeSchedule = schedule;
  body.addEventListener('input',schedule);
  if (content.getAnimations) for (const anim of content.getAnimations()) anim.finished.then(schedule,()=>{});
  if (window.ResizeObserver) {
    routeObserver = new ResizeObserver(schedule);
    for (const el of [body,scroller,bar,document.getElementById('nav')]) routeObserver.observe(el);
  }
  measure();
  setTimeout(schedule,300);
}
function render(force=false){if(window.ZyxNodeDragging)return;if(!state)return;document.body.dataset.view=page;ZyxI18n.set(state.settings.language);document.documentElement.dataset.theme=state.dark?'dark':'light';if(!$('#nav').children.length)$('#nav').innerHTML=Object.entries(labels).map(([id,label])=>`<button data-page="${id}" class="${page===id?'active':''}"><span class="nav-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${icons[id]}</svg></span>${label}</button>`).join('');$('#nav').querySelectorAll('[data-page]').forEach(button=>{const active=button.dataset.page===(page==="rules"?"apps":page);button.classList.toggle('active',active);if(active)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');});syncNavIndicator();
  ZyxNodeTests.sync();
  const key=JSON.stringify({page,nodes:state.nodes,apps:state.apps,selected:state.selected,settings:state.settings,subscriptions:state.subscriptions,rules:state.rules,groups:state.groups,expandedGroups:state.expandedGroups});if(!force&&page!=='home'&&key===renderKey){if(page==='nodes')refreshDelayViews();return;}renderKey=key;
  const oldGroups=new Map();
  if(page==='nodes')for(const el of document.querySelectorAll('[data-node-group]')){
    oldGroups.set(el.dataset.nodeGroup,{expanded:el.dataset.expanded,height:el.querySelector('.node-group-body').getBoundingClientRect().height});
  }
  const filter=$('#search')?.value,focused=document.activeElement?.id==='search';
  const addLabel={nodes:'导入节点',subscriptions:'添加订阅',apps:'添加应用',rules:'添加网站'}[page];
  $('#header-add').hidden=!addLabel;
  $('#header-add').setAttribute('aria-label',addLabel||'添加');
  const heading={nodes:'节点管理',apps:'分流',subscriptions:'我的订阅',settings:'偏好设置',rules:'分流',logs:'运行记录'}[page];
  const count=page==='nodes'?state.nodes.length:page==='subscriptions'?state.subscriptions.length:null;
  const header=heading?`<div class="glass-page-label"><div class="glass-kicker">ZIYOUXING / BLUEGLASS</div><h1>${heading}${count===null?'':`<span class="page-count badge">${count}</span>`}</h1></div>`:'';
  $('#content').innerHTML=header+({home,nodes,apps,subscriptions,settings,rules,logs}[page]||home)();
  mountRouteTabs(page,state);refreshNodePicker();ZyxGroupWorkflows.sync();
  if(page==='nodes'){
    if($('#search')&&filter){$('#search').value=filter;ZyxGroups.filter(document,filter);if(focused)$('#search').focus({preventScroll:true});}
    if(!filter)for(const el of document.querySelectorAll('[data-node-group]')){
      const old=oldGroups.get(el.dataset.nodeGroup);
      if(old&&old.expanded!==el.dataset.expanded)ZyxDialogMotion.fold(el.querySelector('.node-group-body'),el.dataset.expanded!=='true',old.height);
    }
    refreshDelayViews();
  }
  ZyxSlidingChoices.sync();if(page==='home'){const power=document.querySelector('.glass-hero .power');if(power)power.style.setProperty('--power-breathe-offset',-((performance.now()-powerClock.since)/1000)+'s');}
}
function exitInfoView(info){if(!info||info.pending)return '<span class="exit-location muted tiny">节点出口 · 查询中…</span>';if(info.error)return '<span class="exit-location muted tiny">节点出口 · 暂未获取</span>';const code=/^[A-Z]{2}$/.test(info.countryCode)?info.countryCode.toLowerCase():'';return `<span class="exit-location" title="${esc(info.country)}"><img src="flags/${code}.svg" alt="${esc(info.countryCode)}"><span>${esc(info.ip)}</span></span>`;}
function firstNode(){
 return `<div class="glass-kicker">YOUR NETWORK, YOUR WAY</div>
   <div class="glass-hero first-connection"><img class="glass-orbit" src="network-orbit.svg" alt="">
     <div class="glass-hero-copy"><h2>还没有节点</h2><p>粘贴链接、扫码或从文件和订阅导入。</p></div>
     ${button('import','导入首个节点','primary first-import')}
   </div>
   <div class="card mode-card"><div class="card-head"><h2>连接模式</h2></div>${modes()}</div>`;
}
function home(){if(!state.nodes.length&&!connected()&&!busy())return firstNode();const r=state.runtime,phase=powerPhase();if(powerClock.phase!==phase)powerClock={phase,since:performance.now()};const powerLabel=phase==='stopping'?'正在断开…':r.status==='switching'?'正在切换节点…':phase==='pending'?'正在连接…':connected()?'点击断开':'点击连接';return `<div class="glass-kicker">YOUR NETWORK, YOUR WAY</div><div class="glass-hero"><img class="glass-orbit" src="network-orbit.svg" alt=""><div class="glass-hero-copy"><span class="badge ${connected()?'green':''}"><span class="dot"></span>${phase==='stopping'?'正在断开':connected()?'已连接':busy()?'正在连接':'未连接'}</span><h2>${phase==='stopping'?'正在断开，<br>稍候片刻。':r.status==='switching'?'正在切换节点，<br>请稍候。':phase==='pending'?'正在连接，<br>即将抵达。':connected()?'自由连接，<br>已就绪。':'每一次连接，<br>自由抵达。'}</h2><p>${connected()?esc(r.engine)+' · Android VPN 正在运行':esc(modeLabels[state.settings.mode]||modeLabels.smart)}</p><button type="button" class="power power-${phase} ${connected()?'on':''} ${busy()?'busy':''}" data-action="${connected()?'disconnect':'connect'}" aria-label="${phase==='stopping'?'正在断开…':r.status==='switching'?'正在切换节点…':phase==='pending'?'正在连接…':connected()?'断开连接':'连接网络'}" aria-pressed="${connected()}"${busy()?' disabled':''}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M12 2v9M6.4 5.7a8 8 0 1 0 11.2 0"/></svg></button><div class="power-caption">${powerLabel}</div></div>${connected()?exitInfoView(r.exitInfo):''}<div class="node-current row" data-action="openNodePicker" role="button" tabindex="0"><div><strong>${esc(nodeName(state.selected))}</strong><small>当前节点 · 点击切换</small></div><span>›</span></div></div>${r.error?`<div class="info error">${esc(r.error)}</div>`:''}<div class="glass-metrics"><div class="card glass-metric"><span class="metric-symbol">↓</span><div><span class="muted">当前下载</span><div class="metric">${bytes(r.down)}<small>/s</small></div><div class="metric-sub">累计 ${bytes(r.download)}</div></div></div><div class="card glass-metric"><span class="metric-symbol mint">↑</span><div><span class="muted">当前上传</span><div class="metric">${bytes(r.up)}<small>/s</small></div><div class="metric-sub">累计 ${bytes(r.upload)}</div></div></div></div><div class="card mode-card"><div class="card-head"><h2>连接模式</h2>${delayView()}</div>${modes()}</div>`;}
const glyphs={
 refresh:'M20 11a8 8 0 1 0-.9 5M20 4v7h-7',
 speed:'M3 18a10 10 0 1 1 18 0H3Zm9-4 5-6M6 12l1 1M12 6v2',
 tools:'M3 7h9m5 0h4M3 17h4m5 0h9M17 7a2.5 2.5 0 1 0-5 0 2.5 2.5 0 0 0 5 0ZM12 17a2.5 2.5 0 1 0-5 0 2.5 2.5 0 0 0 5 0Z',
 more:'M5 12h.1M12 12h.1M19 12h.1',
 name:'m4 15 11-11a2 2 0 0 1 3 0l2 2a2 2 0 0 1 0 3L9 20l-6 1Zm10-10 5 5',
 edit:'M10 4H5v16h14v-5M9 12l10-10 3 3-10 10-4 1z',
 folder:'M3 7V5a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z',
 batch:'M9 4h12M9 12h12M9 20h12M2 4l1 1 3-3M2 12l1 1 3-3M2 20l1 1 3-3',
 fold:'m6 4 6 6 6-6M6 20l6-6 6 6',expand:'m6 9 6-6 6 6M6 15l6 6 6-6',
 share:'M4 11v9h16v-9M12 15V3m-5 5 5-5 5 5',
 trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
 sort:'M7 4v16m-4-4 4 4 4-4m6 4V4m-4 4 4-4 4 4',
 bridge:'M10 14l4-4m-2-3 2-2a4 4 0 0 1 6 6l-2 2M6 11l-2 2a4 4 0 0 0 6 6l2-2'
};
function glyph(name){return `<svg class="nd-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${name==='more'?3.5:1.8}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${glyphs[name]}"/></svg>`;}
function menuAction(action,label,icon,id='',cls=''){return button(action,glyph(icon)+label,cls,id);}
function iconButton(action,label,icon,id='',cls=''){
 return `<button type="button" class="nd-button ${cls}" data-action="${action}" data-id="${esc(id)}" aria-label="${esc(label)}" title="${esc(label)}">${glyph(icon)}</button>`;
}
function delayView(){
 const id=state.selected;
 if(!id)return '<span class="badge">智能路由</span>';
 const sample=ZyxNodeTests.latest(id),time=ZyxNodeTests.stamp(sample.at);
 const text=sample.delayPending?'测试中…':sample.delayError?'失败':sample.delay?sample.delay+' ms':'—';
 return `<button type="button" class="mobile-measure" data-action="ntHomeDelay" data-id="${esc(id)}" aria-label="重新测速 · ${text}" title="重新测速" ${busy()||ZyxNodeTests.status().running?'disabled':''}><span>节点延迟${time?' · '+time:''}</span><span class="badge ${sample.delayError?'nt-failed':''}">${text}</span>${glyph('refresh')}</button>`;
}
function pickerDelay(n){
 const r=ZyxNodeTests.latest(n.id);
 const label=r.delayPending?'测试中…':r.delayError?'延迟失败':r.delay?r.delay+' ms':'未测试';
 return `<span class="picker-delay ${r.delayError?'nt-failed':r.delay?'nt-success':'muted'}" title="${esc(ZyxNodeTests.stamp(r.at))}">${label}</span>`;
}
function refreshDelayViews(){
 if(!state||uiSuspended)return;
 refreshNodePicker();
 const {running,progress}=ZyxNodeTests.status();
 const homeButton=$('.mobile-measure');
 if(homeButton)homeButton.outerHTML=delayView();
 const all=$('.nd-test-all');if(all)all.outerHTML=ZyxNodeTests.tools();
 const msg=$('.nd-progress');
 if(msg){msg.hidden=!progress||!running;msg.textContent=progress;}
 const ids=new Map(state.nodes.map(n=>[n.id,n]));
 for(const row of document.querySelectorAll('.node-selectable[data-node-id]')){
   const n=ids.get(row.dataset.nodeId);
   if(!n)continue;
   row.querySelector('.compact-delay').innerHTML=pickerDelay(n);
   row.querySelector('[data-action=ntDelay]').disabled=running;
 }
 const menu=$('.node-menu-tests');
 if(menu)menu.innerHTML=ZyxNodeTests.result(menu.dataset.id);
}
function showTools(){
 const options=menuAction('manageGroups','全部分组','folder')+
   menuAction('batchStart','批量管理','batch')+menuAction('collapseGroups','全部收起','fold')+menuAction('expandGroups','全部展开','expand');
 modal('节点管理工具','<div class="node-context-options nd-options">'+options+'</div>');
}
function showGroupTools(id){
 const g=ZyxGroups.list(state).find(g=>g.id===id);if(!g)return;
 modal(g.name,'<div class="node-context-options nd-options">'+
   menuAction('geOpen','管理本组','folder',id)+(g.count?menuAction('ntGroupDelay','本组测延迟','speed',id)+
   menuAction('gtShare','复制 / 分享','share',id):'')+'</div>');
}
function showOrder(id){
 const n=state.nodes.find(x=>x.id===id);if(!n)return;
 const peers=state.nodes.filter(x=>ZyxGroups.nodeGroup(x)===ZyxGroups.nodeGroup(n)),i=peers.indexOf(n);
 const options=[['top','上移至顶'],['up','上移'],['down','下移'],['bottom','下移至底']].map(([direction,label],index)=>
   `<button type="button" data-node-order="${direction}" data-node-order-id="${esc(id)}"${(index<2?i===0:i===peers.length-1)?' disabled':''}>${glyph('sort')}${label}</button>`);
 modal('调整节点顺序','<div class="node-context-options nd-options">'+options.join('')+'</div>');
}
function refreshNodePicker(){const list=document.querySelector('.node-picker-list');if(!list)return;const status=ZyxNodeTests.status();list.querySelectorAll('.node-picker-item').forEach(row=>{const n=state.nodes.find(n=>n.id===row.dataset.pickerId);if(!n)return;row.querySelector('.picker-delay').outerHTML=pickerDelay(n);row.querySelector('[data-action="ntPickerDelay"]').disabled=status.running;});const all=document.querySelector('.picker-toolbar [data-action="ntAllDelay"]'),stop=document.querySelector('.picker-toolbar [data-action="ntCancel"]');if(all)all.disabled=status.running;if(stop)stop.hidden=!status.running;const progress=document.querySelector('.picker-progress');if(progress)progress.textContent=status.running?status.progress:'';}
let pickerExpanded=new Set();
function filterNodePicker(motion=false){const search=document.querySelector('#node-picker-search'),query=(search?search.value:'').trim().toLowerCase();document.querySelectorAll('.picker-group').forEach(g=>{let matches=0;g.querySelectorAll('.node-picker-item').forEach(n=>{n.hidden=!!query&&!n.dataset.nodeName.includes(query);if(!n.hidden)matches++;});g.hidden=!matches;const open=!!query||pickerExpanded.has(g.dataset.pickerGroup);const body=g.querySelector('.picker-group-body');const changed=g.querySelector('.picker-group-toggle').getAttribute('aria-expanded')!==String(open);if(changed)ZyxDialogMotion.fold(body,!open,undefined,!motion);else if(!motion)body.hidden=!open;g.querySelector('.picker-group-toggle').setAttribute('aria-expanded',String(open));g.querySelector('.picker-chevron').textContent=open?'▾':'▸';});}
function nodePicker(){const n=state.nodes.find(n=>n.id===state.selected);pickerExpanded=new Set(n?[ZyxGroups.nodeGroup(n)]:[]);modal('切换节点',state.nodes.length?`<div class="picker-toolbar"><button type="button" data-action="ntAllDelay">全部测延迟</button><button type="button" data-action="ntCancel" hidden>停止后续测试</button></div><input class="search" id="node-picker-search" placeholder="搜索节点名称" aria-label="搜索节点名称"><div class="picker-progress muted tiny" aria-live="polite"></div><div class="node-picker-list">${ZyxGroups.list(state).filter(g=>state.nodes.some(n=>ZyxGroups.nodeGroup(n)===g.id)).map(g=>`<section class="picker-group" data-picker-group="${esc(g.id)}"><button type="button" class="picker-group-toggle" data-action="togglePickerGroup" data-id="${esc(g.id)}" aria-expanded="${pickerExpanded.has(g.id)}"><span class="picker-chevron">${pickerExpanded.has(g.id)?'▾':'▸'}</span><svg class="picker-folder" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 7V5a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/></svg><span class="group-title">${esc(g.kind==='default'?ZyxI18n.translate(g.name):g.name)}</span><span class="group-count">${state.nodes.filter(n=>ZyxGroups.nodeGroup(n)===g.id).length}</span></button><div class="picker-group-body"${pickerExpanded.has(g.id)?'':' hidden'}>${state.nodes.filter(n=>ZyxGroups.nodeGroup(n)===g.id).map(n=>`<div class="node-picker-item ${n.id===state.selected?'selected':''}" data-picker-id="${esc(n.id)}" data-node-name="${esc(n.name.toLowerCase())}"><button type="button" class="node-picker-select" data-action="pickHomeNode" data-id="${esc(n.id)}" aria-pressed="${n.id===state.selected}"${busy()?' disabled':''}><span class="picker-name">${esc(n.name)}</span>${pickerDelay(n)}${n.id===state.selected?'<span class="picker-check" aria-label="当前节点">✓</span>':''}</button><button type="button" class="picker-test" data-action="ntPickerDelay" data-id="${esc(n.id)}" aria-label="测延迟 ${esc(n.name)}">测延迟</button></div>`).join('')}</div></section>`).join('')}</div><p class="note">真连接延迟：两次测量取较小有效值。测试不切换节点。</p>`:'<p class="muted">还没有节点，请先导入。</p><div class="modal-actions">'+button('import','导入节点','primary')+'</div>');refreshNodePicker();}
function switchMainPage(next){if(!Object.prototype.hasOwnProperty.call(labels,next)||next===page)return false;const order=Object.keys(labels),previous=order.indexOf(page);page=next;render(true);$('#page-viewport').scrollTop=0;animatePage(previous,order.indexOf(next));return true;}
function animatePage(previous,next){const view=$('#content');if(!view.animate||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;if(view.getAnimations)view.getAnimations().forEach(animation=>animation.cancel());view.animate([{transform:'translateX('+(next>previous?'22px':'-22px')+')',opacity:.3},{transform:'translateX(0)',opacity:1}],{duration:285,easing:'cubic-bezier(.2,.8,.25,1)'});}

function nodeCards(list){
 return list.map(n=>{
   const selected=n.id===state.selected;
   const pref=selected&&connected()?state.runtime.engine:({mihomo:'Mihomo',xray:'Xray',singbox:'sing-box'})[n.preference]||'自动内核';
   return `<div class="node-swipe-row" data-search="${esc((n.name+n.type+n.source).toLowerCase())}">
   <button type="button" class="node-share" data-action="shareNode" data-id="${esc(n.id)}" hidden aria-label="分享节点 ${esc(n.name)}">分享</button>
   <div class="card node node-selectable compact-node ${selected?'selected':''}" data-node-id="${esc(n.id)}" role="button" tabindex="0" aria-pressed="${selected}" aria-label="选择节点 ${esc(n.name)}">
   <div class="node-content"><div class="node-bottom"><div class="node-heading"><div class="name" title="${esc(n.name)}">${esc(n.name)}</div></div>
   ${selected?'<span class="compact-selected">✓</span>':''}
   ${iconButton('ntDelay','测延迟 '+n.name,'speed',n.id,'node-speed')}
   ${iconButton('nodeMenu','节点操作 '+n.name,'more',n.id,'node-more')}</div>
   <div class="node-meta"><span class="node-protocol">${esc(n.type.toUpperCase())}${n.bridgeNodeId?' · 桥接':''} · ${esc(pref)}</span><span class="compact-delay">${pickerDelay(n)}</span></div></div></div>
   <button type="button" class="node-delete danger" data-action="deleteNode" data-id="${esc(n.id)}" hidden aria-label="删除节点 ${esc(n.name)}">删除</button></div>`;
 }).join('');
}
function nodes(){
 if(!state.nodes.length){
   const groups=ZyxGroups.list(state);
   const controls='<div class="empty-groups">'+menuAction('manageGroups','全部分组','folder')+'</div>';
   return controls+empty('','还没有节点','点右上角「＋」导入节点，也可扫码或选择文件。')+
     (groups.length>1?ZyxGroups.render(state,nodeCards):'');
 }
 return '<div class="node-toolbar"><input class="search" placeholder="搜索节点" aria-label="搜索所有分组中的节点" id="search">'+ZyxNodeTests.tools()+iconButton('nodeTools','节点管理工具','tools')+
   '</div><div class="nd-progress muted tiny" hidden></div>'+ZyxGroups.render(state,nodeCards);
}

function appRouteRow(a){
 const viaNode=a.mode==='smart'||a.mode==='proxy';
 const target=viaNode&&a.nodeId?nodeName(a.nodeId):a.mode==='direct'?'—':'默认节点';
 return `<div class="app-route-row">
   <button type="button" class="app-route-edit" data-action="editApp" data-id="${esc(a.id)}">
     <strong data-user-text>${esc(a.name)}</strong><span class="badge">${esc(appModes[a.mode])}</span>
     <span class="app-route-target">${esc(target)}</span><span class="app-route-settings">设置</span>
   </button>
   ${button('deleteApp','移除','link danger',a.id)}
 </div>`;
}
function apps(){
 return (state.apps.length
   ?`<div class="card app-routes">${state.apps.map(appRouteRow).join('')}</div>`
   :empty('⊞','按应用选择连接方式','点右上角「＋」选择应用。'));
}
function subscriptions(){
 if(!state.subscriptions.length)return empty('↻','还没有订阅','点右上角「＋」添加订阅地址。');
 return state.subscriptions.map(s=>`<div class="card"><div class="row"><h2 data-user-text>${esc(s.name)}</h2><span class="badge">${s.count} 节点</span></div>
   <p class="note">更新于 ${new Date(s.updatedAt).toLocaleString(state.settings.language||'zh-CN')}</p>
   <div class="node-bottom">${button('updateSubscription','更新订阅','',s.id)}${button('deleteSubscription','删除','link danger',s.id)}</div>
 </div>`).join('');
}
function settings(){
 return `<h2 class="settings-label">网络</h2>
 <div class="card"><form id="local-port-form" class="local-port-form"><div><h3>本地代理端口</h3></div>
  <div class="local-port-controls"><input type="number" name="port" min="1024" max="65535" step="1" value="${state.settings.localPort||20808}" required aria-label="本地代理端口"><button type="submit">保存</button></div>
 </form></div>
 <h2 class="settings-label">界面</h2>
 <div class="card compact-preferences">
  <div class="setting-row"><strong>界面语言</strong><select data-change="language" aria-label="界面语言">${options({'zh-CN':'简体中文','zh-TW':'繁體中文',en:'English'},state.settings.language||'zh-CN')}</select></div>
  <div class="setting-row"><strong>外观主题</strong><select data-change="theme" aria-label="外观主题">${options(themeLabels,state.settings.theme||'light')}</select></div>
 </div>
 <h2 class="settings-label">诊断</h2>
 <div class="card"><button type="button" class="setting-row settings-log" data-action="goLogs">
   <span><strong>运行记录</strong><small>查看本次连接事件</small></span><span class="chevron">›</span>
 </button></div>
 <h2 class="settings-label">关于</h2>
 <div class="card settings-about"><img src="logo.svg" alt=""><div><h2>自由行 <span class="badge">蓝光版 ${esc(state.version)}</span></h2><small>Mihomo · Xray · sing-box</small></div><button type="button" data-update-open class="small">检查更新</button></div>`;
}
function websiteHost(raw){
 const invalid=()=>{throw Error('请输入有效域名或 HTTP(S) 网址，例如 example.com')};
 const rest=raw.trim().replace(/^https?:\/\//i,'');
 if(/[\s\\]/.test(rest)||!rest.split(/[/?#]/)[0]||rest.split(/[/?#]/)[0].includes('@'))invalid();
 let url;try{url=new URL('https://'+rest)}catch{invalid()}
 const host=url.hostname.toLowerCase().replace(/\.$/,'');
 if(host.length>253||!host.includes('.')||/\.\d+$/.test(host)||!host.split('.').every(x=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(x)))invalid();
 return host;
}
const siteModes={reject:'屏蔽',direct:'直连',proxy:'走代理'};
function siteDialog(rule){
 if(!rule)return addSites();
 modal(rule?'编辑网站':'添加网站',`<form id="rule-form">
 <input type="hidden" name="id" value="${esc(rule?rule.id:'')}">
 <div class="field"><label for="site-url">网址或域名</label><input id="site-url" name="domain" inputmode="url" autocapitalize="none" spellcheck="false" autocomplete="off" value="${esc(rule?rule.domain:'')}" placeholder="https://example.com/page" required>
 <small id="site-preview" aria-live="polite"></small></div>
 <div class="field"><label for="site-mode">处理方式</label><select id="site-mode" name="mode">${options(siteModes,rule?rule.mode:'reject')}</select></div>
 ${actions()}</form>`);
 const input=$('#site-url'),preview=$('#site-preview');
 function update(){
  if(!input.value.trim()){preview.textContent='匹配该域名及其子域名，忽略端口、路径和参数。';return}
  try{preview.textContent='生效范围：'+websiteHost(input.value)+' 及其子域名'}catch(e){preview.textContent=e.message}
 }
 input.addEventListener('input',update);update();
}
function rules(){
 const list=state.rules.length?`<div class="card app-routes">${state.rules.map(r=>`<div class="route-site">
   <strong class="site-host" data-user-text>${esc(r.domain)}</strong><span class="badge ${r.mode==='reject'?'blocked':''}">${siteModes[r.mode]}</span>
   ${button('editRule','编辑','link',r.id)}${button('deleteRule','删除','link danger',r.id)}
 </div>`).join('')}</div>`:empty('','还没有网站规则','点右上角「＋」添加网址，支持批量添加。');
 return list+`<div class="route-note"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7v2"/></svg><span>优先匹配更具体的子域名，再按应用规则分流。已绕过 VPN 的应用不受影响。</span></div>`;
}
function logs(){return `<div class="card logs">${state.runtime.logs.length?state.runtime.logs.slice().reverse().map(l=>`<div class="log">${esc(l)}</div>`).join(''):'暂无运行记录。'}</div>`;}
function modal(title,html){const d=$('#modal');$('#modal-title').textContent=title;$('#modal-body').innerHTML=html;d.classList.toggle('import-dialog',!!$('#import-form'));ZyxDialogMotion.show(d);}
function close(){ZyxDialogMotion.close($('#modal'));modalData=null;}
$('#modal').addEventListener('cancel',e=>{e.preventDefault();close();});
const actions=(label='保存')=>`<div class="modal-actions">${button('cancel','取消')}<button type="submit" class="primary">${label}</button></div>`;
function importModal(text=''){modal('导入节点',`<form id="import-form"><div class="import-meta"><div class="field"><label>来源名称</label><input name="name" placeholder="例如：我的自建节点"></div><div class="field"><label>分组</label><select name="groupId">${ZyxGroups.options(state,'')}</select></div></div><div class="field import-text"><label>节点链接或配置</label><textarea name="text" rows="1" wrap="off" placeholder="粘贴节点链接或配置" required spellcheck="false">${esc(text)}</textarea></div><div class="row">${button('scanQr','扫码导入','link')}${button('file','选择本地文件','link')}${ZyxBridge.addButton()}${button('addSubscription','订阅地址','link')}</div>${actions('导入')}</form>`);if(text)ZyxGroupWorkflows.preview(document.querySelector('#import-form'));}
function subscriptionModal(url='',name=''){modal('添加订阅',`<form id="subscription-form"><div class="field"><label>机场 / 订阅名称（可留空）</label><input name="name" value="${esc(name)}" placeholder="留空自动识别机场名称"></div><div class="field"><label>订阅地址</label><input name="url" value="${esc(url)}" type="url" required placeholder="https://…"><small>订阅自动成为一组，优先显示识别到的机场名称，无法识别时使用域名。</small></div>${actions('下载并导入')}</form>`);}
async function appPicker(){
 modal('选择应用','<p class="muted">正在读取应用…</p>');
 const byKey=new Map(),chosen=new Set(),existing=new Set();
 const key=app=>app.package;
 function merge(items,select){
   for(const app of items){
     const id=key(app);
     if(!byKey.has(id))byKey.set(id,app);
     if(select)chosen.add(id);
   }
 }
 merge(state.apps,false);
 for(const id of byKey.keys())existing.add(id);
 try{merge(await call('apps'),false)}catch(e){notice(e.message)}
 if(!$('#modal').open||$('#modal').dataset.closing||!$('#modal-body .muted'))return;
 modal('选择应用 · 可多选',`<form id="batch-apps">
   <input type="search" id="batch-search" placeholder="搜索应用" autocomplete="off">
   <div class="batch-tools"><label><input type="checkbox" id="batch-all">全选当前结果</label><span id="batch-count" aria-live="polite"></span></div>
   <div class="batch-list"></div>

   <div class="field"><label>统一连接方式</label><select name="mode">${options(appModes,'proxy')}</select></div>
   <div class="field"><label>代理节点</label><select name="nodeId">${nodeOptions(null)}</select></div>
   ${actions('应用设置')}</form>`);
 const form=$('#batch-apps'),search=$('#batch-search'),all=$('#batch-all'),box=form.querySelector('.batch-list');
 let visible=[];
 function count(){
   const n=visible.filter(id=>chosen.has(id)).length;
   all.checked=!!n&&n===visible.length;all.indeterminate=n>0&&n<visible.length;all.disabled=!visible.length;
   $('#batch-count').textContent='已选 '+chosen.size+' 个';
   form.querySelector('[type=submit]').disabled=!chosen.size;
 }
 function renderList(){
   const q=search.value.trim().toLowerCase();
   visible=[...byKey.keys()].filter(id=>(byKey.get(id).name+' '+id).toLowerCase().includes(q));
   box.innerHTML=visible.map(id=>{
     const app=byKey.get(id);
     return `<label class="batch-item"><input type="checkbox" ${chosen.has(id)?'checked':''}><span>${esc(app.name)}<small>${esc(app.package||app.path)}</small></span>${existing.has(id)?'<small>已设置</small>':''}</label>`;
   }).join('')||'<p class="muted">没有匹配的应用</p>';
   box.scrollTop=0;count();
 }
 form.selectedApps=()=>[...chosen].map(id=>byKey.get(id));
 form.elements.mode.onchange=()=>{form.elements.nodeId.disabled=['direct','default'].includes(form.elements.mode.value)};
 search.oninput=renderList;
 search.onkeydown=e=>{if(e.key==='Enter')e.preventDefault()};
 all.onchange=()=>{for(const id of visible)all.checked?chosen.add(id):chosen.delete(id);renderList()};
 box.onchange=e=>{
   const id=visible[Array.from(box.querySelectorAll('input')).indexOf(e.target)];
   if(id){e.target.checked?chosen.add(id):chosen.delete(id);count()}
 };

 renderList();
}
function batchSites(raw,overwrite){
 const existing=new Set(state.rules.map(r=>r.domain.toLowerCase()));
 const domains=new Set(),invalid=[];
 let duplicates=0,known=0;
 for(const value of raw.split(/[\s,，;；、]+/).filter(Boolean)){
   let host;
   try{host=websiteHost(value)}catch{invalid.push(value);continue}
   if(domains.has(host)){duplicates++;continue}
   domains.add(host);
   if(existing.has(host))known++;
 }
 if(invalid.length)throw Error('有 '+invalid.length+' 项无效，请检查 '+invalid[0].slice(0,48));
 const list=[...domains].filter(d=>overwrite||!existing.has(d));
 const summary='新增 '+(domains.size-known)+' 个 · '+(overwrite?'更新 ':'跳过已有 ')+known+' 个 · 去重 '+duplicates+' 个';
 return {list,summary};
}
function addSites(){
 modal('批量添加网站',`<form id="batch-sites">
 <div class="field"><label for="batch-urls">网址或域名</label>
 <textarea id="batch-urls" name="urls" rows="5" spellcheck="false" autocapitalize="none" placeholder="example.com&#10;https://www.example.org/path" required></textarea>
 <small>每行一个，也可用空格或逗号分隔。匹配域名及子域名，忽略路径和参数。</small></div>
 <div class="field"><label>统一处理方式</label><select name="mode">${options(siteModes,'reject')}</select></div>
 <label class="batch-overwrite"><input type="checkbox" name="overwrite">同时修改已有网站的规则</label>
 <p id="batch-preview" aria-live="polite"></p>
 ${actions('应用设置')}</form>`);
 const form=$('#batch-sites'),preview=$('#batch-preview'),save=form.querySelector('[type=submit]');
 function update(){
   save.disabled=true;
   try{
     const result=batchSites(form.elements.urls.value,form.elements.overwrite.checked);
     preview.textContent=result.summary;
     save.disabled=!result.list.length;
   }catch(e){preview.textContent=e.message}
 }
 form.oninput=update;form.onchange=update;update();
}
function appModal(a){modalData=a;modal('应用连接方式',`<form id="app-form"><div class="field"><label>应用</label><input value="${esc(a.name)}" readonly><small>${esc(a.package)}</small></div><div class="field"><label>连接方式</label><select name="mode">${options(appModes,a.mode||'proxy')}</select></div><div class="field"><label>代理节点</label><select name="nodeId">${nodeOptions(a.nodeId)}</select><small>智能分流只让该应用的国外请求使用所选节点。</small></div>${actions()}</form>`);}
function imported(r){close();notice(`已导入 ${r.count} 个节点`+(r.warnings?.length?'\n'+r.warnings.join('\n'):''));}
document.addEventListener('click',async e=>{const card=e.target.closest('.node-selectable');if(card&&!e.target.closest('button,select,option,input')){if(suppressedNode===card.dataset.nodeId&&Date.now()<suppressUntil){e.preventDefault();return;}if(card.classList.contains('delete-open')||card.classList.contains('share-open')){hideNodeDelete();return;}hideNodeDelete();await selectCard(card);return;}if(!card)hideNodeDelete();const nav=e.target.closest('[data-page]');if(nav){switchMainPage(nav.dataset.page);return;}const el=e.target.closest('[data-action]');if(!el)return;const {action:a,id}=el.dataset;try{
  if(a==='cancel'){close();return;}

    if(a==='scanQr'){if($('#modal').open)close();ZyxQr.open({onResult:r=>ZyxShare.route(r,{node:importModal,subscription:subscriptionModal,modal}),onError:notice});return;}
    if(a==='nodeTools'){showTools();return;}
    if(a==='groupTools'){showGroupTools(id);return;}
    if(a==='nodeOrder'){showOrder(id);return;}
    if(a==='batchStart'){close();ZyxGroupWorkflows.start();return;}
    if(a==='manageGroups'){modal('全部分组',ZyxGroups.manage(state));return;}
    if(a==='newGroup'||a==='editGroup'){modal(a==='newGroup'?'新建分组':'重命名分组',ZyxGroups.form(state,a==='editGroup'?id:null));return;}
    if(a==='toggleGroup'||a==='collapseGroups'||a==='expandGroups'){if(a!=='toggleGroup')close();let ids=ZyxGroups.expanded(state);if(a==='collapseGroups')ids=[];else if(a==='expandGroups')ids=ZyxGroups.list(state).map(g=>g.id);else ids=ids.includes(id)?ids.filter(x=>x!==id):ids.concat(id);await call('groupExpansion',{ids});state=await call('state');render();return;}
    if(a==='deleteGroup'){modalData={action:a,id};modal('删除分组',`<p class="muted">只移除分组，保留节点。节点将回到原订阅分组或未分组。</p><div class="modal-actions">${button('cancel','取消')}${button('confirmDelete','删除分组','danger')}</div>`);return;}
if(a==='togglePickerGroup'){if(pickerExpanded.has(id))pickerExpanded.delete(id);else pickerExpanded.add(id);filterNodePicker(true);return;}if(a==='nodeMenu'){showNodeMenu(document.querySelector('.node-selectable[data-node-id="'+id+'"]'));return;}if(a==='openNodePicker'){nodePicker();return;}if(a==='pickHomeNode'){if(id===state.selected){close();return;}if(busy()){notice('连接正在切换，请稍候',3000);return;}el.disabled=true;await call('select',{id});state=await call('state');close();render(true);return;}if(a==='import'){importModal();return;}if(a==='addSubscription'){subscriptionModal();return;}if(a==='editApp'){appModal(state.apps.find(a=>a.id===id));return;}
  if(a==='goRules'||a==='goLogs'){page=a==='goRules'?'rules':'logs';render(true);$('#page-viewport').scrollTop=0;animatePage(0,1);return;}
  if(a==='editRule'){siteDialog(state.rules.find(r=>r.id===id));return;}
  if(a==='shareNode'){shareOptions(id);return;}
  if(a==='nodeQr'){await showNodeQr(id);return;}
  if(a==='nodeCopy'){await call('copyNode',{id});notice('节点已复制到剪贴板');return;}
  if(a.startsWith('delete')){modalData={action:a,id};modal('确认删除',`<p class="muted">删除后不能直接撤销。运行中的连接可能会重连。</p><div class="modal-actions">${button('cancel','取消')}${button('confirmDelete','删除','danger')}</div>`);return;}
  el.disabled=true;
  if(a==='confirmDelete'){await call(modalData.action,{id:modalData.id});close();}
  else if(a==='theme')await call('settings',{theme:id});
  else if(a==='mode')await call('settings',{mode:id});
  else if(a==='updateSubscription')imported(await call(a,{id}));
  else if(a==='connect'){if(!state.nodes.length){importModal();return;}await call(a);}
  else if(['disconnect','select','file'].includes(a))await call(a,{id});
}catch(error){notice(error.message);}finally{el.disabled=false;}});

let gesture=null,suppressedNode='',suppressUntil=0;
function hideNodeDelete(){document.querySelectorAll('.node-selectable.delete-open,.node-selectable.share-open').forEach(card=>{card.classList.remove('delete-open','share-open');const row=card.closest('.node-swipe-row');row.classList.remove('dragging');row.style.removeProperty('--action-progress');row.style.removeProperty('--swipe-offset');row.querySelector('.node-delete').hidden=true;row.querySelector('.node-share').hidden=true;});}
function revealNodeAction(card,kind){hideNodeDelete();card.classList.add(kind==='share'?'share-open':'delete-open');const row=card.closest('.node-swipe-row');row.querySelector(kind==='share'?'.node-share':'.node-delete').hidden=false;row.style.setProperty('--swipe-offset',(kind==='share'?76:-76)+'px');suppressedNode=card.dataset.nodeId;suppressUntil=Date.now()+700;}
function revealNodeDelete(card){revealNodeAction(card,'delete');}
function showNodeMenu(card){hideNodeDelete();suppressedNode=card.dataset.nodeId;suppressUntil=Date.now()+1000;const id=card.dataset.nodeId,n=state.nodes.find(n=>n.id===id);modal('节点操作',`<p class="muted" data-user-text>${esc(nodeName(id))}</p><div class="node-options-summary"><span class="badge">${esc(n.type.toUpperCase())}</span><span class="muted" data-user-text>${esc(n.source)}</span></div><div class="field"><label>内核偏好</label>${n.bridgeNodeId?'<span class="badge">桥接出口</span>':`<select aria-label="节点内核" data-change="preference" data-id="${id}">${options({auto:'自动内核',...(n.mihomo?{mihomo:'Mihomo'}:{}),...(n.xray?{xray:'Xray'}:{}),...(n.singbox?{singbox:'sing-box'}:{})},n.preference)}</select>`}</div><div class="node-menu-tests" data-id="${esc(id)}">${ZyxNodeTests.result(id)}</div>
  <div class="node-context-options nd-options">
    ${menuAction('geRename','重命名','name',id)}${menuAction('geEdit','编辑节点','edit',id)}
    ${ZyxBridge.button(n).replace('>', '>'+glyph('bridge'))}
    ${menuAction('geMove','移动分组','folder',id)}${menuAction('nodeOrder','调整节点顺序','sort',id)}
    ${menuAction('shareNode','分享节点','share',id)}${menuAction('deleteNode','删除节点','trash',id,'danger')}
  </div>`);}
function shareOptions(id){hideNodeDelete();modal('分享节点',`<p class="muted">${esc(nodeName(id))}</p><div class="node-context-options">${button('nodeQr','二维码','primary',id)}${button('nodeCopy','复制到剪贴板','',id)}</div>`);}
async function showNodeQr(id){const data=await call('nodeShareData',{id});const image=ZyxShareQr.image(data.text);modal('节点二维码',`<p class="share-node-name">${esc(data.name)}</p><div class="node-qr-image"><img src="${image}" alt="节点二维码"></div><p class="note">使用客户端扫码导入此节点。</p><div class="modal-actions">${button('nodeCopy','复制到剪贴板','',id)}${button('shareNode','返回分享','',id)}</div>`);}
async function selectCard(card){if(card.dataset.nodeId===state.selected)return;if(busy()){notice('连接正在切换，请稍候');return;}if(card.dataset.selecting)return;card.dataset.selecting='true';try{await call('select',{id:card.dataset.nodeId});}catch(error){notice(error.message);}finally{delete card.dataset.selecting;}}
document.addEventListener('pointerdown',e=>{const card=e.target.closest('.node-selectable');if(!card||e.target.closest('button,select,option,input')||e.isPrimary===false||e.button>0)return;if(gesture)clearTimeout(gesture.timer);gesture={card,id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,long:false};const current=gesture;current.timer=setTimeout(()=>{if(gesture===current&&!current.moved&&card.isConnected){current.long=true;showNodeMenu(card);}},500);});
document.addEventListener('pointermove',e=>{if(!gesture||e.pointerId!==gesture.id)return;if(!gesture.card.isConnected){clearTimeout(gesture.timer);gesture=null;return;}const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;if(Math.abs(dx)>10||Math.abs(dy)>10){gesture.moved=true;clearTimeout(gesture.timer);}if(Math.abs(dx)>18&&Math.abs(dx)>Math.abs(dy)*1.4){suppressedNode=gesture.card.dataset.nodeId;suppressUntil=Date.now()+700;const kind=dx<0?'delete':'share';if(gesture.action!==kind){gesture.action=kind;revealNodeAction(gesture.card,kind);}const row=gesture.card.closest('.node-swipe-row');row.classList.add('dragging');const progress=Math.min(1,Math.max(0,(Math.abs(dx)-18)/54));row.style.setProperty('--action-progress',String(progress));row.style.setProperty('--swipe-offset',((dx<0?-76:76)*progress)+'px');gesture.revealed=true;}});
document.addEventListener('pointerup',e=>{if(!gesture||e.pointerId!==gesture.id)return;const g=gesture;gesture=null;clearTimeout(g.timer);const dx=e.clientX-g.x,dy=e.clientY-g.y;const row=g.card.closest('.node-swipe-row');if(!g.card.isConnected||!row)return;row.classList.remove('dragging');if(!g.long&&Math.abs(dx)>=36&&Math.abs(dx)>Math.abs(dy)*1.4){revealNodeAction(g.card,dx<0?'delete':'share');row.style.setProperty('--action-progress','1');}else if(g.revealed)hideNodeDelete();});
document.addEventListener('pointercancel',()=>{if(gesture){clearTimeout(gesture.timer);if(gesture.revealed)hideNodeDelete();}gesture=null;});
document.addEventListener('contextmenu',e=>{const card=e.target.closest('.node-selectable');if(card&&!e.target.closest('select,option')){e.preventDefault();if(gesture)clearTimeout(gesture.timer);showNodeMenu(card);}});
document.addEventListener('keydown',e=>{if(e.target.matches('.node-current')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();nodePicker();return;}const card=e.target.closest('.node-selectable');if(e.key==='Escape')hideNodeDelete();if(!card||e.target!==card)return;if(e.key==='Enter'||e.key===' '){e.preventDefault();void selectCard(card);}if(e.key==='Delete'){e.preventDefault();revealNodeDelete(card);}});

document.addEventListener('change',async e=>{const el=e.target;if(['language','theme'].includes(el.dataset.change)){try{await call('settings',{[el.dataset.change]:el.value});state=await call('state');render(true);}catch(error){notice(error.message);}return;}if(['preference','node-group'].includes(el.dataset.change)){try{el.disabled=true;await call(el.dataset.change==='preference'?'preference':'moveNodeGroup',{id:el.dataset.id,preference:el.value,groupId:el.value});}catch(error){notice(error.message);render(true);}finally{el.disabled=false;}}});
document.addEventListener('input',e=>{if(e.target.id==='search'){const value=e.target.value.toLowerCase();ZyxGroups.filter(document, value);}});
document.addEventListener('submit',async e=>{e.preventDefault();const f=e.target,data=Object.fromEntries(new FormData(f));const btn=f.querySelector('[type=submit]');btn.disabled=true;try{if(f.getAttribute('id')==='group-form'){await call('saveGroup',data);close();}else if(f.getAttribute('id')==='import-form')imported(await call('import',data));else if(f.getAttribute('id')==='subscription-form')imported(await call('subscription',data));else if(f.id==='batch-apps'){
 const items=f.selectedApps();
 if(!items.length)throw Error('请选择应用');
 await call('saveApp',{items,mode:data.mode,nodeId:data.nodeId||''});close();
}else if(f.id==='batch-sites'){
 const overwrite=!!data.overwrite;
 const {list}=batchSites(data.urls,overwrite);
 if(!list.length)throw Error('没有可保存的域名');
 await call('saveRule',{domains:list,mode:data.mode,overwrite});close();
}else if(f.getAttribute('id')==='app-form'){await call('saveApp',{...modalData,...data});close();}else if(f.getAttribute('id')==='rule-form'){data.domain=websiteHost(data.domain);await call('saveRule',data);close();}}catch(error){notice(error.message);}finally{btn.disabled=false;}});
$('#close').addEventListener('click',close);$('#header-add').addEventListener('click',()=>{if(page==='apps')appPicker().catch(e=>notice(e.message));else if(page==='subscriptions')subscriptionModal();else if(page==='rules')addSites();else if(page==='nodes')importModal();});
call('state').then(receiveState).catch(e=>notice(e.message));

ZyxGroupTransfer.init({state:()=>state,call,modal,notice,refresh:async()=>{state=await call('state');render();}});
ZyxGroupEditor.init({close:close,state:()=>state,call,modal,notice:notice,refresh:async()=>{state=await call('state');render();}});
let backdropDialog=null;
document.addEventListener('pointerdown',e=>{const d=e.target.closest('dialog');if(!d)return;const r=d.getBoundingClientRect();backdropDialog=e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)?d:null;},true);
document.addEventListener('click',e=>{const d=e.target.closest('dialog');if(!d||d!==backdropDialog)return;const r=d.getBoundingClientRect();backdropDialog=null;if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)return;e.preventDefault();e.stopImmediatePropagation();if(d.classList.contains('qr-dialog'))ZyxQr.stop();else close();},true);

ZyxNodeTests.init({state:()=>state,call,notice:notice,modal,close,render:refreshDelayViews});

document.addEventListener('input',e=>{if(e.target.id==='node-picker-search'){filterNodePicker();}});

document.addEventListener('submit',async e=>{const f=e.target;if(f.getAttribute('id')!=='local-port-form')return;e.preventDefault();e.stopImmediatePropagation();const b=f.querySelector('button');b.disabled=true;try{await call('settings',{localPort:Number(f.elements.port.value)});notice('本地代理端口已保存');state=await call('state');render(true);}catch(error){notice(error.message);}finally{b.disabled=false;}},true);

// Reconcile WebView UI after app background / lock-screen suspension without
// reconnecting the VPN or discarding an in-progress import form.
let uiSuspended=false;
function settlePage(){pageSwipe=null;suppressPageClickUntil=0;if(gesture){clearTimeout(gesture.timer);gesture=null;}suppressedNode='';suppressUntil=0;hideNodeDelete();backdropDialog=null;ZyxDialogMotion.recover();const content=$('#content');if(content.getAnimations)content.getAnimations().forEach(a=>a.cancel());content.style.removeProperty('transform');content.style.removeProperty('opacity');}
window.zyxSuspend=()=>{uiSuspended=true;settlePage();if(window.ZyxQr)ZyxQr.pause();};
window.zyxResume=()=>{settlePage();uiSuspended=false;const viewport=$('#page-viewport'),scroll=viewport.scrollTop;renderKey='';render(true);viewport.scrollTop=scroll;refreshNodePicker();ZyxI18n.apply();if(window.ZyxQr)ZyxQr.resume();};
document.addEventListener('visibilitychange',()=>{if(document.hidden)window.zyxSuspend();else window.zyxResume();});
window.addEventListener('pageshow',e=>{if(e.persisted||uiSuspended)window.zyxResume();});


ZyxBridge.init({state:()=>state,call,modal,close,notice,refresh:async()=>{state=await call('state');render(true);}});

ZyxGroupWorkflows.init({state:()=>state,call,refresh:async()=>{state=await call('state');render(true);},modal,close:close,notice:notice});

// Main-page swipes share the navigation transition. Node-row gestures retain priority.
let pageSwipe=null,suppressPageClickUntil=0;
const pageViewport=document.querySelector('#page-viewport');
function pageSwipeBlocked(target){return !!document.querySelector('dialog[open]')||!!target.closest('.node-selectable,.node-swipe-row,input,textarea,select,[contenteditable=true],.pick-list,.node-picker-list,.scroll-table,#toast,.batch-node-summary');}
pageViewport.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0||pageSwipeBlocked(e.target)||!Object.prototype.hasOwnProperty.call(labels,page)){pageSwipe=null;return;}pageSwipe={id:e.pointerId,x:e.clientX,y:e.clientY,started:performance.now(),horizontal:false};},{capture:true,passive:true});
pageViewport.addEventListener('pointermove',e=>{const g=pageSwipe;if(!g||g.id!==e.pointerId)return;const dx=e.clientX-g.x,dy=e.clientY-g.y;if(!g.horizontal&&Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)){pageSwipe=null;return;}if(Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)*1.5){g.horizontal=true;if(e.cancelable)e.preventDefault();try{pageViewport.setPointerCapture(e.pointerId);}catch(ignore){}}},{capture:true,passive:false});
pageViewport.addEventListener('pointerup',e=>{const g=pageSwipe;pageSwipe=null;if(!g||g.id!==e.pointerId||!g.horizontal)return;const dx=e.clientX-g.x,dy=e.clientY-g.y;if(Math.abs(dx)<Math.max(50,pageViewport.clientWidth*.12)||Math.abs(dy)>Math.abs(dx)*.65||performance.now()-g.started>2000)return;suppressPageClickUntil=performance.now()+400;if(e.cancelable)e.preventDefault();const order=Object.keys(labels),index=order.indexOf(page),next=index+(dx<0?1:-1);if(next>=0&&next<order.length)switchMainPage(order[next]);},{capture:true,passive:false});
pageViewport.addEventListener('pointercancel',()=>{pageSwipe=null;},true);
pageViewport.addEventListener('click',e=>{if(performance.now()<suppressPageClickUntil){e.preventDefault();e.stopImmediatePropagation();}},true);

window.addEventListener('resize',()=>requestAnimationFrame(syncNavIndicator));

window.ZyxUpdates?.init({call,modal,close:close,current:()=>state?.version,mobile:true});
