(function(){
 'use strict';
 const api=window.zyx,bar=document.querySelector('.window-bar'),maximize=bar.querySelector('[data-window-action="maximize"]');
 let last=null,animation=null,changing=false;
 function motion(frames,duration){if(matchMedia('(prefers-reduced-motion: reduce)').matches||!document.body.animate)return null;if(animation)animation.cancel();return animation=document.body.animate(frames,{duration,easing:'cubic-bezier(.2,.7,.2,1)'});}
 function state(s){if(last&&((last.minimized&&!s.minimized)||last.maximized!==s.maximized))motion([{opacity:.7,transform:'scale(.985)'},{opacity:1,transform:'scale(1)'}],200);last=s;document.documentElement.dataset.windowMaximized=String(!!s.maximized);maximize.setAttribute('aria-label',s.maximized?'还原':'最大化');maximize.title=s.maximized?'还原':'最大化';maximize.innerHTML=s.maximized?'<svg viewBox="0 0 16 16"><path d="M5.5 4.5v-2h8v8h-2m-9-6h8v8h-8z"/></svg>':'<svg viewBox="0 0 16 16"><rect x="3.5" y="3.5" width="9" height="9" rx=".5"/></svg>';}
 bar.addEventListener('click',async e=>{const b=e.target.closest('[data-window-action]');if(!b||!api.windowControl||changing)return;changing=true;try{if(b.dataset.windowAction==='minimize'){const a=motion([{opacity:1,transform:'scale(1)'},{opacity:.45,transform:'scale(.96)'}],120);if(a)await a.finished.catch(()=>{});}await api.windowControl(b.dataset.windowAction);}finally{changing=false;if(animation&&b.dataset.windowAction==='minimize')animation.cancel();}});
 if(api.onWindowState)api.onWindowState(state);
 if(api.windowControl)api.windowControl('state').then(state);
})();
