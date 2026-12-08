'use strict';
let config,animation;const image=document.querySelector('#snapshot');
window.prepareTaskbarTransition=async data=>{if(animation)animation.cancel();config=data;image.src=data.image;image.style.width=data.from.width+'px';image.style.height=data.from.height+'px';image.style.transform='translate('+data.from.x+'px,'+data.from.y+'px)';image.style.opacity='1';await image.decode();};
window.taskbarFrameReady=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
window.playTaskbarTransition=async()=>{const {from,to,duration}=config,first='translate('+from.x+'px,'+from.y+'px) scale(1,1)',last='translate('+to.x+'px,'+to.y+'px) scale('+(to.width/from.width)+','+(to.height/from.height)+')';animation=image.animate([{transform:first,opacity:1,offset:0},{opacity:.9,offset:.8},{transform:last,opacity:0,offset:1}],{duration,easing:'cubic-bezier(.4,0,.7,1)',fill:'forwards'});await animation.finished.catch(()=>{});image.removeAttribute('src');};
window.cancelTaskbarTransition=()=>{if(animation)animation.cancel();image.removeAttribute('src');};
