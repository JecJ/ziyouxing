const fs=require('node:fs'),path=require('node:path');
const esbuild=require('../tools/web-build/node_modules/esbuild');
const root=path.resolve(__dirname,'..');
const input=fs.readFileSync(path.join(root,'web-src/app.js'),'utf8');
const output=esbuild.transformSync(input,{target:'chrome70',format:'iife',legalComments:'inline'});
fs.writeFileSync(path.join(root,'assets/web/app.js'),output.code);
console.log('Android WebView compatible UI compiled');

const i18n=fs.readFileSync(path.join(root,"web-src/i18n.js"),"utf8");fs.writeFileSync(path.join(root,"assets/web/i18n.js"),esbuild.transformSync(i18n,{target:"chrome70",legalComments:"inline"}).code);
