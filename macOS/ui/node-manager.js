(function(root){
  'use strict';
  let host,menu,anchor,anchorRect,savedSearch,previousGroups;
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const engines={auto:'自动选择',mihomo:'Mihomo',singbox:'sing-box',xray:'Xray'};
  const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  const paths={
    plus:'M12 5v14M5 12h14',
    speed:'M2.8 18a10 10 0 1 1 18.4 0H2.8ZM12 13l5-5M5.5 11l1 .5M12 5v1.5',
    stop:'M6 5h12a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z',
    search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
    more:'M5 12h.1M12 12h.1M19 12h.1',tick:'m5 12 4 4 10-10',
    folder:'M3 7V6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Zm0 3h18',
    tools:'M4 7h6m5 0h5M4 17h3m5 0h8M15 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM12 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
    edit:'m4 15 11-11a2 2 0 0 1 3 0l2 2a2 2 0 0 1 0 3L9 20l-6 1Zm10-10 5 5',
    cpu:'M5 5h14v14H5ZM9 9h6v6H9ZM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
    bridge:'M10 14l4-4m-2-3 2-2a4 4 0 0 1 6 6l-2 2M6 11l-2 2a4 4 0 0 0 6 6l2-2',
    sort:'M7 4v16m-4-4 4 4 4-4m6 4V4m-4 4 4-4 4 4',
    trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
    share:'M4 11v9h16v-9M12 15V3m-5 5 5-5 5 5',
    scan:'M3 8V3h5m8 0h5v5m0 8v5h-5M3 16v5h5M4 12h16',
    batch:'M8 5h13M8 12h13M8 19h13M2 5l1.5 1.5L6 3M2 12l1.5 1.5L6 10M2 19l1.5 1.5L6 17',
    expand:'m7 8 5-5 5 5M7 16l5 5 5-5',collapse:'m7 4 5 5 5-5M7 20l5-5 5 5',
    globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2c-5 5-5 15 0 20 5-5 5-15 0-20Z',
    grip:'M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01',
    download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5'
  };
  const icon=(k,size=18)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(k==='more'||k==='grip'?3.5:1.75)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>';
  function button(attr,key,title,cls='',label=''){
    return '<button type="button" '+attr+' class="nd-btn '+cls+'" title="'+esc(title)+'" aria-label="'+esc(title)+'">'+(key?icon(key):'')+label+'</button>';
  }
  function trigger(kind,id,title,key='more'){
    return button('data-nd-menu="'+kind+'" data-id="'+esc(id)+'" aria-haspopup="menu" aria-expanded="false"',key,title,'nd-icon nd-'+kind);
  }
  function header(s){
    const running=ZyxNodeTests.isRunning();
    return (running?button('data-action="ntCancel"','stop','停止测试','nd-stop','停止测试')
      :button('data-action="ntAllDelay"'+(s.nodes.length?'':' disabled'),'speed','全部测延迟','','全部测延迟'))+
      trigger('tools','','更多操作','tools')+button('data-nd-menu="add" aria-haspopup="menu" aria-expanded="false"','plus','导入节点','nd-add primary','导入节点');
  }
  // Only use explicit flags in node names or the current exit information. Never look up a node remotely.
  function emblem(s,n){
    let code=n.id===s.selected&&s.runtime.status==='connected'?s.runtime.exitInfo?.countryCode:'';
    const flag=String(n.name).match(/[\u{1F1E6}-\u{1F1FF}]{2}/u);
    if(!code&&flag)code=Array.from(flag[0],c=>String.fromCharCode(c.codePointAt(0)-0x1f1e6+65)).join('');
    return '<span class="nd-emblem" aria-hidden="true">'+icon('globe',21)+(/^[A-Z]{2}$/.test(code)?'<img src="flags/'+code.toLowerCase()+'.svg" alt="">':'')+'</span>';
  }
  function engine(n,s){
    if(n.bridgeNodeId)return '桥接出口';
    const actual=s.runtime.status==='connected'&&s.runtime.mapping?.[n.id]?.engine;
    return engines[actual]||engines[n.preference]||engines.auto;
  }
  function row(s,n,group){
    const id=esc(n.id),selected=s.selected===n.id,source=n.source||'',kind=String(n.type||'').toUpperCase();
    const showSource=source&&source!==group.name&&source!==n.name;
    const attr=' data-id="'+id+'"',search=esc((n.name+n.type+n.source).toLowerCase());
    const drag=button('data-node-drag="'+id+'"','grip','拖动排序','node-drag-handle');
    const select=selected?'<span class="nd-active">'+icon('tick',16)+'当前</span>':button('data-action="selectNode"'+attr+(s.runtime.busy?' disabled':''),'','切换','nd-change','切换');
    const test=button('data-action="ntDelay"'+attr+(ZyxNodeTests.isRunning()?' disabled':''),'speed','测延迟','nd-icon');
    return '<div class="nd-item node-selectable'+(selected?' nd-selected':'')+'" data-search="'+search+'" data-node-id="'+id+'">'+
      '<div class="nd-name title-line">'+drag+emblem(s,n)+'<div class="nd-copy"><strong data-user-text>'+esc(n.name)+'</strong>'+
      '<small data-user-text title="'+esc(source)+'">'+esc(kind)+(showSource?' · '+esc(source):'')+'</small>'+ZyxBridge.summary(s,n)+'</div></div>'+
      '<span class="nd-engine">'+engine(n,s)+'</span><div class="nd-latency">'+ZyxNodeTests.result(n.id)+'</div>'+
      '<div class="nd-actions">'+select+test+trigger('more',n.id,'节点操作')+'</div></div>';
  }
  function render(s){
    previousGroups=new Map(Array.from(document.querySelectorAll('.nd-board [data-node-group]'),g=>[g.dataset.nodeGroup,g.dataset.expanded]));
    const search=document.querySelector('.nd-board #search');
    savedSearch=search&&{value:search.value,focus:document.activeElement===search,start:search.selectionStart,end:search.selectionEnd};
    const rows=(nodes,group)=>'<div class="nd-head"><span>节点名称</span><span>代理内核</span><span>延迟</span><span>操作</span></div>'+
      nodes.map(n=>row(s,n,group)).join('');
    const groups=ZyxGroups.render(s,rows,g=>trigger('group',g.id,'分组操作'));
    if(!s.nodes.length){
      const hint='<div class="nd-empty"><h2>还没有节点</h2><p>从右上角“导入节点”开始添加。</p></div>';
      return '<div class="nd-board nd-no-nodes">'+hint+(ZyxGroups.list(s).length>1?groups:'')+'</div>';
    }
    return '<div class="nd-board"><div class="node-toolbar"><label class="nd-search">'+icon('search',16)+
      '<input id="search" type="search" placeholder="搜索所有分组中的节点" aria-label="搜索所有分组中的节点"></label></div>'+
      groups+'<p class="nd-no-matches" hidden>未找到匹配的节点</p></div>';
  }
  function menuItems(kind,id){
    const s=host.state(),busy=ZyxNodeTests.isRunning(),macSpeed=ZyxNodeTests.supportsSpeed;
    function item(action,key,title,disabled=false){
      const attr=action.startsWith('data-')?action:'data-action="'+action+'"';
      return button('role="menuitem" '+attr+' data-id="'+esc(id)+'"'+(disabled?' disabled':''),key,title,'',title);
    }
    if(kind==='add')return item('import','edit','粘贴导入')+item('scanQr','scan','扫码导入');
    if(kind==='tools')return (macSpeed?item('ntAllSpeed','download','全部测速',busy||!s.nodes.length)+'<hr>':'')+
      item('data-batch="start"','batch','批量管理',!s.nodes.length||document.querySelector('#content').classList.contains('batch-selecting'))+
      item('manageGroups','folder','全部分组')+item('newGroup','plus','新建分组')+'<hr>'+
      item('expandGroups','expand','全部展开')+item('collapseGroups','collapse','全部收起');
    if(kind==='group'){
      const g=ZyxGroups.list(s).find(g=>g.id===id);
      if(!g)return '';
      const disabled=busy||!g.count;
      return item('ntGroupDelay','speed','本组测延迟',disabled)+(macSpeed?item('ntGroupSpeed','download','本组测速',disabled):'')+
        item('geOpen','folder','管理本组')+(g.kind==='custom'?item('editGroup','edit','重命名分组')+'<hr>'+item('deleteGroup','trash','删除分组'):'');
    }
    const n=s.nodes.find(n=>n.id===id);
    if(!n)return '';
    return item('geRename','edit','重命名')+item('geEdit','tools','编辑节点')+
      (!n.bridgeNodeId?item('data-nd-engine','cpu','选择内核'):'')+
      (n.bridgeable||n.bridgeNodeId?item('brEdit','bridge','桥接设置'):'')+
      item('geMove','folder','移动分组')+item('data-node-order-menu="'+esc(id)+'"','sort','调整顺序')+
      (macSpeed?item('ntSpeed','download','测速',busy):'')+
      item('shareNode','share','分享节点')+'<hr>'+item('deleteNode','trash','删除节点');
  }
  function hideMenu(restore=false){
    if(!menu)return;
    const el=menu;
    anchor.setAttribute('aria-expanded','false');
    if(restore&&anchor.isConnected)anchor.focus({preventScroll:true});
    menu=anchor=anchorRect=null;
    el.style.pointerEvents='none';
    // Keep the triggering item measurable until the delegated click handler has positioned any submenu.
    if(reduced())setTimeout(()=>el.remove(),0);
    else el.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(.96)'}],{duration:125,easing:'ease-in',fill:'forwards'}).finished.then(()=>el.remove(),()=>el.remove());
  }
  function toggleMenu(button){
    const wasOpen=button===anchor;
    hideMenu();
    if(wasOpen)return;
    const contents=menuItems(button.dataset.ndMenu,button.dataset.id);
    if(!contents)return;
    menu=document.createElement('div');
    menu.className='nd-menu';
    menu.setAttribute('role','menu');
    menu.setAttribute('aria-label',button.getAttribute('aria-label'));
    menu.innerHTML=contents;
    anchor=button;
    anchor.setAttribute('aria-expanded','true');
    document.body.appendChild(menu);
    root.ZyxI18n?.apply();
    const r=button.getBoundingClientRect(),w=menu.offsetWidth,h=menu.offsetHeight;
    anchorRect=r;
    const above=r.bottom+h+14>innerHeight&&r.top>innerHeight-r.bottom;
    menu.style.left=Math.max(8,Math.min(innerWidth-w-8,r.right-w))+'px';
    menu.style.top=Math.max(8,Math.min(innerHeight-h-8,above?r.top-h-6:r.bottom+6))+'px';
    menu.style.transformOrigin='right '+(above?'bottom':'top');
    if(!reduced())menu.animate([{opacity:0,transform:'translateY('+(above?5:-5)+'px) scale(.94)'},{opacity:1,transform:'none'}],{duration:200,easing:'cubic-bezier(.2,.76,.2,1)'});
    menu.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
  }
  function chooseEngine(id){
    const n=host.state().nodes.find(n=>n.id===id);
    if(!n||n.bridgeNodeId)return;
    const choices=['auto',...(n.supportsMihomo?['mihomo']:[]),...(n.supportsSingbox?['singbox']:[]),...(n.supportsXray?['xray']:[])];
    host.modal('选择内核','<form id="nd-engine-form"><p data-user-text>'+esc(n.name)+'</p><div class="field"><label for="nd-core">内核偏好</label>'+
      '<select id="nd-core" name="preference">'+choices.map(k=>'<option value="'+k+'"'+(n.preference===k?' selected':'')+'>'+engines[k]+'</option>').join('')+
      '</select></div><div class="modal-actions"><button type="button" data-action="cancel">取消</button><button type="submit" class="primary">保存</button></div></form>');
    const form=document.querySelector('#nd-engine-form');
    form.addEventListener('submit',async e=>{
      e.preventDefault();e.stopPropagation();
      const submit=form.querySelector('[type=submit]'),value=form.elements.preference.value;
      submit.disabled=true;
      try{
        if(value!==(n.preference||'auto')){await host.call('nodePreference',{id,preference:value});await host.refresh();}
        if(form.isConnected)host.close();
      }catch(error){host.notice(error.message);}
      finally{submit.disabled=false;}
    });
  }
  function sync(){
    hideMenu();
    const search=document.querySelector('.nd-board #search');
    if(search&&savedSearch){
      search.value=savedSearch.value;
      if(search.value)ZyxGroups.filter(document.querySelector('#content'),search.value);
      if(savedSearch.focus){search.focus({preventScroll:true});search.setSelectionRange(savedSearch.start,savedSearch.end);}
    }
    if(search&&!search.value&&!reduced()){
      document.querySelectorAll('.nd-board [data-node-group]').forEach(g=>{
        const before=previousGroups?.get(g.dataset.nodeGroup);
        if(!before||before===g.dataset.expanded)return;
        const body=g.querySelector('.node-group-body'),closing=body.hidden;
        body.hidden=false;
        body.inert=closing;
        const frames=[{height:'0px',paddingBottom:0,opacity:0},{height:body.scrollHeight+'px',paddingBottom:'12px',opacity:1}];
        body.animate(closing?frames.reverse():frames,{duration:closing?180:240,easing:'cubic-bezier(.22,.8,.28,1)'})
          .finished.then(()=>{body.hidden=closing;body.inert=false;},()=>{body.inert=false;});
      });
    }
    savedSearch=null;previousGroups=null;
  }
  function init(api){
    host=api;
    // Capture before the existing actions, including delegated batch, bridge, share and test handlers.
    root.addEventListener('click',e=>{
      const button=e.target.closest('[data-nd-menu]');
      if(button){e.preventDefault();toggleMenu(button);return;}
      if(menu&&menu.contains(e.target)&&e.target.closest('button')){
        const core=e.target.closest('[data-nd-engine]');
        hideMenu(true);
        if(core)chooseEngine(core.dataset.id);
      }
    },true);
    document.addEventListener('pointerdown',e=>{if(menu&&!menu.contains(e.target)&&!anchor.contains(e.target))hideMenu();},true);
    root.addEventListener('blur',()=>hideMenu());
    root.addEventListener('resize',()=>hideMenu());
    // A scroll queued before the menu opened can fire after its first click.
    document.addEventListener('scroll',e=>{
      if(!menu||!anchorRect||menu.contains(e.target))return;
      const r=anchor.getBoundingClientRect();
      if(Math.abs(r.top-anchorRect.top)>1||Math.abs(r.left-anchorRect.left)>1)hideMenu();
    },true);
    document.addEventListener('keydown',e=>{
      if(!menu)return;
      if(e.key==='Escape'){e.preventDefault();hideMenu(true);return;}
      if(e.key==='Tab'){hideMenu(true);return;}
      if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
      e.preventDefault();
      const items=Array.from(menu.querySelectorAll('button:not(:disabled)')),i=items.indexOf(document.activeElement);
      const idx=e.key==='Home'?0:e.key==='End'?items.length-1:i+(e.key==='ArrowUp'?-1:1);
      items[(idx+items.length)%items.length]?.focus();
    });
    document.addEventListener('error',e=>{if(e.target.matches?.('.nd-emblem img'))e.target.remove();},true);
  }
  root.ZyxNodeManager={init,render,header,sync};
})(window);
