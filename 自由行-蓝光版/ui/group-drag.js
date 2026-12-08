(function(root){
 'use strict';
 var host,drag;
 function scroller(el){for(var p=el.parentElement;p;p=p.parentElement)if(/auto|scroll/.test(getComputedStyle(p).overflowY)&&p.scrollHeight>p.clientHeight)return p;return document.scrollingElement;}
 function lift(d){
  d.bodies=d.peers.map(function(el){var body=el.querySelector('.node-group-body');var hidden=body.hidden;body.hidden=true;return {body:body,hidden:hidden};});
  d.rects=d.peers.map(function(el){return el.getBoundingClientRect();});d.scrollStart=d.scroll.scrollTop;
  var r=d.rects[d.index];d.offset=Math.min(24,r.height/2);d.height=r.height;d.gap=d.index+1<d.peers.length?d.rects[d.index+1].top-r.bottom:d.index? r.top-d.rects[d.index-1].bottom:12;
  d.ghost=d.section.cloneNode(true);d.ghost.removeAttribute('data-node-group');d.ghost.querySelectorAll('[id]').forEach(function(el){el.removeAttribute('id');});d.ghost.classList.add('group-drag-ghost');
  Object.assign(d.ghost.style,{left:r.left+'px',top:'0px',width:r.width+'px',height:r.height+'px'});document.body.appendChild(d.ghost);
  d.peers.forEach(function(el){el.classList.add('group-sort-peer');});d.section.classList.add('group-being-dragged');d.lifted=true;
 }
 function position(d){
  if(!d.lifted)return;var delta=d.scroll.scrollTop-d.scrollStart,top=d.y-d.offset,center=top+d.height/2,others=d.peers.filter(function(el){return el!==d.section;}),slot=0;
  for(var i=0;i<others.length;i++){var idx=d.peers.indexOf(others[i]),r=d.rects[idx];if(center>r.top-delta+r.height/2)slot++;}
  var projected=others.slice();projected.splice(slot,0,d.section);d.slot=slot;d.target=slot<others.length?others[slot]:others[slot-1];d.placement=slot<others.length?'before':'after';
  var cursor=d.rects[0].top-delta;
  projected.forEach(function(el){var idx=d.peers.indexOf(el),r=d.rects[idx];if(el===d.section)d.dropTop=cursor;else el.style.transform='translateY('+(cursor-(r.top-delta))+'px)';cursor+=r.height+d.gap;});
  d.ghost.style.transform='translateY('+top+'px)';
 }
 function tick(){var d=drag;if(!d||d.ending)return;if(d.lifted){var r=d.scroll===document.scrollingElement?{top:0,bottom:innerHeight}:d.scroll.getBoundingClientRect(),speed=d.y<r.top+48?-Math.min(16,(r.top+48-d.y)/3):d.y>r.bottom-48?Math.min(16,(d.y-r.bottom+48)/3):0;if(speed)d.scroll.scrollTop+=speed;position(d);}d.raf=requestAnimationFrame(tick);}
 function cleanup(d){cancelAnimationFrame(d.raf);if(d.ghost)d.ghost.remove();d.peers.forEach(function(el){el.classList.remove('group-sort-peer','group-being-dragged');el.style.removeProperty('transform');});(d.bodies||[]).forEach(function(v){v.body.hidden=v.hidden;});try{d.handle.releasePointerCapture(d.pointer);}catch(_){}root.ZyxNodeDragging=false;if(drag===d)drag=null;}
 async function finish(cancelled){var d=drag;if(!d||d.ending)return;d.ending=true;cancelAnimationFrame(d.raf);var scroll=d.scroll.scrollTop,error;
  try{if(d.lifted&&!cancelled&&d.slot!==d.index&&d.target){await host.call('reorderGroup',{id:d.section.dataset.nodeGroup,targetId:d.target.dataset.nodeGroup,placement:d.placement});if(d.ghost.animate)await d.ghost.animate([{transform:d.ghost.style.transform},{transform:'translateY('+d.dropTop+'px)',opacity:.6}],{duration:160,easing:'ease-out',fill:'forwards'}).finished;}}
  catch(e){error=e;}finally{cleanup(d);try{await host.refresh();d.scroll.scrollTop=scroll;}catch(e){error=error||e;}if(error)host.notice(error.message);}
 }
 document.addEventListener('pointerdown',function(e){var handle=e.target.closest('[data-group-drag]');if(!host||!handle||e.button!==0||drag||root.ZyxNodeDragging)return;var section=handle.closest('[data-node-group]');if(!section)return;e.preventDefault();e.stopImmediatePropagation();var peers=Array.from(section.parentElement.children).filter(function(el){return el.matches('[data-node-group]')&&!el.hidden;});drag={handle:handle,section:section,peers:peers,index:peers.indexOf(section),pointer:e.pointerId,startY:e.clientY,y:e.clientY,scroll:scroller(section)};root.ZyxNodeDragging=true;handle.setPointerCapture(e.pointerId);tick();},true);
 document.addEventListener('pointermove',function(e){var d=drag;if(!d||e.pointerId!==d.pointer||d.ending)return;e.preventDefault();e.stopImmediatePropagation();d.y=e.clientY;if(!d.lifted&&Math.abs(d.y-d.startY)>6)lift(d);position(d);},true);
 document.addEventListener('pointerup',function(e){if(!drag||drag.pointer!==e.pointerId)return;e.preventDefault();e.stopImmediatePropagation();finish(false);},true);
 document.addEventListener('pointercancel',function(e){if(drag&&drag.pointer===e.pointerId)finish(true);},true);
 document.addEventListener('click',function(e){if(e.target.closest('[data-group-drag]')){e.preventDefault();e.stopImmediatePropagation();}},true);
 document.addEventListener('keydown',function(e){if(drag&&e.key==='Escape'){e.preventDefault();finish(true);}},true);
 addEventListener('blur',function(){if(drag)finish(true);});
 document.addEventListener('visibilitychange',function(){if(document.hidden&&drag)finish(true);});
 root.ZyxGroupDrag={init:function(api){host=api;}};
})(window);
