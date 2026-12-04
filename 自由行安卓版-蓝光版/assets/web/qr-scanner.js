(function(root,factory){var api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ZyxQr=api;})(typeof globalThis!=='undefined'?globalThis:window,function(){
  'use strict';
  var active=null,decoder=null,decoderError=null,nextRequest=0,pending=new Map();
  function releaseDecoder(){
    if(decoder)decoder.terminate();decoder=null;decoderError=null;
    pending.forEach(function(p){clearTimeout(p.timer);p.reject(Error('扫码已暂停'));});pending.clear();
  }
  function workerPixels(data,width,height){
    if(decoderError)return Promise.reject(decoderError);
    if(!decoder){
      try{decoder=new Worker('qr-decode-worker.js');}catch(e){decoderError=Error('识别组件无法启动，请重新打开扫码');return Promise.reject(decoderError);}
      decoder.onmessage=function(e){var r=e.data,p=pending.get(r.id);if(!p)return;pending.delete(r.id);clearTimeout(p.timer);if(r.error)p.reject(Error(r.error));else p.resolve(r.text);};
      decoder.onerror=function(){decoderError=Error('识别组件无法启动，请重新打开扫码');if(decoder)decoder.terminate();decoder=null;pending.forEach(function(p){clearTimeout(p.timer);p.reject(decoderError);});pending.clear();};
    }
    return new Promise(function(resolve,reject){
      var id=++nextRequest,timer=setTimeout(function(){releaseDecoder();reject(Error('识别超时，请重试'));},12000);
      pending.set(id,{resolve:resolve,reject:reject,timer:timer});
      // Transfer ownership rather than copying multi-megabyte camera frames.
      try{decoder.postMessage({id:id,pixels:data.buffer,width:width,height:height},[data.buffer]);}catch(e){pending.delete(id);clearTimeout(timer);reject(Error('图像读取失败，请重试'));}
    });
  }
  var share=typeof ZyxShare!=='undefined'?ZyxShare:(typeof require==='function'?require('./share-codec.js'):null);
  function classify(text){if(!share)throw Error('分享格式组件未加载');return share.classify(text);}

  function decodePixels(data,width,height){if(typeof jsQR!=='function')throw Error('二维码识别组件未加载');var result=jsQR(data,width,height,{inversionAttempts:'attemptBoth'});return result?result.data:null;}
  // Preserve dense node QR detail and retry a centre crop at its native scale.
  async function decodeSource(source,width,height,canvas){
    canvas=canvas||document.createElement('canvas');var ctx=canvas.getContext('2d',{willReadFrequently:true});
    var side=Math.min(width,height),regions=[[0,0,width,height,1600],[(width-side)/2,(height-side)/2,side,side,1200],[0,0,width,height,800]];
    for(var i=0;i<regions.length;i++){var r=regions[i],scale=Math.min(1,r[4]/Math.max(r[2],r[3]));canvas.width=Math.max(1,Math.round(r[2]*scale));canvas.height=Math.max(1,Math.round(r[3]*scale));ctx.imageSmoothingEnabled=false;ctx.drawImage(source,r[0],r[1],r[2],r[3],0,0,canvas.width,canvas.height);var pixels=ctx.getImageData(0,0,canvas.width,canvas.height),text=await decodePixelsAsync(pixels.data,canvas.width,canvas.height);if(text)return text;}
    return null;
  }
  async function decodePixelsAsync(data,width,height){
    if(typeof Worker==='function')return workerPixels(data,width,height);
    if(typeof ZyxQrAdvanced!=='undefined'){var text=await ZyxQrAdvanced.decode({data:data,width:width,height:height});if(text)return text;}
    return decodePixels(data,width,height);
  }
  // Android WebView may crash its GPU process while binding BarcodeDetector's
  // Play Services provider. JavaScript try/catch cannot catch that native crash.
  // Use the bundled offline worker for both camera frames and image imports.
  async function decodeImageFile(file){
    if(!file||file.size>20*1024*1024)throw Error('请选择 20 MB 以内的二维码图片');
    var url=URL.createObjectURL(file),image=new Image();
    try{await new Promise(function(resolve,reject){image.onload=resolve;image.onerror=function(){reject(Error('图片无法读取，请使用 PNG、JPEG 或 WebP'));};image.src=url;});var text=await decodeSource(image,image.naturalWidth,image.naturalHeight);if(!text)throw Error('未找到二维码，请选择完整原图，或放大二维码后重试');return classify(text);}finally{URL.revokeObjectURL(url);if(!active)releaseDecoder();}
  }
  function chooseCamera(devices){
    var hints=[];
    if(typeof Native!=='undefined'&&typeof Native.cameraHints==='function')try{hints=JSON.parse(Native.cameraHints());}catch(ignore){}
    for(var i=0;i<hints.length;i++){
      var id=String(hints[i]),match=devices.find(function(d){var label=(d.label||'').toLowerCase();return label.indexOf(('camera '+id+',').toLowerCase())>=0||label.indexOf(('camera2 '+id+',').toLowerCase())>=0||label===id;});
      if(match)return match;
    }
    return devices.find(function(d){return /back|rear|environment|后置|背面/i.test(d.label||'');})||devices[0];
  }
  function stop(after){if(!active){releaseDecoder();if(after)after();return;}var old=active;active=null;old.cancelled=true;if(old.resizeObserver)old.resizeObserver.disconnect();if(old.positionSweep&&typeof window!=='undefined')window.removeEventListener('resize',old.positionSweep);releaseDecoder();clearTimeout(old.timer);if(old.stream)old.stream.getTracks().forEach(function(t){t.stop();});var done=function(){old.dialog.remove();if(typeof after==='function')after();};if(typeof ZyxDialogMotion!=='undefined')ZyxDialogMotion.close(old.dialog,done);else{if(old.dialog.open)old.dialog.close();done();}}
  function pause(){if(!active)return;var c=active;c.paused=true;releaseDecoder();c.dialog.setAttribute('data-camera','paused');c.generation++;clearTimeout(c.timer);if(c.stream){c.stream.getTracks().forEach(function(t){t.stop();});c.stream=null;}c.dialog.querySelector('.qr-status').textContent='相机已暂停，返回后会继续扫描。';}
  function resume(){if(!active||!active.paused)return;var c=active;c.paused=false;if(c.wanted&&!c.starting)c.startCamera();}
  function open(options){
    stop();options=options||{};var dialog=document.createElement('dialog');dialog.className='qr-dialog';dialog.setAttribute('aria-label','扫码导入');
    dialog.innerHTML='<div class="qr-preview"><video playsinline muted></video><div class="qr-placeholder" aria-hidden="true"></div><div class="qr-beam-track" aria-hidden="true"><div class="qr-sweep"><svg class="qr-beam" viewBox="0 0 1000 80" preserveAspectRatio="none"><defs><linearGradient id="qr-glow-y" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2d79ff" stop-opacity="0"/><stop offset=".58" stop-color="#167eff" stop-opacity=".08"/><stop offset=".93" stop-color="#009dff" stop-opacity=".42"/><stop offset="1" stop-color="#25dfff" stop-opacity=".8"/></linearGradient><linearGradient id="qr-glow-x"><stop offset="0" stop-color="white" stop-opacity="0"/><stop offset=".18" stop-color="white" stop-opacity=".15"/><stop offset=".5" stop-color="white"/><stop offset=".82" stop-color="white" stop-opacity=".15"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient><mask id="qr-glow-mask"><rect width="1000" height="80" fill="url(#qr-glow-x)"/></mask></defs><g mask="url(#qr-glow-mask)"><rect class="qr-light-halo" width="1000" height="79" fill="url(#qr-glow-y)"/><path d="M0 79 Q250 79 500 75 Q750 79 1000 79 Z" fill="#acffff"/><path d="M0 79 H1000" stroke="#45dfff" stroke-width="1"/></g></svg></div></div></div><div class="qr-heading"><button type="button" data-qr="close" aria-label="返回"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 5-7 7 7 7"/></svg></button><h2>扫一扫</h2><span class="qr-brand">自由行</span></div><div class="qr-feedback"><p class="qr-status" role="status" aria-live="polite" hidden></p><button type="button" data-qr="camera" hidden>重新开启相机</button></div><div class="qr-actions"><button type="button" data-qr="image"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="3" width="26" height="26" rx="5"/><circle cx="22" cy="10" r="2.5"/><path d="m4 23 8-9 7 8 4-4 6 7"/></svg><span>相册</span></button></div><input type="file" accept="image/*" hidden><p class="qr-note">仅在本机识别</p>';
    document.body.appendChild(dialog);if(typeof ZyxDialogMotion!=='undefined')ZyxDialogMotion.show(dialog);else dialog.showModal();var current={dialog:dialog,cancelled:false,stream:null,timer:null,paused:false,starting:false,wanted:false,generation:0};active=current;
    var status=dialog.querySelector('.qr-status'),video=dialog.querySelector('video'),placeholder=dialog.querySelector('.qr-placeholder'),input=dialog.querySelector('input'),cameraButton=dialog.querySelector('[data-qr="camera"]');
    // End the visible sweep just above the album control, in every orientation.
    current.positionSweep=function(){
      var preview=dialog.querySelector('.qr-preview'),album=dialog.querySelector('.qr-actions'),track=dialog.querySelector('.qr-beam-track');
      if(current.cancelled||typeof preview.offsetTop!=='number'||typeof album.offsetTop!=='number')return;
      // Layout coordinates remain stable during the dialog opening scale animation.
      track.style.bottom=Math.max(0,preview.offsetTop+preview.clientHeight-album.offsetTop+14)+'px';
    };
    current.positionSweep();
    if(typeof ResizeObserver==='function'){current.resizeObserver=new ResizeObserver(current.positionSweep);current.resizeObserver.observe(dialog.querySelector('.qr-preview'));current.resizeObserver.observe(dialog.querySelector('.qr-actions'));}
    if(typeof window!=='undefined')window.addEventListener('resize',current.positionSweep);
    function fail(error){if(current.cancelled)return;dialog.setAttribute('data-camera',current.stream?'running':'error');status.hidden=false;cameraButton.hidden=!!current.stream;status.textContent=error.message||String(error);if(options.onError)options.onError(status.textContent);}
    function cameraLost(){
      if(current.cancelled||current.paused||!current.stream)return;
      current.wanted=false;current.generation++;clearTimeout(current.timer);current.timer=null;releaseDecoder();
      var stream=current.stream;current.stream=null;stream.getTracks().forEach(function(t){t.stop();});video.srcObject=null;placeholder.hidden=false;
      fail(Error('相机无法启动，请重试或选择图片识别。'));
    }
    function found(result){if(current.cancelled)return;status.textContent='已识别，正在打开导入确认…';stop(function(){if(options.onResult)options.onResult(result);});}
    dialog.addEventListener('cancel',function(e){e.preventDefault();stop();});dialog.querySelector('[data-qr="close"]').onclick=function(){stop();};
    dialog.querySelector('[data-qr="image"]').onclick=function(){input.click();};
    input.onchange=async function(){if(!input.files||!input.files[0])return;status.hidden=false;status.textContent='正在识别图片…';try{found(await decodeImageFile(input.files[0]));}catch(e){fail(e);}finally{input.value='';}};
    current.startCamera=async function(){
      current.wanted=true;if(current.cancelled||current.paused||current.stream||current.starting)return;
      if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){fail(Error('当前设备无法使用相机，请选择二维码图片'));return;}status.hidden=true;cameraButton.hidden=true;dialog.setAttribute('data-camera','starting');current.starting=true;var generation=++current.generation;cameraButton.disabled=true;status.textContent='正在请求相机权限…';
      try{
        // Avoid WebRTC choosing an auxiliary vendor camera for an ideal rear-facing request.
        // Prefer the first enumerated rear camera, then the browser's first camera.
        var videoOptions={width:{ideal:1280},height:{ideal:720},frameRate:{ideal:24,max:30}},selected;
        if(typeof navigator.mediaDevices.enumerateDevices==='function')try{
          var devices=(await navigator.mediaDevices.enumerateDevices()).filter(function(d){return d.kind==='videoinput';});
          selected=chooseCamera(devices);
          if(selected&&selected.deviceId&&selected.deviceId!=='default')videoOptions.deviceId={exact:selected.deviceId};
        }catch(ignore){}
        if(current.cancelled||current.paused||generation!==current.generation)return;
        var stream;try{stream=await navigator.mediaDevices.getUserMedia({video:videoOptions,audio:false});}catch(e){if(e.name!=='OverconstrainedError'&&e.name!=='NotFoundError')throw e;stream=await navigator.mediaDevices.getUserMedia({video:true,audio:false});}
        if(current.cancelled||current.paused||generation!==current.generation){stream.getTracks().forEach(function(t){t.stop();});return;}current.stream=stream;
        // Labels are hidden before the first WebView permission grant. Re-select
        // once after permission so a warm-up/default camera cannot become sticky.
        var available=null;
        if(typeof navigator.mediaDevices.enumerateDevices==='function')try{available=(await navigator.mediaDevices.enumerateDevices()).filter(function(d){return d.kind==='videoinput';});}catch(ignore){}
        if(current.cancelled||current.paused||generation!==current.generation){stream.getTracks().forEach(function(t){t.stop();});return;}
        var preferred=available&&chooseCamera(available),track=stream.getVideoTracks?stream.getVideoTracks()[0]:null,settings=track&&track.getSettings?track.getSettings():{};
        if(preferred&&preferred.deviceId&&preferred.deviceId!=='default'&&settings.deviceId&&settings.deviceId!==preferred.deviceId){
          stream.getTracks().forEach(function(t){t.stop();});current.stream=null;videoOptions.deviceId={exact:preferred.deviceId};
          stream=await navigator.mediaDevices.getUserMedia({video:videoOptions,audio:false});
          if(current.cancelled||current.paused||generation!==current.generation){stream.getTracks().forEach(function(t){t.stop();});return;}current.stream=stream;
        }
var cameraTrack=stream.getVideoTracks?stream.getVideoTracks()[0]:null;if(cameraTrack&&typeof cameraTrack.addEventListener==='function')cameraTrack.addEventListener('ended',cameraLost,{once:true});status.hidden=true;cameraButton.hidden=true;video.srcObject=stream;await video.play();if(!current.paused&&!current.cancelled&&generation===current.generation)dialog.setAttribute('data-camera','running');placeholder.hidden=true;status.textContent='对准二维码，识别后会进入导入确认。';cameraButton.textContent='正在扫描';
        var canvas=document.createElement('canvas'),started=Date.now(),lastError='';
        async function frame(){
          if(current.cancelled||current.paused||generation!==current.generation||!current.stream)return;
          if(Date.now()-started>5000&&(video.videoWidth<16||video.videoHeight<16)){cameraLost();return;}
          try{if(video.readyState>=2&&video.videoWidth){var text=await decodeSource(video,video.videoWidth,video.videoHeight,canvas);if(current.cancelled||current.paused||generation!==current.generation)return;if(text){try{var result=classify(text);}catch(e){lastError=e.message;status.hidden=false;status.textContent=lastError;}if(result){found(result);return;}}}}
          catch(e){if(current.cancelled||current.paused||generation!==current.generation)return;status.hidden=false;status.textContent='识别暂未成功，正在重试；也可选择二维码原图。';}
          finally{if(!current.cancelled&&!current.paused&&generation===current.generation&&current.stream)current.timer=setTimeout(frame,180);}
        }
        frame();
      }catch(e){if(current.stream){current.stream.getTracks().forEach(function(t){t.stop();});current.stream=null;}fail(Error(e.name==='NotAllowedError'?'相机权限未开启，可在系统设置中允许，或使用图片识别。':'相机无法启动，请重试或选择图片识别。'));}
      finally{current.starting=false;cameraButton.disabled=false;if(!current.stream){cameraButton.textContent='重新开启相机';if(!current.cancelled&&!current.paused&&current.wanted&&generation!==current.generation)current.startCamera();}}
    };
    cameraButton.onclick=function(){current.paused=false;current.startCamera();};current.startCamera();
  }
  if(typeof document!=='undefined'){document.addEventListener('visibilitychange',function(){if(document.hidden)pause();else resume();});if(typeof window!=='undefined')window.addEventListener('pagehide',function(){stop();});}
  return {classify:classify,decodePixels:decodePixels,decodeSource:decodeSource,decodePixelsAsync:decodePixelsAsync,decodeImageFile:decodeImageFile,open:open,stop:stop,pause:pause,resume:resume};
});
