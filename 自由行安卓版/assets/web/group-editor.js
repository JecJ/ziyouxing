(function(){
 'use strict';let host,groupId='';
 const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const button=(action,label,id='',cls='')=>`<button type="button" data-action="${action}" data-id="${esc(id)}" class="${cls}">${label}</button>`;
 const node=id=>host.state().nodes.find(n=>n.id===id);
 function actions(){return '<div class="modal-actions">'+button('geBack','返回分组')+'<button type="submit" class="primary">保存</button></div>';}
 function open(id){groupId=id;const s=host.state(),g=s.groups.find(g=>g.id===id);if(!g){host.modal('管理分组',ZyxGroups.manage(s));return;}const ns=s.nodes.filter(n=>ZyxGroups.nodeGroup(n)===id);host.modal(g.name,`<div class="ge-toolbar">${button('geManage','返回所有分组')}<div class="ge-actions">${button('gtShare','复制 / 分享',id)}${g.kind!=='default'?button('gtDelete','删除分组',id,'danger'):''}</div></div><div class="ge-list">${ns.length?ns.map(n=>`<div class="ge-node"><div class="ge-name"><strong>${esc(n.name)}</strong><small>${esc(n.type.toUpperCase())} · ${esc(n.source)}</small></div><div class="ge-actions">${button('geRename','重命名',n.id)}${button('geEdit','编辑',n.id)}${button('geMove','移动',n.id)}${button('shareNode','分享',n.id)}${button('geDelete','删除',n.id,'danger')}</div></div>`).join(''):'<p class="muted">此分组暂无节点。</p>'}</div>`);}
 async function edit(id){const n=node(id);if(!n)throw Error('节点不存在');groupId=ZyxGroups.nodeGroup(n);const data=await host.call('nodeEditData',{id});host.modal('编辑节点',`<form id="ge-edit"><input type="hidden" name="nodeId" value="${esc(id)}"><div class="field"><label>节点名称</label><input name="name" value="${esc(n.name)}" required maxlength="100"></div><div class="field"><label>节点链接或配置</label><textarea name="text" required spellcheck="false">${esc(data.text)}</textarea><small>仅接受一个节点。修改连接参数后，正在运行的连接会重新连接。订阅刷新可能覆盖节点修改。</small></div>${actions()}</form>`);}
 function move(id){const n=node(id);if(!n)throw Error('节点不存在');groupId=ZyxGroups.nodeGroup(n);host.modal('编辑节点分组',`<form id="ge-move"><input type="hidden" name="nodeId" value="${esc(id)}"><p class="muted">${esc(n.name)}</p><div class="field"><label>目标分组</label><select name="groupId">${ZyxGroups.options(host.state(),groupId)}</select><small>移动分组不会中断连接。</small></div>${actions()}</form>`);}
 function rename(id){
   const n=node(id);
   if(!n)throw Error('节点不存在');
   host.modal('重命名节点',`<form id="ge-rename">
     <input type="hidden" name="nodeId" value="${esc(id)}">
     <div class="field"><label for="ge-name">节点名称</label>
       <input id="ge-name" name="name" value="${esc(n.name)}" required maxlength="100" autocomplete="off">
       <small>只修改显示名称，当前连接会保留。</small>
     </div>
     <div class="modal-actions">${button('cancel','取消')}<button type="submit" class="primary">保存</button></div>
   </form>`);
   const field=document.getElementById('ge-name');
   field.focus();field.select();
 }
 window.ZyxGroupEditor={init(h){host=h;document.addEventListener('click',async e=>{const el=e.target.closest('[data-action^="ge"]');if(!el)return;e.preventDefault();e.stopImmediatePropagation();const a=el.dataset.action,id=el.dataset.id;try{el.disabled=true;if(a==='geRename')rename(id);else if(a==='geOpen')open(id);else if(a==='geManage')host.modal('管理分组',ZyxGroups.manage(host.state()));else if(a==='geBack')open(groupId);else if(a==='geEdit')await edit(id);else if(a==='geMove')move(id);else if(a==='geDelete'){const n=node(id);groupId=ZyxGroups.nodeGroup(n);host.modal('删除节点',`<p>确认删除 ${esc(n.name)}？</p><p class="muted tiny">删除后无法撤销，当前连接可能中断。</p><div class="modal-actions">${button('geBack','取消')}${button('geConfirmDelete','删除',id,'danger')}</div>`);}else if(a==='geConfirmDelete'){await host.call('deleteNode',{id});await host.refresh();open(groupId);}}catch(err){host.notice(err.message);}finally{el.disabled=false;}},true);
 document.addEventListener('submit',async e=>{const form=e.target,id=form.getAttribute('id');if(!['ge-edit','ge-move','ge-rename'].includes(id))return;e.preventDefault();e.stopImmediatePropagation();const data=Object.fromEntries(new FormData(form)),submit=form.querySelector('[type="submit"]');try{submit.disabled=true;
 if(id==='ge-rename'){
   await host.call('renameNode',{id:data.nodeId,name:data.name});
   host.close();await host.refresh();return;
 }
 await host.call(id==='ge-edit'?'saveNode':'moveNodeGroup',{...data,id:data.nodeId});await host.refresh();open(groupId);}catch(err){host.notice(err.message);}finally{submit.disabled=false;}},true);},open};
})();
