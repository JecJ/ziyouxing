(function(root){
 'use strict';
 var previous=new Map(),tracked=new Set(),observer=typeof ResizeObserver==='function'?new ResizeObserver(function(){sync(false);}):null;
 function box(button,track){var r=button.getBoundingClientRect(),p=track.getBoundingClientRect();return {x:r.left-p.left-track.clientLeft,y:r.top-p.top-track.clientTop,width:r.width,height:r.height};}
 function sync(animate){if(animate===undefined)animate=true;var tracks=Array.from(document.querySelectorAll('.segmented,.segments,.glass-desktop #nav')),current=new Set(tracks);if(observer)tracked.forEach(function(track){if(!current.has(track)){observer.unobserve(track);tracked.delete(track);}});var updates=[];
  tracks.forEach(function(track){var buttons=Array.from(track.querySelectorAll(':scope > button')),index=buttons.findIndex(function(b){return b.classList.contains('active');});if(index<0||buttons.length<2)return;
   var key=buttons.map(function(b){return b.dataset.id||b.dataset.value||b.dataset.page||b.textContent;}).join('|'),old=previous.get(key),from=old===undefined?index:buttons.findIndex(function(b){return (b.dataset.id||b.dataset.value||b.dataset.page||b.textContent)===old;}),target=box(buttons[index],track),start=box(buttons[from<0?index:from],track),indicator=track.querySelector('.choice-selection');
   if(!indicator){indicator=document.createElement('span');indicator.className='choice-selection';indicator.setAttribute('aria-hidden','true');track.prepend(indicator);}track.classList.add('sliding-choices');indicator.style.width=target.width+'px';indicator.style.height=target.height+'px';indicator.style.transform='translate('+target.x+'px,'+target.y+'px)';
   if(animate&&from>=0&&from!==index&&indicator.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){if(indicator.getAnimations)indicator.getAnimations().forEach(function(a){a.cancel();});indicator.animate([{transform:'translate('+start.x+'px,'+start.y+'px)',width:start.width+'px',height:start.height+'px'},{transform:'translate('+target.x+'px,'+target.y+'px)',width:target.width+'px',height:target.height+'px'}],{duration:220,easing:'cubic-bezier(.2,.7,.2,1)'});}
   updates.push([key,buttons[index].dataset.id||buttons[index].dataset.value||buttons[index].dataset.page||buttons[index].textContent]);if(observer&&!tracked.has(track)){tracked.add(track);observer.observe(track);}
  });updates.forEach(function(pair){previous.set(pair[0],pair[1]);});
 }
 window.addEventListener('resize',function(){sync(false);});root.ZyxSlidingChoices={sync:sync};
})(window);
