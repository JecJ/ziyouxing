const fs=require('node:fs'),path=require('node:path'),esbuild=require('esbuild');
const root=path.resolve(__dirname,'..'),pkg=path.join(root,'node_modules/zxing-wasm');
const wasm=fs.readFileSync(path.join(pkg,'dist/reader/zxing_reader.wasm')).toString('base64');
const wrapper=`
(function(){
var binary=null,available=true;
window.ZyxQrAdvanced={decode:async function(data){
 if(!available)return null;
 try{
  if(!binary){var raw=atob(${JSON.stringify(wasm)});binary=new Uint8Array(raw.length);for(var i=0;i<raw.length;i++)binary[i]=raw.charCodeAt(i);
   ZXingWASM.prepareZXingModule({overrides:{wasmBinary:binary,locateFile:function(){return 'embedded-zxing-reader.wasm';}}});}
  var results=await ZXingWASM.readBarcodes(data,{formats:['QRCode'],tryHarder:true,tryRotate:true,tryInvert:true,textMode:'Plain',maxNumberOfSymbols:1});
  return results.length?results[0].text:null;
 }catch(e){available=false;window.ZyxQrAdvanced.lastError=e.message;return null;}
}};
})();`;
const input=fs.readFileSync(path.join(pkg,'dist/iife/reader/index.js'),'utf8')+wrapper;
const out=esbuild.transformSync(input,{target:'chrome70',legalComments:'inline',minify:true}).code;
for(const base of ['ui/vendor','../自由行安卓版/assets/web/vendor']){
 if(!fs.existsSync(path.resolve(root,base)))continue;
 fs.writeFileSync(path.resolve(root,base,'zxing-reader.js'),out);
 fs.copyFileSync(path.join(pkg,'LICENSE'),path.resolve(root,base,'zxing-wasm-LICENSE.txt'));
}
console.log('Bundled offline ZXing-C++ reader for Windows and Android');


