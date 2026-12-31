(function(){
 'use strict';
 let anchor=null;
 const running=new Map(),origins=new WeakMap();
 function record(e){
   const el=e.target.closest('button,[data-action],[role="button"],.setting-row');if(!el)return;
   const r=el.getBoundingClientRect(),positioned=e.type==='pointerdown'||e.detail;
   anchor={x:positioned?e.clientX:r.left+r.width/2,y:positioned?e.clientY:r.top+r.height/2,time:Date.now()};
 }
 document.addEventListener('pointerdown',record,true);
 document.addEventListener('click',record,true);
 function cancel(d){
   const entry=running.get(d);if(!entry)return;
   running.delete(d);clearTimeout(entry.timer);entry.animation.cancel();
 }
 function enabled(d){return typeof d.animate==='function'&&!matchMedia('(prefers-reduced-motion: reduce)').matches;}
 function animate(d,frames,ms,finish){
   if(!enabled(d)){if(finish)finish();return;}
   const animation=d.animate(frames,{duration:ms,fill:'both'});
   const entry={animation,finish};
   running.set(d,entry);
   const done=()=>{
     if(running.get(d)!==entry)return;
     cancel(d);if(finish)finish();
   };
   if(animation.finished)animation.finished.then(done,()=>{});else animation.onfinish=done;
   entry.timer=setTimeout(done,ms+120);
 }
 function show(d){
   const replacing=d.open&&!d.dataset.closing;
   const body=d.querySelector('#modal-body');
   cancel(d);delete d.dataset.closing;
   if(!d.open)d.showModal();
   d.scrollTop=0;if(body)body.scrollTop=0;
   if(replacing&&body){
     if(enabled(body))body.animate([{opacity:.58,transform:'translateY(7px)'},{opacity:1,transform:'none'}],
       {duration:230,easing:'cubic-bezier(.2,.8,.2,1)'});
     return;
   }
   const r=d.getBoundingClientRect();
   const point=anchor&&Date.now()-anchor.time<1800?anchor:{x:r.left+r.width/2,y:r.top+r.height/2};
   const origin=(point.x-r.left)+'px '+(point.y-r.top)+'px';
   origins.set(d,origin);d.style.transformOrigin=origin;
   animate(d,[
     {transform:'translateY(22px) scale(.887)',opacity:0,easing:'cubic-bezier(.2,.75,.25,1)'},
     {transform:'translateY(-.7px) scale(1.004)',opacity:1,offset:.75,easing:'ease-out'},
     {transform:'none',opacity:1}
   ],380);
 }
 function close(d,after){
   if(d.dataset.closing)return;
   if(!d.open){if(after)after();return;}
   const style=getComputedStyle(d),from={opacity:style.opacity,transform:style.transform};
   cancel(d);d.dataset.closing='true';d.style.transformOrigin=origins.get(d)||'center';
   animate(d,[Object.assign(from,{easing:'cubic-bezier(.32,0,.62,1)'}),{transform:'translateY(22px) scale(.887)',opacity:0}],245,()=>{
     if(d.open)d.close();delete d.dataset.closing;if(after)after();
   });
 }
 const folds=new Map();
 function fold(el,closed,previous,instant){
   if(!el)return;
   const start=previous==null?el.getBoundingClientRect().height:previous;
   const old=folds.get(el);
   if(old){folds.delete(el);old.cancel();}
   el.hidden=false;el.style.removeProperty('overflow');
   const target=closed?0:el.getBoundingClientRect().height;
   if(instant||start===target||!enabled(el)){el.hidden=closed;return;}
   el.style.overflow='hidden';
   const a=el.animate([{height:start+'px',opacity:start?1:.15},{height:target+'px',opacity:closed?0:1}],
     {duration:closed?220:300,easing:'cubic-bezier(.22,.8,.24,1)'});
   folds.set(el,a);
   a.onfinish=()=>{
     if(folds.get(el)!==a)return;
     folds.delete(el);el.hidden=closed;el.style.removeProperty('overflow');
   };
 }
 const viewport=()=>document.documentElement.style.setProperty('--dialog-viewport',((window.visualViewport?visualViewport.height:innerHeight)-24)+'px');
 viewport();window.addEventListener('resize',viewport);if(window.visualViewport)visualViewport.addEventListener('resize',viewport);
 function recover(){
   anchor=null;
   for(const [d,entry] of running){cancel(d);if(entry.finish)entry.finish();}
   for(const a of folds.values())a.finish();
   viewport();
 }
 window.ZyxDialogMotion={show,close,fold,recover};
})();
