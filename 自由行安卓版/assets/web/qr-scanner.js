(function(root,factory){var api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ZyxQr=api;})(typeof globalThis!=='undefined'?globalThis:window,function(){
  'use strict';
  var active=null;
  function classify(text){
    text=String(text||'').trim();if(!text||text.length>1024*1024)throw Error('二维码内容为空或过长');
    var wrap=/^(clash|clashmeta|mihomo):\/\/install-config/i.test(text);
    if(wrap){var link=new URL(text),url=link.searchParams.get('url');if(!url)throw Error('二维码中缺少订阅地址');var result=classify(url);if(result.kind!=='subscription')throw Error('订阅二维码中的地址无效');result.name=link.searchParams.get('name')||'';return result;}
    if(/^https?:\/\//i.test(text)){var u=new URL(text);if(!u.hostname)throw Error('二维码地址无效');return {kind:u.username||u.password?'node':'subscription',value:text,name:''};}
    if(/^(vless|vmess|trojan|ss|ssr|hy2|hysteria2|hysteria|tuic|socks5|anytls|wireguard):\/\//i.test(text)||/^proxies\s*:/.test(text))return {kind:'node',value:text,name:''};
    if(/^\{/.test(text)){try{var config=JSON.parse(text);if(Array.isArray(config.proxies)||Array.isArray(config.outbounds))return {kind:'node',value:text,name:''};}catch(ignore){}}
    throw Error('未识别为支持的节点或订阅二维码');
  }
  function decodePixels(data,width,height){if(typeof jsQR!=='function')throw Error('二维码识别组件未加载');var result=jsQR(data,width,height,{inversionAttempts:'attemptBoth'});return result?result.data:null;}
  async function decodeImageFile(file){
    if(!file||file.size>20*1024*1024)throw Error('请选择 20 MB 以内的二维码图片');
    var url=URL.createObjectURL(file),image=new Image();
    try{await new Promise(function(resolve,reject){image.onload=resolve;image.onerror=function(){reject(Error('图片无法读取，请使用 PNG、JPEG 或 WebP'));};image.src=url;});
      var scale=Math.min(1,2048/Math.max(image.naturalWidth,image.naturalHeight)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));var ctx=canvas.getContext('2d');ctx.drawImage(image,0,0,canvas.width,canvas.height);var pixels=ctx.getImageData(0,0,canvas.width,canvas.height),text=decodePixels(pixels.data,canvas.width,canvas.height);if(!text)throw Error('未找到二维码，请使用清晰、完整的图片');return classify(text);
    }finally{URL.revokeObjectURL(url);}
  }
  function stop(){if(!active)return;var old=active;active=null;old.cancelled=true;clearTimeout(old.timer);if(old.stream)old.stream.getTracks().forEach(function(t){t.stop();});ZyxDialogMotion.close(old.dialog,function(){old.dialog.remove();});}
  function pause(){if(!active)return;active.paused=true;clearTimeout(active.timer);if(active.stream){active.stream.getTracks().forEach(function(t){t.stop();});active.stream=null;}var status=active.dialog.querySelector('.qr-status');if(status)status.textContent='相机已暂停，可重新开启或从图片识别。';}
  function open(options){
    stop();var dialog=document.createElement('dialog');dialog.className='qr-dialog';dialog.setAttribute('aria-label','扫码导入');
    dialog.innerHTML='<div class="qr-heading"><h2>扫码导入</h2><button type="button" data-qr="close" aria-label="关闭">×</button></div><div class="qr-preview"><video playsinline muted></video><div class="qr-placeholder">将节点或订阅二维码放入画面</div></div><p class="qr-status" role="status">可开启相机扫描，也可选择二维码图片。</p><div class="qr-actions"><button type="button" class="primary" data-qr="camera">开启相机扫描</button><button type="button" data-qr="image">从图片识别</button></div><input type="file" accept="image/*" hidden><p class="qr-note">在本机识别二维码，识别后确认导入。</p>';
    document.body.appendChild(dialog);ZyxDialogMotion.show(dialog);var current={dialog:dialog,cancelled:false,stream:null,timer:null};active=current;
    var status=dialog.querySelector('.qr-status'),video=dialog.querySelector('video'),placeholder=dialog.querySelector('.qr-placeholder'),input=dialog.querySelector('input');
    function fail(error){status.textContent=error.message||String(error);if(options.onError)options.onError(error.message||String(error));}
    function found(result){if(current.cancelled)return;stop();options.onResult(result);}
    dialog.addEventListener('cancel',function(e){e.preventDefault();stop();});
    dialog.querySelector('[data-qr="close"]').onclick=stop;
    dialog.querySelector('[data-qr="image"]').onclick=function(){input.click();};
    input.onchange=async function(){if(!input.files||!input.files[0])return;status.textContent='正在识别图片…';try{found(await decodeImageFile(input.files[0]));}catch(e){fail(e);}finally{input.value='';}};
    dialog.querySelector('[data-qr="camera"]').onclick=async function(){
      if(current.stream||current.starting)return;if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){fail(Error('当前设备无法使用相机，请选择二维码图片'));return;}current.starting=true;current.paused=false;var cameraButton=dialog.querySelector('[data-qr="camera"]');cameraButton.disabled=true;
      status.textContent='正在请求相机权限…';
      try{var stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},audio:false});if(current.cancelled||current.paused){stream.getTracks().forEach(function(t){t.stop();});return;}current.stream=stream;video.srcObject=stream;await video.play();placeholder.hidden=true;status.textContent='对准二维码，识别后会进入导入确认。';
        var canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
        function frame(){if(current.cancelled||current.paused)return;if(video.readyState>=2&&video.videoWidth){var scale=Math.min(1,960/video.videoWidth);canvas.width=Math.round(video.videoWidth*scale);canvas.height=Math.round(video.videoHeight*scale);ctx.drawImage(video,0,0,canvas.width,canvas.height);var data=ctx.getImageData(0,0,canvas.width,canvas.height),text=decodePixels(data.data,canvas.width,canvas.height);if(text){try{found(classify(text));return;}catch(e){status.textContent=e.message;}}}current.timer=setTimeout(frame,200);}frame();
      }catch(e){if(current.stream){current.stream.getTracks().forEach(function(t){t.stop();});current.stream=null;}fail(Error(e.name==='NotAllowedError'?'相机权限未开启，可在系统设置中允许，或使用图片识别。':'相机无法启动，请关闭其他占用相机的程序，或选择图片识别。'));}finally{current.starting=false;cameraButton.disabled=false;}
    };
  }
  if(typeof document!=='undefined'){document.addEventListener('visibilitychange',function(){if(document.hidden)pause();});if(typeof window!=='undefined')window.addEventListener('pagehide',stop);}
  return {classify:classify,decodePixels:decodePixels,decodeImageFile:decodeImageFile,open:open,stop:stop,pause:pause};
});
