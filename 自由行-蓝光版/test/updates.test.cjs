'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const crypto=require('node:crypto'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {verified,isNewer,transfer,create}=require('../src/updates.cjs');
const {publicKey,privateKey}=crypto.generateKeyPairSync('rsa',{modulusLength:2048});
const tag='build-20270102.1',bytes=Buffer.alloc(8192,13);
const file={name:'Ziyouxing-Blueglass-Setup-0.1.21-x64.exe',version:'0.1.21',size:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex')};
function sign(item=file){
 const data=Buffer.from(JSON.stringify({schema:1,files:{'win-x64':item},notes:'test',tag}));
 return {data:data.toString('base64'),signature:crypto.sign('sha256',data,privateKey).toString('base64')};
}
test('only a newer release in the correct version family qualifies',()=>{
 assert.ok(isNewer('0.1.21','0.1.20',false));
 assert.ok(isNewer('1.1.12-mac.13','1.1.12-mac.9',true));
 assert.ok(!isNewer('1.1.10-mac.50','1.1.12-mac.13',true));
 assert.ok(!isNewer('0.1.21','0.1.21',false));
 assert.throws(()=>isNewer('1.1.11','1.1.11-mac.1',true));
});
test('a signed feed binds version, tag, platform, digest and exact asset name',()=>{
 const valid=sign();
 assert.equal(verified(valid,tag,'win-x64',publicKey).sha256,file.sha256);
 assert.throws(()=>verified(valid,tag,'win-x64'));
 assert.throws(()=>verified(valid,'build-20270103.1','win-x64',publicKey));
 assert.throws(()=>verified(valid,tag,'mac-arm64',publicKey));
 assert.throws(()=>verified(sign({...file,name:'../app.exe'}),tag,'win-x64',publicKey));
 assert.throws(()=>verified({...valid,data:valid.data.slice(4)},tag,'win-x64',publicKey));
});
test('partial downloads resume, recover from servers ignoring ranges and reject corrupt output',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'zyx-update-'));
 t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 const part=path.join(dir,'test.part'),item=verified(sign(),tag,'win-x64',publicKey);
 const run=fetch=>transfer(fetch,item,part,new AbortController().signal,()=>{});
 await assert.rejects(run(async()=>new Response(bytes.subarray(0,3000))),/incomplete/);
 await assert.rejects(run(async()=>new Response(bytes,{status:206})),/range/);
 await run(async(url,o)=>{
  assert.equal(o.headers.Range,'bytes=3000-');
  return new Response(bytes.subarray(3000),{status:206,headers:{'content-range':'bytes 3000-8191/8192'}});
 });
 assert.deepEqual(await fs.readFile(part),bytes);
 await fs.truncate(part,10);
 await run(async()=>new Response(bytes));assert.deepEqual(await fs.readFile(part),bytes);
 await fs.truncate(part,0);
 await assert.rejects(run(async()=>new Response(Buffer.alloc(bytes.length))),/hash/);
 await assert.rejects(fs.stat(part),/ENOENT/);
});
test('no arbitrary install or unsigned feed via the renderer',async()=>{
 let installed=false;
 const updater=create({platform:'win-x64',current:'0.1.20',quit(){installed=true},
  fetch:async url=>Response.json(url.includes('/latest')?{tag_name:tag}:sign())});
 assert.equal(updater.action({cmd:'install',url:'file:///tmp/x'}).phase,'idle');
 updater.action({cmd:'check'});
 await new Promise(r=>setImmediate(r));
 assert.equal(updater.action({cmd:'status'}).error,'verify');
 assert.equal(installed,false);
});
