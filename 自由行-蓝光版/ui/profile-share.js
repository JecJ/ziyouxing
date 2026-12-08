(function(){
 'use strict';let host,current=null,request=0;
 const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function show(view='link'){
  const data=current;let qr='',error='';
  if(view==='qr')try{qr=ZyxShareQr.image(data.text);}catch(e){error='内容过长，无法生成单张二维码，请复制链接。';}
  host.modal(data.kind==='node'?'分享节点':'分享订阅',`<div class="profile-share"><p class="profile-share-name" data-user-text>${esc(data.name)}</p><div class="segmented share-view-switch"><button type="button" data-profile-share-view="link" class="${view==='link'?'active':''}">链接</button><button type="button" data-profile-share-view="qr" class="${view==='qr'?'active':''}">二维码</button></div>${view==='qr'?`<div class="profile-share-qr">${error?`<p class="muted">${esc(error)}</p>`:`<img src="${qr}" alt="${data.kind==='node'?'节点':'订阅'}分享二维码">`}</div>`:`<label for="profile-share-link">${data.format==='config'?'完整配置链接':'分享链接'}</label><textarea id="profile-share-link" class="profile-share-link" readonly spellcheck="false" data-user-text aria-label="分享链接">${esc(data.text)}</textarea>`}${data.format==='config'?'<p class="note">使用自由行扫码或粘贴导入，完整保留扩展参数。</p>':''}${data.bridged?'<p class="note">仅分享当前节点，桥接设置保留在本机。</p>':''}<div class="modal-actions"><button type="button" class="primary" data-profile-share-copy>复制链接</button></div></div>`);
  if(window.ZyxI18n)ZyxI18n.apply();if(window.ZyxSlidingChoices)ZyxSlidingChoices.sync();
 }
 window.ZyxProfileShare={init(h){host=h;document.addEventListener('click',async e=>{
  const open=e.target.closest('[data-action=shareNode],[data-action=shareSubscription]'),view=e.target.closest('[data-profile-share-view]'),copy=e.target.closest('[data-profile-share-copy]');if(!open&&!view&&!copy)return;
  e.preventDefault();e.stopImmediatePropagation();
  try{if(open){const token=++request,kind=open.dataset.action==='shareNode'?'node':'subscription',id=open.dataset.id;open.disabled=true;const data=await host.call('shareData',{kind,id});if(token!==request)return;current={...data,kind,id};show();}else if(view&&current)show(view.dataset.profileShareView);else if(copy&&current){copy.disabled=true;await host.call('copyShare',{kind:current.kind,id:current.id});host.notice('链接已复制',3000);}}
  catch(error){host.notice(error.message);}finally{if(open&&open.isConnected)open.disabled=false;if(copy&&copy.isConnected)copy.disabled=false;}
 },true);}};
})();
