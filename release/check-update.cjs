'use strict';
const fs=require('node:fs'),promises=fs.promises,crypto=require('node:crypto');
const path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const root=path.dirname(__dirname);
const [dir,tag]=process.argv.slice(2);
const envelope=JSON.parse(fs.readFileSync(path.join(dir,'updates.json')));
const data=Buffer.from(envelope.data,'base64');
const key=fs.readFileSync(path.join(__dirname,'update-public.pem'));
assert(crypto.verify('sha256',data,key,Buffer.from(envelope.signature,'base64')));
const doc=JSON.parse(data);
assert.equal(doc.tag,tag);
assert.equal(doc.schema,1);
assert.equal(Object.keys(doc.files).length,5);
const android=path.join(root,'自由行安卓版-蓝光版');
const androidCode=fs.readFileSync(path.join(android,'src/app/ziyouxing/android/AppUpdates.java'),'utf8');
const embedded=crypto.createPublicKey(key).export({type:'spki',format:'der'}).toString('base64');
assert(androidCode.includes('"'+embedded+'"'));
async function hash(file){
 const h=crypto.createHash('sha256');
 for await(const chunk of fs.createReadStream(file))h.update(chunk);
 return h.digest('hex');
}
async function main(){
 const manifest=fs.readFileSync(path.join(android,'AndroidManifest.xml'),'utf8');
 for(const abi of ['arm64-v8a','universal']){
   const entry=doc.files['android-'+abi];
   assert.equal(entry.name,'Ziyouxing-Blueglass-Android-'+entry.version+'-'+abi+'.apk');
   assert(manifest.includes('versionCode="'+entry.code+'"')&&manifest.includes('versionName="'+entry.version+'"'));
 }
 for(const entry of Object.values(doc.files)){
   assert.equal(path.basename(entry.name),entry.name);
   const file=path.join(dir,entry.name);
   assert.equal(fs.statSync(file).size,entry.size);
   assert.equal(await hash(file),entry.sha256);
   console.log('Verified',entry.name);
 }
 for(const platform of ['win-x64','mac-arm64','mac-x64']){
   const mac=platform.startsWith('mac');
   const mod=require(path.join(root,mac?'macOS':'自由行-蓝光版','src/updates.cjs'));
   const entry=mod.verified(envelope,tag,platform);
   const temp=await promises.mkdtemp(path.join(os.tmpdir(),'zyx-feed-'));
   // Exercise the real downloader with the package stream, without invoking an OS installer.
   const source=path.join(dir,entry.name);
   const cached=path.join(temp,entry.name);
   let quit=false;
   const instance=mod.create({dir:temp,current:mac?'1.1.12-mac.13':'0.1.20',platform,quit:()=>{quit=true},
     fetch:async(url,options)=>{
       if(url==='https://api.github.com/repos/JecJ/ziyouxing/releases/latest')return Response.json({tag_name:tag});
       if(url==='https://github.com/JecJ/ziyouxing/releases/download/'+tag+'/updates.json')return Response.json(envelope);
       assert.equal(url,entry.url);
       return new Response(fs.createReadStream(source));
     }});
   async function run(cmd){
     let r=instance.action({cmd});
     const limit=Date.now()+90000;
     while(['checking','downloading','installing'].includes(r.phase)&&!quit&&Date.now()<limit){
       await new Promise(res=>setTimeout(res,30));r=instance.action({cmd:'status'});
     }
     return r;
   }
   assert.equal((await run('check')).phase,'available');
   assert.equal((await run('download')).phase,'ready');
   assert.equal(await hash(cached),entry.sha256);
   await promises.truncate(cached,50);
   assert.equal((await run('install')).error,'verify');
   assert(!quit);
   await promises.unlink(cached);
   await promises.rmdir(temp);
   console.log(platform,'download verified and post-download tampering blocked');
 }
}
main().catch(e=>{console.error(e);process.exitCode=1});
