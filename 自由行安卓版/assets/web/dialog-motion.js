(function(){
 'use strict';let anchor=null;const running=new Map(),origins=new WeakMap(),closing=new WeakMap(),timers=new WeakMap();
 function record(e){const el=e.target.closest('button,[data-action],[role="button"],.setting-row');if(!el)return;const r=el.getBoundingClientRect(),positioned=e.type==='pointerdown'||e.detail;anchor={x:positioned?e.clientX:r.left+r.width/2,y:positioned?e.clientY:r.top+r.height/2,time:Date.now()};}
 document.addEventListener('pointerdown',record,true);document.addEventListener('click',record,true);
 function cancel(d){clearTimeout(timers.get(d));timers.delete(d);closing.delete(d);const a=running.get(d);if(a){a.cancel();running.delete(d);}}
 function enabled(d){return typeof d.animate==='function'&&!matchMedia('(prefers-reduced-motion: reduce)').matches;}
 function show(d){cancel(d);if(!d.open)d.showModal();const r=d.getBoundingClientRect(),point=anchor&&Date.now()-anchor.time<2000?anchor:{x:r.left+r.width/2,y:r.top+r.height/2};const origin=(point.x-r.left)+'px '+(point.y-r.top)+'px';origins.set(d,origin);d.style.transformOrigin=origin;
  if(enabled(d)){const a=d.animate([{transform:'scale(.12)',opacity:0},{transform:'scale(1)',opacity:1}],{duration:230,easing:'cubic-bezier(.2,.75,.25,1)'});running.set(d,a);const done=()=>{if(running.get(d)===a)running.delete(d);};if(a.finished)a.finished.then(done,()=>{});else a.onfinish=done;}
 }
 function close(d,after){cancel(d);if(!d.open){if(after)after();return;}const finish=()=>{if(d.open)d.close();if(after)after();};d.style.transformOrigin=origins.get(d)||'center';
  if(!enabled(d)){finish();return;}const a=d.animate([{transform:'scale(1)',opacity:1},{transform:'scale(.12)',opacity:0}],{duration:170,easing:'cubic-bezier(.4,0,.8,.3)',fill:'forwards'});running.set(d,a);const done=()=>{if(running.get(d)!==a)return;running.delete(d);closing.delete(d);clearTimeout(timers.get(d));timers.delete(d);finish();a.cancel();};closing.set(d,finish);timers.set(d,setTimeout(done,300));if(a.finished)a.finished.then(done,()=>{});else a.onfinish=done;
 }
 const viewport=()=>document.documentElement.style.setProperty('--dialog-viewport',((window.visualViewport?visualViewport.height:innerHeight)-24)+'px');viewport();window.addEventListener('resize',viewport);if(window.visualViewport)visualViewport.addEventListener('resize',viewport);
 function recover(){anchor=null;for(const [d] of running){const finish=closing.get(d);cancel(d);if(finish)finish();}viewport();}
 window.ZyxDialogMotion={show,close,recover};
})();
