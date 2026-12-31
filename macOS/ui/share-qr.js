(function(root){
  'use strict';
  function matrix(text){
    if(typeof qrcode!=='function')throw Error('二维码组件未加载');
    if(qrcode.stringToBytesFuncs&&qrcode.stringToBytesFuncs['UTF-8'])qrcode.stringToBytes=qrcode.stringToBytesFuncs['UTF-8'];
    try{var code=qrcode(0,'M');code.addData(text);code.make();return code;}catch(e){throw Error('节点配置过长，无法生成单张二维码，请复制到剪贴板。');}
  }
  function image(text){var code=matrix(text),size=code.getModuleCount(),scale=Math.max(3,Math.min(8,Math.floor(480/(size+8)))),canvas=document.createElement('canvas');canvas.width=canvas.height=(size+8)*scale;var ctx=canvas.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#000000';for(var y=0;y<size;y++)for(var x=0;x<size;x++)if(code.isDark(y,x))ctx.fillRect((x+4)*scale,(y+4)*scale,scale,scale);return canvas.toDataURL('image/png');}
  root.ZyxShareQr={matrix:matrix,image:image};
})(typeof globalThis!=='undefined'?globalThis:window);
