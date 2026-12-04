// All expensive QR decoding stays off the WebView UI/animation thread.
'use strict';
self.window=self;
importScripts('vendor/zxing-reader.js','vendor/jsQR.js');
self.onmessage=async function(event){
  var m=event.data;
  try{
    var data=new Uint8ClampedArray(m.pixels),text=await self.ZyxQrAdvanced.decode({data:data,width:m.width,height:m.height});
    if(!text){var result=self.jsQR(data,m.width,m.height,{inversionAttempts:'attemptBoth'});text=result?result.data:null;}
    self.postMessage({id:m.id,text:text||null});
  }catch(e){self.postMessage({id:m.id,error:'二维码识别暂未成功，请重试'});}
};
