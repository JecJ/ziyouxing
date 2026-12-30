'use strict';
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={overview:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',nodes:'<rect x="3" y="3" width="18" height="7" rx="2"/><rect x="3" y="14" width="18" height="7" rx="2"/><path d="M7 6.5h.01M7 17.5h.01M12 7h5M12 18h5"/>',apps:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><path d="M14 17.5h7m-3.5-3.5v7"/>',rules:'<path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5"/>',subscriptions:'<path d="m12 3 10 5-10 5L2 8l10-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',settings:'<path d="m9 3-1 3-3 1-2 4 2 2v4l4 2 3-1 3 1 4-2v-4l2-2-2-4-3-1-1-3H9Z"/><circle cx="12" cy="11" r="3"/>'};
const pages={overview:['概览','你的网络，由你决定。'],nodes:['节点管理','订阅、自建和本地节点，统一管理。'],apps:['分流','按应用或网站选择连接方式。'],rules:['分流','按域名屏蔽网站，或指定直连、走代理。'],subscriptions:['订阅管理','集中管理节点来源，按需更新。'],settings:['设置','让自由行更适合你的使用习惯。']};
const themes={light:'浅色',dark:'深色',system:'跟随系统'};
const modes={smart:'智能分流',global:'全局代理',direct:'全部直连'};
const appModes={default:'跟随默认',smart:'智能分流',direct:'直连',proxy:'走代理'};
let S,page='overview',fingerprint='',toastTimer,modalData=null,series=[];
window.__errors=[];window.addEventListener('error',e=>window.__errors.push(e.message));
async function call(action,payload={}){const result=await window.zyx.invoke(action,payload);if(!result.ok)throw Error(result.error);return result.value;}
function toast(message,duration=10000){const el=$('#toast');el.textContent=message;if(el.matches(':popover-open'))el.hidePopover();el.showPopover();el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>{el.classList.remove('show');el.hidePopover();},duration);}
function actionButton(action,text,cls='',id=''){return `<button type="button" class="${cls}" data-action="${action}"${id?` data-id="${esc(id)}"`:''}>${text}</button>`;}
function nodeName(id){return S.nodes.find(n=>n.id===id)?.name||'未选择节点';}
function refreshHomePicker(){document.querySelectorAll('.home-picker-result').forEach(el=>{el.innerHTML=ZyxNodeTests.result(el.dataset.id);});}
function homeNodePicker(){modal('切换节点',`<input id="home-node-search" placeholder="搜索节点名称" aria-label="搜索节点名称"><div class="home-node-picker">${ZyxGroups.list(S).filter(g=>S.nodes.some(n=>ZyxGroups.nodeGroup(n)===g.id)).map(g=>`<details class="home-picker-group" ${S.nodes.some(n=>n.id===S.selected&&ZyxGroups.nodeGroup(n)===g.id)?'open':''}><summary>${esc(g.name)}<span>${S.nodes.filter(n=>ZyxGroups.nodeGroup(n)===g.id).length}</span></summary>${S.nodes.filter(n=>ZyxGroups.nodeGroup(n)===g.id).map(n=>`<div class="home-picker-row ${n.id===S.selected?'selected':''}" data-picker-name="${esc(n.name.toLowerCase())}"><button type="button" data-action="pickHomeNode" data-id="${esc(n.id)}" ${S.runtime.busy?'disabled':''}><span>${esc(n.name)}</span>${n.id===S.selected?'<b>✓</b>':''}</button><span class="home-picker-result" data-id="${esc(n.id)}">${ZyxNodeTests.result(n.id)}</span>${actionButton('ntDelay','测延迟','small',n.id)}</div>`).join('')}</details>`).join('')||'<p class="muted">还没有节点，请先导入。</p>'}</div>`);}
function byte(v){if(v<1024)return Math.round(v)+' B';if(v<1048576)return (v/1024).toFixed(1)+' KB';if(v<1073741824)return (v/1048576).toFixed(1)+' MB';return (v/1073741824).toFixed(2)+' GB';}
function options(map,value){return Object.entries(map).map(([k,v])=>`<option value="${esc(k)}"${value===k?' selected':''}>${esc(v)}</option>`).join('');}
function nodeOptions(value,defaultText='默认节点'){return `<option value="">${defaultText}</option>`+S.nodes.map(n=>`<option value="${n.id}"${value===n.id?' selected':''}>${esc(n.name)}</option>`).join('');}
function exitInfoView(info){if(!info||info.pending)return '<span class="exit-location muted tiny">节点出口 · 查询中…</span>';if(info.error)return '<span class="exit-location muted tiny">节点出口 · 暂未获取</span>';const code=/^[A-Z]{2}$/.test(info.countryCode)?info.countryCode.toLowerCase():'';return `<span class="exit-location" title="${esc(info.country)}"><img src="flags/${code}.svg" alt="${esc(info.countryCode)}"><span>${esc(info.ip)}</span></span>`;}
function connected(){return S.runtime.status==='connected';}
function connectButton(){return actionButton(connected()?'disconnect':'connect',S.runtime.busy?'处理中…':connected()?'断开连接':'连接网络',connected()?'':'primary');}
function modeBar(){return `<div class="card mode-bar"><strong class="tiny">默认模式</strong><div class="segmented">${Object.entries(modes).map(([k,v])=>`<button data-action="mode" data-id="${k}" class="${S.settings.mode===k?'active':''}">${v}</button>`).join('')}</div><div class="tun"><span>TUN 模式</span><button aria-label="切换 TUN 模式" data-action="tun" class="switch ${S.settings.tun?'on':''}" aria-pressed="${S.settings.tun}"></button><span class="badge neutral">管理员权限</span></div></div>`;}
function switchPage(next){if(next===page)return;const order=Object.keys(pages),direction=order.indexOf(next)>order.indexOf(page)?1:-1;page=next;render(true);const view=$('#content');if(view.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){view.getAnimations().forEach(a=>a.cancel());view.animate([{opacity:.45,transform:'translateY('+direction*10+'px) scale(.992)'},{opacity:1,transform:'translateY(0) scale(1)'}],{duration:240,easing:'cubic-bezier(.2,.7,.2,1)'});}}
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
    panel.classList.toggle('folded', closed);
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
function render(force=false){if(window.ZyxNodeDragging)return;
  if(S)ZyxI18n.set(S.settings.language);
  if(!S)return;refreshHomePicker();document.body.dataset.view=page;document.documentElement.dataset.theme=S.dark?'dark':'light';
  $('.core-status small').textContent='v'+S.version;
  ZyxQuickPreferences.sync(S);
  $('#nav').innerHTML=Object.entries(pages).filter(([key])=>key!=="rules").map(([k,v])=>`<button data-page="${k}" class="${(page==='rules'?'apps':page)===k?'active':''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${icons[k]}</svg>${v[0]}</button>`).join('');
  $('#page-title').textContent=pages[page][0];$('#page-subtitle').textContent=pages[page][1];
  const r=S.runtime;$('#core-dot').className='dot'+(connected()?' green':'');$('#core-text').textContent=connected()?'内核运行中':r.busy?'内核处理中':'内核未启动';
  $('#status-bar').innerHTML=`<div class="status-label ${connected()?'connected':''}"><span class="dot ${connected()?'green':''}"></span>${connected()?'已连接':r.busy?'连接处理中':'未连接'}</div><div class="status-field"><span>当前节点</span><strong>${esc(nodeName(S.selected))}</strong></div><div class="status-field"><span>内核</span><strong>${connected()?esc(({singbox:'sing-box',xray:'Xray',mihomo:'Mihomo'})[r.mapping[S.selected]?.engine]||'自动选择'):'自动选择'}</strong></div><div class="status-field"><span>延迟</span><strong>${connected()?r.delay+' ms':'—'}</strong></div>${connected()?exitInfoView(r.exitInfo):''}${connectButton()}`;
  $('#status-bar button').disabled=r.busy;
  $('#footer-hint').textContent=connected()?`本地代理 127.0.0.1:${r.ports.mixed}`:'Mihomo + Xray + sing-box';
  const key=JSON.stringify({page,nodes:S.nodes,selected:S.selected,apps:S.apps,rules:S.rules,subscriptions:S.subscriptions,settings:S.settings,groups:S.groups,expandedGroups:S.expandedGroups});
  if(!force&&key===fingerprint&&page!=='overview')return;fingerprint=key;
  $('#header-actions').innerHTML=page==='nodes'?actionButton('scanQr','扫码导入')+actionButton('import','＋ 导入节点','primary'):page==='apps'?actionButton('addApp','＋ 多选应用','primary'):page==='subscriptions'?actionButton('addSubscription','＋ 添加订阅','primary'):page==='rules'?'<button type="button" class="site-back" data-page="apps">← 返回应用分流</button>'+actionButton('addRule','＋ 批量添加','primary'):page==='overview'?actionButton('goNodes','管理节点'):'';
  $('#content').innerHTML=({overview:overview,nodes:nodesPage,apps:appsPage,rules:rulesPage,subscriptions:subscriptionsPage,settings:settingsPage}[page])();mountRouteTabs(page,S);ZyxGroupWorkflows.sync();ZyxSlidingChoices.sync();
}
function overview(){const t=S.runtime.transfer;series.push(t.down);series=series.slice(-24);const max=Math.max(1,...series),values=Array(24-series.length).fill(0).concat(series),line=values.map((v,i)=>`${i*400/23},${105-v/max*87}`).join(' ');
return `${S.runtime.lastError?`<div class="danger-note">${esc(S.runtime.lastError)}</div>`:''}
<section class="glass-hero"><img class="glass-orbit" src="network-orbit.svg" alt=""><div class="glass-hero-copy"><div class="glass-kicker">YOUR NETWORK, YOUR WAY</div><span class="badge ${connected()?'green':''}"><span class="dot ${connected()?'green':''}"></span>${connected()?'已连接':S.runtime.busy?'连接处理中':'未连接'}</span><h2>${connected()?'自由连接，已就绪':'让每一次连接，<br>自由抵达。'}</h2><p>三内核协同 · 智能分流 · 你的网络，由你决定。</p>${connected()?exitInfoView(S.runtime.exitInfo):''}<div class="hero-actions">${connectButton()}${actionButton('import','导入节点','hero-link')}</div></div><button class="glass-connection" data-action="openNodePicker"><span>当前节点 · 切换节点 ▾</span><strong>${esc(nodeName(S.selected))}</strong></button></section>
<div class="glass-metrics"><div class="card glass-metric"><span class="metric-symbol">↓</span><div><span class="muted">当前下载</span><div class="metric">${byte(t.down)}<small>/s</small></div></div></div><div class="card glass-metric"><span class="metric-symbol mint">↑</span><div><span class="muted">当前上传</span><div class="metric">${byte(t.up)}<small>/s</small></div></div></div><div class="card glass-metric"><span class="metric-symbol lilac">⌁</span><div><span class="muted">连接延迟</span><div class="metric">${connected()&&Number.isFinite(S.runtime.delay)?S.runtime.delay:'—'}<small>ms</small></div></div></div><div class="card glass-metric"><span class="metric-symbol gold">⊞</span><div><span class="muted">可用节点</span><div class="metric">${S.nodes.length}<small>个</small></div></div></div></div>
${modeBar()}<div class="glass-grid"><div class="card"><div class="card-title"><h2>实时网络流量</h2><span class="badge neutral">当前会话</span></div><div class="chart-total">${byte(t.downloadTotal)} <small>累计下载</small></div><svg class="glass-chart" viewBox="0 0 400 120" preserveAspectRatio="none" aria-label="当前下载速度变化"><defs><linearGradient id="traffic-fill" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#83bce8" stop-opacity=".48"/><stop offset="1" stop-color="#83bce8" stop-opacity="0"/></linearGradient></defs><path d="M0 28H400M0 66H400M0 105H400" stroke="currentColor" opacity=".09"/><polygon points="0,115 ${line} 400,115" fill="url(#traffic-fill)"/><polyline points="${line}" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/></svg><div class="chart-labels"><span>最近 24 次采样</span><span>实时更新</span></div></div><div class="card"><div class="card-title"><h2>连接状态</h2><span class="badge green">本地管理</span></div><div class="glass-health-row"><span class="glass-health-ring">◎</span><div><strong>代理内核</strong><small>${connected()?esc(S.runtime.mapping[S.selected]?.engine==='xray'?'Xray':'Mihomo'):'三内核 · 自动选择'}</small></div><span class="badge ${connected()?'green':'neutral'}">${connected()?'运行中':'待连接'}</span></div><div class="glass-health-row"><div><strong>默认连接模式</strong><small>${modes[S.settings.mode]}</small></div><span class="badge">${S.settings.tun?'TUN':'系统代理'}</span></div><div class="glass-health-row"><span class="glass-health-ring">⊞</span><div><strong>应用分流</strong><small>${S.apps.length} 条应用规则 · ${S.rules.length} 条域名规则</small></div></div></div></div><div class="grid two"><div class="card"><h2>连接路径</h2><div class="route-line"><div class="route-point">你的应用<small>系统代理 / TUN</small></div><span class="route-arrow">→</span><div class="route-point">${modes[S.settings.mode]}<small>路由规则</small></div><span class="route-arrow">→</span><div class="route-point">自由连接<small>${connected()?'已验证连接':'等待连接'}</small></div></div></div><div class="card"><div class="card-title"><h2>运行记录</h2><span class="badge neutral">本次会话</span></div>${logList()}</div></div>`;
}
function logList(){return `<div class="logs">${S.runtime.logs.length?S.runtime.logs.slice(-12).reverse().map(l=>`<div class="log-row"><time>${new Date(l.time).toLocaleTimeString('zh-CN')}</time><span>${esc(l.message)}</span></div>`).join(''):'<p class="muted">暂无运行记录。连接后会显示实际事件。</p>'}</div>`;}
function nodeRows(list){return `<div class="scroll-table"><table class="nt-table"><thead><tr><th>节点</th><th>协议 / 来源</th><th>分组</th><th>内核偏好</th><th class="nt-result-column">测试结果</th><th class="nt-action-column">操作</th></tr></thead><tbody>${list.map(n=>`<tr data-search="${esc((n.name+n.type+n.source).toLowerCase())}"><td><div class="title-line"><span class="dot ${n.id===S.selected?'green':''}"></span><strong class="node-name">${esc(n.name)}</strong></div>${n.id===S.selected?'<div class="subtext">当前所选节点</div>':''}${ZyxBridge.summary(S,n)}</td><td><span class="badge">${esc(n.type.toUpperCase())}</span><div class="subtext" data-user-text>${esc(n.source)}</div></td><td><select data-change="node-group" data-id="${n.id}" aria-label="节点分组">${ZyxGroups.options(S,n.groupId||'')}</select></td><td>${n.bridgeNodeId?'<span class="badge">桥接出口</span>':`<select data-change="preference" data-id="${n.id}"><option value="auto"${n.preference==='auto'?' selected':''}>自动选择</option>${n.supportsMihomo?`<option value="mihomo"${n.preference==='mihomo'?' selected':''}>Mihomo</option>`:''}${n.supportsSingbox?`<option value="singbox"${n.preference==='singbox'?' selected':''}>sing-box</option>`:''}${n.supportsXray?`<option value="xray"${n.preference==='xray'?' selected':''}>Xray</option>`:''}</select>`}</td><td class="nt-result-column">${ZyxNodeTests.result(n.id)}</td><td class="nt-action-column"><div class="row-actions">${actionButton('selectNode',n.id===S.selected?'已选择':'选择','small',n.id)}${ZyxBridge.button(n)}${ZyxNodeTests.buttons(n.id)}${actionButton('shareNode','分享','small',n.id)}${actionButton('geRename','重命名','small',n.id)}${actionButton('deleteNode','删除','small danger',n.id)}</div></td></tr>`).join('')}</tbody></table></div>`;}
function nodesPage(){return `<div class="card"><div class="card-title"><div class="title-line"><h2>节点分组</h2><span class="badge neutral">${S.nodes.length}</span></div><input class="search" id="search" placeholder="搜索所有分组中的节点"></div><div class="node-toolbar">${ZyxGroups.tools()}${ZyxNodeTests.tools()}</div>${S.nodes.length||ZyxGroups.list(S).length>1?ZyxGroups.render(S,nodeRows):empty('','还没有节点','导入订阅、粘贴链接、扫码或选择本地文件。',actionButton('import','导入节点','primary')+actionButton('scanQr','扫码导入'))}<div class="hint">ⓘ 每个订阅自动分组，点击标题展开或收起；自建分组可以重命名、移入节点。分组调整不影响当前连接。</div></div>`;}
function appsPage(){return `${modeBar()}<div class="card"><div class="card-title"><div class="title-line"><h2>应用规则</h2><span class="badge neutral">${S.apps.length}</span></div><input class="search" id="search" placeholder="搜索应用"></div>${S.apps.length?`<div class="scroll-table"><table><thead><tr><th>应用</th><th>连接方式</th><th>指定节点</th><th>状态 / 操作</th></tr></thead><tbody>${S.apps.map(a=>`<tr data-search="${esc((a.name+a.process).toLowerCase())}"><td><div class="app-name"><span class="app-icon">${esc(a.name.slice(0,1).toUpperCase())}</span><div><strong>${esc(a.name)}</strong><div class="subtext" title="${esc(a.path)}">${esc(a.process)}</div></div></div></td><td><select data-change="app-mode" data-id="${a.id}">${options(appModes,a.mode)}</select></td><td><select data-change="app-node" data-id="${a.id}"${['direct','default'].includes(a.mode)?' disabled':''}>${nodeOptions(a.nodeId)}</select></td><td><div class="row-actions"><span class="badge ${connected()&&S.settings.tun?'green':'neutral'}">${connected()&&S.settings.tun?'已加载':S.settings.tun?'待连接':'建议开启 TUN'}</span>${actionButton('deleteApp','删除','small danger',a.id)}</div></td></tr>`).join('')}</tbody></table></div>`:empty('⊞','按应用，选择自己的路线','可以选择正在运行的应用，或手动添加 EXE。',actionButton('addApp','＋ 多选应用','primary'))}<div class="hint">ⓘ 网站规则优先于应用规则。应用智能分流仍会让国内直连、国外走指定节点。保存后自动应用新规则。</div>${!S.settings.tun?'<div class="notice">要覆盖未使用系统代理的应用，请开启 TUN 模式。部分软件使用后台进程联网，需要另行添加相关 EXE。</div>':''}</div>`;}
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
 ${formActions()}</form>`);
 const input=$('#site-url'),preview=$('#site-preview');
 function update(){
  if(!input.value.trim()){preview.textContent='匹配该域名及其子域名，忽略端口、路径和参数。';return}
  try{preview.textContent='生效范围：'+websiteHost(input.value)+' 及其子域名'}catch(e){preview.textContent=e.message}
 }
 input.addEventListener('input',update);update();
}
function rulesPage(){
 return `<div class="card"><div class="card-title"><h2>网站规则</h2><span class="badge neutral">${S.rules.length} 条</span></div>
 <p class="muted tiny">规则覆盖域名及其子域名。优先匹配更具体的子域名，再按应用和默认模式分流。仅对自由行接管的流量生效。</p>
 ${S.rules.length?`<table><thead><tr><th>域名</th><th>处理方式</th><th>操作</th></tr></thead><tbody>${S.rules.map(r=>`<tr><td class="site-host">${esc(r.domain)}</td><td>${siteModes[r.mode]}</td><td><div class="site-actions">${actionButton('editRule','编辑','small',r.id)}${actionButton('deleteRule','删除','small danger',r.id)}</div></td></tr>`).join('')}</tbody></table>`:empty('≡','还没有网站规则','粘贴网址即可添加，默认屏蔽。',actionButton('addRule','＋ 批量添加','primary'))}</div>`;
}
function subscriptionsPage(){return `<div class="card"><div class="card-title"><h2>我的订阅</h2><span class="muted tiny">地址加密保存在此电脑</span></div>${S.subscriptions.length?S.subscriptions.map(s=>`<div class="setting-row"><div><h3 data-user-text>${esc(s.name)}</h3><p>${s.count} 个节点 · 更新于 ${new Date(s.updatedAt).toLocaleString('zh-CN')}</p></div><div class="row-actions">${actionButton('shareSubscription','分享','small',s.id)}${actionButton('updateSubscription','更新','small',s.id)}${actionButton('deleteSubscription','删除','small danger',s.id)}</div></div>`).join(''):empty('↻','添加你的第一个订阅','支持常见 Clash YAML、节点 URI 列表和 Base64 内容。',actionButton('addSubscription','＋ 添加订阅','primary'))}<div class="hint">ⓘ 更新前会下载并检查内容；不会执行订阅内的脚本、远程规则或控制端口设置。首版采用手动更新。</div></div>`;}
function settingsPage(){return `<div class="card connection-settings"><h2>连接与启动</h2><form id="local-port-form" class="local-port-form setting-row"><div><h3>本地代理端口</h3><p>仅监听 127.0.0.1；连接中修改会重新连接。</p></div><div class="local-port-controls"><input type="number" name="port" min="1024" max="65535" step="1" value="${S.settings.localPort||57700}" required aria-label="本地代理端口"><button type="submit">保存</button></div></form>${settingToggle('systemProxy','系统代理','连接成功后设置 Windows 代理，断开和退出时恢复原设置。')}${settingToggle('tun','TUN 模式','接管更多应用的流量，并支持按应用分流。需要管理员权限。')}${settingToggle('closeToTray','关闭窗口时最小化到托盘','可以从系统托盘打开窗口或完全退出。')}${settingToggle('startAtLogin','开机启动','登录 Windows 后启动，并恢复退出前的连接开关状态。')}${settingToggle('silentStart','静默启动','启动后只显示系统托盘图标，不弹出主窗口。')}<div class="setting-row"><div><h3>管理员权限</h3><p>使用 TUN 时可以重启为管理员；Windows 将显示授权窗口。</p></div>${actionButton('relaunchAdmin','以管理员重启','small')}</div></div>
  <div class="card"><div class="about-logo"><img src="../assets/logo.svg" alt=""><div><h2>自由行 <span class="badge">蓝光版 ${esc(S.version)}</span></h2><p class="muted tiny">Mihomo + Xray + sing-box 三内核 · Windows x64</p></div></div><div class="notice">自动选择根据配置兼容性和实际探测结果决定。探测超时会保留连接，内核意外退出时会尝试恢复。</div><p class="muted tiny">此版本尚需真实网络和多台电脑验收。节点资料使用 Windows 用户凭据加密保存；运行时内核配置短暂写入本地，断开后清理。内核许可和对应源码随安装包提供。</p><div class="row-actions">${actionButton('quit','退出自由行','small')}</div></div>`;}
function settingToggle(key,title,description){return `<div class="setting-row"><div><h3>${title}</h3><p>${description}</p></div><button data-action="settingToggle" data-id="${key}" class="switch ${S.settings[key]?'on':''}" aria-label="${title}" aria-pressed="${S.settings[key]}"></button></div>`;}
function empty(symbol,title,description,buttons){return `<div class="empty">${symbol ? `<div class="empty-symbol">${symbol}</div>` : ''}<h2>${title}</h2><p>${description}</p><div class="buttons">${buttons}</div></div>`;}
function modal(title,html){$('#modal-title').textContent=title;$('#modal-content').innerHTML=html;if(!$('#modal').open)$('#modal').showModal();}
function closeModal(){$('#modal').close();modalData=null;}
function formActions(label='保存'){return `<div class="modal-actions"><button type="button" data-action="cancel">取消</button><button type="submit" class="primary">${label}</button></div>`;}
function importModal(text=''){modal('导入节点',`<form id="import-form"><div class="field"><label>来源名称</label><input name="name" placeholder="例如：我的自建节点" maxlength="80"></div><div class="field"><label>分组</label><select name="groupId">${ZyxGroups.options(S,'')}</select></div><div class="field"><label>节点链接或配置内容</label><textarea name="text" placeholder="粘贴节点链接或配置内容" required spellcheck="false">${esc(text)}</textarea></div><div class="row-actions">${actionButton('scanQr','扫码导入','small')}${actionButton('importFile','选择本地文件','small')+ZyxBridge.addButton()}${actionButton('subscriptionModal','改用订阅地址','small')}</div>${formActions('导入')}</form>`);if(text)ZyxGroupWorkflows.preview(document.querySelector('#import-form'));}
function subscriptionModal(url='',name=''){modal('添加订阅',`<form id="subscription-form"><div class="field"><label>机场 / 订阅名称（可留空）</label><input name="name" value="${esc(name)}" placeholder="留空自动识别机场名称" maxlength="80"></div><div class="field"><label>订阅地址</label><input name="url" value="${esc(url)}" type="url" placeholder="https://…" required><small>将自动创建同名分组。优先识别订阅提供的机场名称，无法识别时使用域名。</small></div>${formActions('下载并导入')}</form>`);}
async function appModal(){
 modal('选择应用','<p class="muted">正在读取应用…</p>');
 const byKey=new Map(),chosen=new Set(),existing=new Set();
 const key=app=>app.path.toLowerCase();
 function merge(items,select){
   for(const app of items){
     const id=key(app);
     if(!byKey.has(id))byKey.set(id,app);
     if(select)chosen.add(id);
   }
 }
 merge(S.apps,false);
 for(const id of byKey.keys())existing.add(id);
 try{merge(await call('runningApps'),false)}catch(e){toast(e.message)}
 if(!$('#modal').open)return;
 modal('选择应用 · 可多选',`<form id="batch-apps">
   <input type="search" id="batch-search" placeholder="搜索应用" autocomplete="off">
   <div class="batch-tools"><label><input type="checkbox" id="batch-all">全选当前结果</label><span id="batch-count" aria-live="polite"></span></div>
   <div class="batch-list"></div>
   <button type="button" id="batch-files">选择 EXE 文件（可多选）</button>
   <div class="field"><label>统一连接方式</label><select name="mode">${options(appModes,'proxy')}</select></div>
   <div class="field"><label>代理节点</label><select name="nodeId">${nodeOptions(null)}</select></div>
   ${formActions('应用设置')}</form>`);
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
 $('#batch-files').onclick=async()=>{
   try{
     const files=await call('chooseApp');
     if(files?.length){merge(files,true);search.value='';renderList()}
   }catch(e){toast(e.message)}
 };
 renderList();
}
function batchSites(raw,overwrite){
 const existing=new Set(S.rules.map(r=>r.domain.toLowerCase()));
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
 ${formActions('应用设置')}</form>`);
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
async function imported(result){if(!result)return;closeModal();toast(`已导入 ${result.count} 个节点`+(result.warnings?.length?'\n'+result.warnings.join('\n'):''));await refresh();}
async function refresh(){S=await call('state');render();}
document.addEventListener('click',async e=>{
  const nav=e.target.closest('[data-page]');if(nav){switchPage(nav.dataset.page);return;}
  const el=e.target.closest('[data-action]');if(!el)return;const a=el.dataset.action,id=el.dataset.id;
  try{
    if(a==='cancel'){closeModal();return;}

    if(a==='scanQr'){if($('#modal').open)closeModal();ZyxQr.open({onResult:r=>ZyxShare.route(r,{node:importModal,subscription:subscriptionModal,modal}),onError:toast});return;}
    if(a==='manageGroups'){modal('管理分组',ZyxGroups.manage(S));return;}
    if(a==='newGroup'||a==='editGroup'){modal(a==='newGroup'?'新建分组':'重命名分组',ZyxGroups.form(S,a==='editGroup'?id:null));return;}
    if(a==='toggleGroup'||a==='collapseGroups'||a==='expandGroups'){let ids=ZyxGroups.expanded(S);if(a==='collapseGroups')ids=[];else if(a==='expandGroups')ids=ZyxGroups.list(S).map(g=>g.id);else ids=ids.includes(id)?ids.filter(x=>x!==id):ids.concat(id);await call('groupExpansion',{ids});await refresh();return;}
    if(a==='deleteGroup'){modalData={action:a,id};modal('删除分组',`<p class="muted">只移除分组，保留节点。节点将回到原订阅分组或未分组。</p><div class="modal-actions">${actionButton('cancel','取消')}${actionButton('confirmDelete','删除分组','danger')}</div>`);return;}

    if(a==='import'){importModal();return;}
    if(a==='importFile'){await imported(await call('importFile',{groupId:document.querySelector('#import-form [name=groupId]')?.value||''}));return;}
    if(a==='addSubscription'||a==='subscriptionModal'){if($('#modal').open)closeModal();subscriptionModal();return;}
    if(a==='addApp'){await appModal();return;}
    if(a==='openNodePicker'){homeNodePicker();return;}if(a==='pickHomeNode'){el.disabled=true;await call('selectNode',{id});await refresh();closeModal();return;}if(a==='goNodes'){switchPage('nodes');return;}
    if(a==='addRule'||a==='editRule'){siteDialog(a==='editRule'?S.rules.find(r=>r.id===id):null);return;}
    el.disabled=true;
    if(a==='theme')await call('settings',{theme:id});
    else if(a==='mode')await call('settings',{mode:id});
    else if(a==='tun')await call('settings',{tun:!S.settings.tun});
    else if(a==='settingToggle')await call('settings',{[id]:!S.settings[id]});
    else if(a==='testNode'){const r=await call(a,{id});toast(`连接延迟 ${r.delay} ms`);}
    else if(a==='updateSubscription')await imported(await call(a,{id}));
    else if(a.startsWith('delete')){modal('确认删除',`<p class="muted">删除此项后不能直接撤销。当前连接会先断开。</p><div class="modal-actions">${actionButton('cancel','取消')}${actionButton('confirmDelete','删除','danger',id)}</div>`);modalData={action:a,id};return;}
    else if(a==='confirmDelete'){await call(modalData.action,{id:modalData.id});closeModal();}
    else if(['connect','disconnect','selectNode','relaunchAdmin','quit'].includes(a)){if(a==='connect'&&!S.nodes.length){importModal();return;}await call(a,{id});}
    await refresh();
  }catch(error){toast(error.message);}finally{el.disabled=false;}
});
document.addEventListener('change',async e=>{const el=e.target;const type=el.dataset.change;if(!type)return;try{el.disabled=true;if(['language','theme'].includes(type))await call('settings',{[type]:el.value});else if(type==='node-group')await call('moveNodeGroup',{id:el.dataset.id,groupId:el.value});else if(type==='preference')await call('nodePreference',{id:el.dataset.id,preference:el.value});else{const app=S.apps.find(a=>a.id===el.dataset.id);await call('saveApp',{...app,...(type==='app-mode'?{mode:el.value}:{nodeId:el.value||null})});}await refresh();}catch(error){toast(error.message);render(true);}finally{el.disabled=false;}});
document.addEventListener('input',e=>{if(e.target.id==='search'){const term=e.target.value.toLowerCase();ZyxGroups.filter($('#content'),term);}});
document.addEventListener('submit',async e=>{e.preventDefault();const form=e.target,data=Object.fromEntries(new FormData(form));const submit=form.querySelector('[type=submit]');if(submit)submit.disabled=true;try{if(form.getAttribute('id')==='group-form'){await call('saveGroup',data);closeModal();await refresh();}else if(form.getAttribute('id')==='import-form')await imported(await call('importText',data));else if(form.getAttribute('id')==='subscription-form')await imported(await call('addSubscription',data));else if(form.id==='batch-apps'){
 const items=form.selectedApps();
 if(!items.length)throw Error('请选择应用');
 await call('saveApp',{items,mode:data.mode,nodeId:data.nodeId||''});closeModal();await refresh();
}else if(form.id==='batch-sites'){
 const overwrite=!!data.overwrite;
 const {list}=batchSites(data.urls,overwrite);
 if(!list.length)throw Error('没有可保存的域名');
 await call('saveRule',{domains:list,mode:data.mode,overwrite});closeModal();await refresh();
}else if(form.getAttribute('id')==='app-form'){await call('saveApp',{...modalData,...data});closeModal();await refresh();}else if(form.getAttribute('id')==='rule-form'){data.domain=websiteHost(data.domain);await call('saveRule',data);closeModal();await refresh();}}catch(error){toast(error.message);}finally{if(submit)submit.disabled=false;}});
$('#modal-close').addEventListener('click',closeModal);$('#modal').addEventListener('cancel',()=>modalData=null);

window.zyx.subscribe(data=>{S=data;render();});
refresh().catch(e=>toast(e.message));

ZyxGroupEditor.init({close:closeModal,state:()=>S,call,modal,notice:toast,refresh:refresh});
let backdropDialog=null;
document.addEventListener('pointerdown',e=>{const d=e.target.closest('dialog');if(!d)return;const r=d.getBoundingClientRect();backdropDialog=e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)?d:null;},true);
document.addEventListener('click',e=>{const d=e.target.closest('dialog');if(!d||d!==backdropDialog)return;const r=d.getBoundingClientRect();backdropDialog=null;if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)return;e.preventDefault();e.stopImmediatePropagation();if(d.id==='modal'&&d.querySelector('#import-form'))return;if(d.classList.contains('qr-dialog'))ZyxQr.stop();else closeModal();},true);

ZyxNodeTests.init({state:()=>S,call,notice:toast,render:()=>render(true)});

document.addEventListener('submit',async e=>{const f=e.target;if(f.getAttribute('id')!=='local-port-form')return;e.preventDefault();e.stopImmediatePropagation();const b=f.querySelector('button');b.disabled=true;try{await call('settings',{localPort:Number(f.elements.port.value)});toast('本地代理端口已保存');await refresh();}catch(error){toast(error.message);}finally{b.disabled=false;}},true);

ZyxBridge.init({state:()=>S,call,modal,close:closeModal,notice:toast,refresh});

ZyxQuickPreferences.init({state:()=>S,call,refresh,notice:toast});

ZyxGroupWorkflows.init({state:()=>S,call,refresh:refresh,modal,close:closeModal,notice:toast});

document.addEventListener('input',e=>{if(e.target.id!=='home-node-search')return;const q=e.target.value.trim().toLowerCase();document.querySelectorAll('.home-picker-group').forEach(group=>{let count=0;group.querySelectorAll('.home-picker-row').forEach(row=>{row.hidden=!!q&&!row.dataset.pickerName.includes(q);if(!row.hidden)count++;});group.hidden=!count;if(q&&count)group.open=true;});});

ZyxProfileShare.init({call,modal,notice:toast});
