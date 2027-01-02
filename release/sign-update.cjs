'use strict';
// Run once with --init. Never distribute the encrypted private key or its passphrase.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.dirname(__dirname), android=path.join(root,'自由行安卓版-蓝光版');
const keyDir=path.join(android,'.signing'),keyFile=path.join(keyDir,'update-key.pem');
const pubFile=path.join(__dirname,'update-public.pem');
const passphrase=fs.readFileSync(path.join(keyDir,'password.txt'),'utf8').trim();
if(!passphrase)throw Error('Missing signing passphrase');
if(process.argv[2]==='--init'){
  if(fs.existsSync(pubFile)||fs.existsSync(keyFile))throw Error('Update signing identity already exists');
  const {privateKey,publicKey}=crypto.generateKeyPairSync('rsa',{modulusLength:3072});
  fs.writeFileSync(keyFile,privateKey.export({type:'pkcs8',format:'pem',cipher:'aes-256-cbc',passphrase}),{mode:0o600,flag:'wx'});
  fs.writeFileSync(pubFile,publicKey.export({type:'spki',format:'pem'}),{flag:'wx'});
  process.exit(0);
}
async function main(){
  const [dir,tag,notesFile]=process.argv.slice(2);
  if(!/^build-\d{8}\.\d+$/.test(tag)||!notesFile)throw Error('Usage: node release/sign-update.cjs DIRECTORY build-YYYYMMDD.N NOTES_FILE');
  const notes=fs.readFileSync(notesFile,'utf8').replace(/^\uFEFF/,'').trim();
  if(!notes||notes.length>4000)throw Error('Missing or too long release notes');
  const readVersion=name=>JSON.parse(fs.readFileSync(path.join(root,name,'package.json'))).version;
  const win=readVersion('自由行-蓝光版'),mac=readVersion('macOS');
  const manifest=fs.readFileSync(path.join(android,'AndroidManifest.xml'),'utf8');
  const phone=manifest.match(/versionName="([^"]+)"/)[1],code=Number(manifest.match(/versionCode="(\d+)"/)[1]);
  const files={};
  for(const [platform,version,name] of [
    ['win-x64',win,'Ziyouxing-Blueglass-Setup-'+win+'-x64.exe'],
    ...['arm64','x64'].map(arch=>['mac-'+arch,mac,'Ziyouxing-'+mac+'-macOS-'+arch+'.zip']),
    ...['arm64-v8a','universal'].map(abi=>['android-'+abi,phone,'Ziyouxing-Blueglass-Android-'+phone+'-'+abi+'.apk'])
  ]){
    const file=path.join(dir,name),size=fs.statSync(file).size;
    if(size<1024||size>536870912)throw Error('Unexpected size '+name);
    const hash=crypto.createHash('sha256');
    for await(const chunk of fs.createReadStream(file))hash.update(chunk);
    files[platform]={version,name,size,sha256:hash.digest('hex'),...(platform.startsWith('android-')?{code}:{})};
  }
  const data=Buffer.from(JSON.stringify({schema:1,tag,notes,files}));
  const signature=crypto.sign('sha256',data,{key:fs.readFileSync(keyFile),passphrase});
  if(!crypto.verify('sha256',data,fs.readFileSync(pubFile),signature))throw Error('Wrong update signing key');
  fs.writeFileSync(path.join(dir,'updates.json'),JSON.stringify({data:data.toString('base64'),signature:signature.toString('base64')})+'\n');
  console.log('Signed',tag,Object.keys(files).length,'packages');
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
