(function(root,factory){var api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ZyxQr=api;})(typeof globalThis!=='undefined'?globalThis:window,function(){
  'use strict';
  var active=null;
  function classify(text){
    text=String(text||'').replace(/^\uFEFF/,'').trim();if(!text||text.length>1024*1024)throw Error('二维码内容为空或过长');
    if(/^(clash|clashmeta|mihomo):\/\/install-config/i.test(text)){var link=new URL(text),url=link.searchParams.get('url');if(!url)throw Error('二维码中缺少订阅地址');var result=classify(url);if(result.kind!=='subscription')throw Error('订阅二维码中的地址无效');result.name=link.searchParams.get('name')||'';return result;}
    if(/^https?:\/\//i.test(text)){var u=new URL(text);if(!u.hostname)throw Error('二维码地址无效');return {kind:u.username||u.password?'node':'subscription',value:text,name:''};}
    if(/^(vless|vmess|trojan|ss|ssr|hy2|hysteria2|hysteria|tuic|socks5|anytls|wireguard):\/\//i.test(text)||/^proxies\s*:/.test(text))return {kind:'node',value:text,name:''};
    if(/^\{/.test(text)){try{var config=JSON.parse(text);if(Array.isArray(config.proxies)||Array.isArray(config.outbounds))return {kind:'node',value:text,name:''};}catch(ignore){}}
    throw Error('已识别二维码，但内容不是支持的节点或订阅链接');
  }
  function decodePixels(data,width,height){if(typeof jsQR!=='function')throw Error('二维码识别组件未加载');var result=jsQR(data,width,height,{inversionAttempts:'attemptBoth'});return result?result.data:null;}
  // Preserve dense node QR detail and retry a centre crop at its native scale.
  async function decodeSource(source,width,height,canvas){
    canvas=canvas||document.createElement('canvas');var ctx=canvas.getContext('2d',{willReadFrequently:true});
    var side=Math.min(width,height),regions=[[0,0,width,height,1600],[(width-side)/2,(height-side)/2,side,side,1200],[0,0,width,height,800]];
    for(var i=0;i<regions.length;i++){var r=regions[i],scale=Math.min(1,r[4]/Math.max(r[2],r[3]));canvas.width=Math.max(1,Math.round(r[2]*scale));canvas.height=Math.max(1,Math.round(r[3]*scale));ctx.imageSmoothingEnabled=false;ctx.drawImage(source,r[0],r[1],r[2],r[3],0,0,canvas.width,canvas.height);var pixels=ctx.getImageData(0,0,canvas.width,canvas.height),text=await decodePixelsAsync(pixels.data,canvas.width,canvas.height);if(text)return text;}
    return null;
  }
  async function decodePixelsAsync(data,width,height){
    if(typeof ZyxQrAdvanced!=='undefined'){var text=await ZyxQrAdvanced.decode({data:data,width:width,height:height});if(text)return text;}
    return decodePixels(data,width,height);
  }
  async function nativeText(source){
    if(typeof BarcodeDetector!=='function')return null;
    try{var detector=new BarcodeDetector({formats:['qr_code']}),codes=await Promise.race([detector.detect(source),new Promise(function(resolve){setTimeout(function(){resolve([]);},700);})]);return codes.length?codes[0].rawValue:null;}catch(ignore){return null;}
  }
  async function decodeImageFile(file){
    if(!file||file.size>20*1024*1024)throw Error('请选择 20 MB 以内的二维码图片');
    var url=URL.createObjectURL(file),image=new Image();
    try{await new Promise(function(resolve,reject){image.onload=resolve;image.onerror=function(){reject(Error('图片无法读取，请使用 PNG、JPEG 或 WebP'));};image.src=url;});var text=await nativeText(image)||await decodeSource(image,image.naturalWidth,image.naturalHeight);if(!text)throw Error('未找到二维码，请选择完整原图，或放大二维码后重试');return classify(text);}finally{URL.revokeObjectURL(url);}
  }
  function stop(after){if(!active){if(after)after();return;}var old=active;active=null;old.cancelled=true;clearTimeout(old.timer);if(old.stream)old.stream.getTracks().forEach(function(t){t.stop();});var done=function(){old.dialog.remove();if(typeof after==='function')after();};if(typeof ZyxDialogMotion!=='undefined')ZyxDialogMotion.close(old.dialog,done);else{if(old.dialog.open)old.dialog.close();done();}}
  function pause(){if(!active)return;var c=active;c.paused=true;c.generation++;clearTimeout(c.timer);if(c.stream){c.stream.getTracks().forEach(function(t){t.stop();});c.stream=null;}c.dialog.querySelector('.qr-status').textContent='相机已暂停，返回后会继续扫描。';}
  function resume(){if(!active||!active.paused)return;var c=active;c.paused=false;if(c.wanted&&!c.starting)c.startCamera();}
  function open(options){
    stop();options=options||{};var dialog=document.createElement('dialog');dialog.className='qr-dialog';dialog.setAttribute('aria-label','扫码导入');
    dialog.innerHTML='<div class="qr-heading"><h2>扫码导入</h2><button type="button" data-qr="close" aria-label="关闭">×</button></div><div class="qr-preview"><video playsinline muted></video><div class="qr-placeholder">将节点或订阅二维码完整放入画面</div></div><p class="qr-status" role="status">正在开启相机，也可以从图片识别。</p><div class="qr-actions"><button type="button" class="primary" data-qr="camera">开启相机扫描</button><button type="button" data-qr="image">从图片识别</button></div><input type="file" accept="image/*" hidden><p class="qr-note">在本机识别二维码，识别后确认导入。</p>';
    document.body.appendChild(dialog);if(typeof ZyxDialogMotion!=='undefined')ZyxDialogMotion.show(dialog);else dialog.showModal();var current={dialog:dialog,cancelled:false,stream:null,timer:null,paused:false,starting:false,wanted:false,generation:0};active=current;
    var status=dialog.querySelector('.qr-status'),video=dialog.querySelector('video'),placeholder=dialog.querySelector('.qr-placeholder'),input=dialog.querySelector('input'),cameraButton=dialog.querySelector('[data-qr="camera"]');
    function fail(error){if(current.cancelled)return;status.textContent=error.message||String(error);if(options.onError)options.onError(status.textContent);}
    function found(result){if(current.cancelled)return;status.textContent='已识别，正在打开导入确认…';stop(function(){if(options.onResult)options.onResult(result);});}
    dialog.addEventListener('cancel',function(e){e.preventDefault();stop();});dialog.querySelector('[data-qr="close"]').onclick=function(){stop();};
    dialog.querySelector('[data-qr="image"]').onclick=function(){input.click();};
    input.onchange=async function(){if(!input.files||!input.files[0])return;status.textContent='正在识别图片…';try{found(await decodeImageFile(input.files[0]));}catch(e){fail(e);}finally{input.value='';}};
    current.startCamera=async function(){
      current.wanted=true;if(current.cancelled||current.paused||current.stream||current.starting)return;
      if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){fail(Error('当前设备无法使用相机，请选择二维码图片'));return;}current.starting=true;var generation=++current.generation;cameraButton.disabled=true;status.textContent='正在请求相机权限…';
      try{
        var stream;try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}},audio:false});}catch(e){if(e.name!=='OverconstrainedError'&&e.name!=='NotFoundError')throw e;stream=await navigator.mediaDevices.getUserMedia({video:true,audio:false});}
        if(current.cancelled||current.paused||generation!==current.generation){stream.getTracks().forEach(function(t){t.stop();});return;}current.stream=stream;video.srcObject=stream;await video.play();placeholder.hidden=true;status.textContent='对准二维码，识别后会进入导入确认。';cameraButton.textContent='正在扫描';
        var canvas=document.createElement('canvas'),started=Date.now(),lastError='';
        async function frame(){
          if(current.cancelled||current.paused||generation!==current.generation||!current.stream)return;
          try{if(video.readyState>=2&&video.videoWidth){var text=await nativeText(video);if(!text)text=await decodeSource(video,video.videoWidth,video.videoHeight,canvas);if(current.cancelled||current.paused||generation!==current.generation)return;if(text){try{var result=classify(text);}catch(e){lastError=e.message;status.textContent=lastError;}if(result){found(result);return;}}else if(!lastError&&Date.now()-started>8000)status.textContent='仍在扫描，请放大二维码并保持完整清晰；也可从原图识别。';}}
          catch(e){status.textContent='识别暂未成功，正在重试；也可选择二维码原图。';}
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
