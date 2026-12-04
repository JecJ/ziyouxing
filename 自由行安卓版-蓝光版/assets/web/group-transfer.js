(function(){
 'use strict';let host,groupId='',selected=new Set(),payload=null;
 const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const button=(a,label,id='',cls='')=>`<button type="button" data-action="${a}" data-id="${esc(id)}" class="${cls}">${label}</button>`;
 const group=()=>host.state().groups.find(g=>g.id===groupId);
 const nodes=()=>host.state().nodes.filter(n=>ZyxGroups.nodeGroup(n)===groupId);
 function share(id){groupId=id;const g=group();if(!g)throw Error('分组不存在');host.modal('复制 / 分享分组',`<p class="muted">${esc(g.name)}</p><div class="node-context-options">${g.kind==='subscription'?button('gtSubscription','分享订阅链接'):''}${button('gtNodes','选择节点分享')}${button('gtGroup','返回分组管理')}</div><p class="note">另一台手机可扫码导入，或粘贴复制的链接 / 节点内容导入。</p>`);}
 function choose(){payload=null;selected=new Set();host.modal('选择要分享的节点',`<div class="ge-toolbar">${button('gtAll','全选 / 全不选')}<span id="gt-count" class="muted tiny">已选 0 个</span></div><div class="gt-node-list">${nodes().map(n=>`<label class="gt-node"><input type="checkbox" data-gt-node="${esc(n.id)}"><span>${esc(n.name)}</span></label>`).join('')||'<p class="muted">此分组暂无节点。</p>'}</div><div class="modal-actions">${button('gtBack','返回')}${button('gtExport','分享所选节点','','primary')}</div>`);}
 function count(){const c=document.getElementById('gt-count');if(c)c.textContent=`已选 ${selected.size} 个`;}
 function options(data){host.modal('复制 / 分享',`<p class="share-node-name">${esc(data.name)}</p><div class="node-context-options">${button('gtQr','显示二维码','','primary')}${button('gtCopy','复制到剪贴板')}${button('gtBack','返回分组')}</div><p class="note">节点较多时请复制到剪贴板；二维码容量有限。</p>`);}
 function deletion(id){groupId=id;const g=group();if(!g||g.kind==='default')throw Error('未分组不能删除');host.modal('删除分组',`<p>删除「${esc(g.name)}」？</p><p class="note">仅删除分组：保留节点并恢复到原订阅分组或未分组。${g.kind==='subscription'?'此订阅链接也会移除，不再刷新。':''}</p><p class="note">同时删除节点：删除此分组当前包含的所有节点，无法撤销。</p><div class="gt-delete-actions">${button('gtKeep','仅删除分组，保留节点')}${button('gtRemove','删除分组及节点','','danger')}${button('gtGroup','取消')}</div>`);}
 window.ZyxGroupTransfer={init(h){host=h;
  document.addEventListener('change',e=>{const id=e.target.dataset.gtNode;if(id===undefined)return;e.stopImmediatePropagation();if(e.target.checked)selected.add(id);else selected.delete(id);count();},true);
  document.addEventListener('click',async e=>{const el=e.target.closest('[data-action^="gt"]');if(!el)return;e.preventDefault();e.stopImmediatePropagation();const a=el.dataset.action;try{el.disabled=true;
   if(a==='gtShare')share(el.dataset.id);
   else if(a==='gtBack')share(groupId);
   else if(a==='gtGroup')ZyxGroupEditor.open(groupId);
   else if(a==='gtNodes')choose();
   else if(a==='gtAll'){const inputs=[...document.querySelectorAll('[data-gt-node]')],checked=inputs.some(i=>!i.checked);selected.clear();inputs.forEach(i=>{i.checked=checked;if(checked)selected.add(i.dataset.gtNode);});count();}
   else if(a==='gtSubscription'||a==='gtExport'){if(a==='gtExport'&&!selected.size)throw Error('请选择要分享的节点');payload={groupId,kind:a==='gtSubscription'?'subscription':'nodes',ids:[...selected]};options(await host.call('groupShareData',payload));}
   else if(a==='gtCopy'){await host.call('copyGroupShare',payload);host.notice('已复制到剪贴板');}
   else if(a==='gtQr'){const data=await host.call('groupShareData',payload),image=ZyxShareQr.image(data.text);host.modal('分享二维码',`<p class="share-node-name">${esc(data.name)}</p><div class="node-qr-image"><img src="${image}" alt="分享二维码"></div><p class="note">另一台手机使用扫码导入。</p><div class="modal-actions">${button('gtCopy','复制到剪贴板')}${button('gtOptions','返回')}</div>`);}
   else if(a==='gtOptions')options(await host.call('groupShareData',payload));
   else if(a==='gtDelete')deletion(el.dataset.id);
   else if(a==='gtKeep'||a==='gtRemove'){await host.call('deleteManagedGroup',{id:groupId,withNodes:a==='gtRemove'});await host.refresh();host.modal('管理分组',ZyxGroups.manage(host.state()));host.notice('分组已删除');}
  }catch(err){host.notice(err.message);}finally{el.disabled=false;}},true);
 }};
})();
