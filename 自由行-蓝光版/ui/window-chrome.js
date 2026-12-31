(function(){
 'use strict';
 const api=window.zyx,bar=document.querySelector('.window-bar'),maximize=bar.querySelector('[data-window-action="maximize"]');
 let last=null,animation=null,changing=false;
 function motion(frames,duration){
   if(matchMedia('(prefers-reduced-motion: reduce)').matches || !document.body.animate)return;
   animation?.cancel();
   animation=document.body.animate(frames,{duration,easing:'cubic-bezier(.2,.78,.23,1)'});
 }
 window.zyxWindowExit=async()=>{
   if(matchMedia('(prefers-reduced-motion: reduce)').matches || !document.body.animate)return;
   animation?.cancel();
   const exit=animation=document.body.animate([
     {opacity:1,transform:'none'},
     {opacity:0,transform:'translateY(5vh) scale(.86)'}
   ],{duration:220,easing:'cubic-bezier(.42,0,.85,.56)',fill:'forwards'});
   await exit.finished.catch(()=>{});
   // The frame must never remain invisible if a native window operation fails.
   setTimeout(()=>exit.cancel(),350);
 };
 let hidden=false;
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden){hidden=true;return;}
   if(hidden && !last?.minimized && animation?.playState!=='running'){
     motion([{opacity:.2,transform:'translateY(14px) scale(.94)'},{opacity:1,transform:'none'}],315);
   }
   hidden=false;
 });
 function state(s){
   if(last?.minimized && !s.minimized){
     motion([{opacity:0,transform:'translateY(10vh) scale(.78)'},
             {opacity:1,transform:'translateY(0) scale(1)'}],420);
   }else if(last && last.maximized!==s.maximized){
     motion([{opacity:.75,transform:'scale(.972)'},{opacity:1,transform:'none'}],245);
   }
   last=s;document.documentElement.dataset.windowMaximized=String(!!s.maximized);maximize.setAttribute('aria-label',s.maximized?'还原':'最大化');maximize.title=s.maximized?'还原':'最大化';maximize.innerHTML=s.maximized?'<svg viewBox="0 0 16 16"><path d="M5.5 4.5v-2h8v8h-2m-9-6h8v8h-8z"/></svg>':'<svg viewBox="0 0 16 16"><rect x="3.5" y="3.5" width="9" height="9" rx=".5"/></svg>';}
 bar.addEventListener('click',async e=>{const b=e.target.closest('[data-window-action]');if(!b||!api.windowControl||changing)return;changing=true;try{if(animation)animation.cancel();if(b.dataset.windowAction==='close')await window.zyxWindowExit();await api.windowControl(b.dataset.windowAction,{animate:!matchMedia('(prefers-reduced-motion: reduce)').matches});}finally{changing=false;}});
 if(api.onWindowState)api.onWindowState(state);
 if(api.windowControl)api.windowControl('state').then(state);
})();
