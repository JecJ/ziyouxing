(function(){
 'use strict';
 const api=window.zyx,bar=document.querySelector('.window-bar'),maximize=bar.querySelector('[data-window-action="maximize"]');
 function state(s){document.documentElement.dataset.windowMaximized=String(!!s.maximized);maximize.setAttribute('aria-label',s.maximized?'还原':'最大化');maximize.title=s.maximized?'还原':'最大化';maximize.innerHTML=s.maximized?'<svg viewBox="0 0 16 16"><path d="M5.5 4.5v-2h8v8h-2m-9-6h8v8h-8z"/></svg>':'<svg viewBox="0 0 16 16"><rect x="3.5" y="3.5" width="9" height="9" rx=".5"/></svg>';}
 bar.addEventListener('click',async e=>{const b=e.target.closest('[data-window-action]');if(!b||!api.windowControl)return;await api.windowControl(b.dataset.windowAction);});
 if(api.onWindowState)api.onWindowState(state);
 if(api.windowControl)api.windowControl('state').then(state);
})();
