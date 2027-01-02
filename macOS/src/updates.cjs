'use strict';
const fs=require('node:fs/promises');
const path=require('node:path');
const crypto=require('node:crypto');
const {spawn,execFile}=require('node:child_process');
const {promisify}=require('node:util');
const base='https://github.com/JecJ/ziyouxing/releases/download/';
const latest='https://api.github.com/repos/JecJ/ziyouxing/releases/latest';
const publicKey=require('node:fs').readFileSync(path.join(__dirname,'update-public.pem'));
const allowed=new Set(['api.github.com','github.com','release-assets.githubusercontent.com','objects.githubusercontent.com']);
function versionParts(version,mac){
  const pattern=mac?/^(\d{1,6})\.(\d{1,6})\.(\d{1,6})-mac\.(\d{1,6})$/:/^(\d{1,6})\.(\d{1,6})\.(\d{1,6})$/;
  const fields=pattern.exec(version);
  if(!fields)throw Error('version');
  return fields.slice(1).map(Number);
}
function isNewer(version,current,mac){
  const next=versionParts(version,mac),local=versionParts(current,mac);
  return next.some((x,i)=>x>local[i]&&next.slice(0,i).every((v,k)=>v===local[k]));
}
function verified(envelope,tag,platform,key=publicKey){
  const data=Buffer.from(envelope.data,'base64');
  if(!crypto.verify('sha256',data,key,Buffer.from(envelope.signature,'base64')))throw Error('signature');
  const doc=JSON.parse(data.toString('utf8'));
  if(doc.schema!==1||doc.tag!==tag||!/^build-\d{8}\.\d+$/.test(tag)||typeof doc.notes!=='string'||doc.notes.length>4000)throw Error('metadata');
  if(!['mac-x64','mac-arm64','win-x64'].includes(platform))throw Error('platform');
  const item=doc.files[platform],mac=platform.startsWith('mac-');
  const {version,name,size,sha256}=item;
  versionParts(version,mac);
  const wanted=mac?'Ziyouxing-'+version+'-macOS-'+platform.slice(4)+'.zip':'Ziyouxing-Blueglass-Setup-'+version+'-x64.exe';
  if(name!==wanted||!Number.isSafeInteger(size)||size<1024||size>536870912||!/^[a-f0-9]{64}$/.test(sha256))throw Error('metadata');
  return {version,name,size,sha256,notes:doc.notes,url:base+tag+'/'+name};
}
async function digest(file){
  const hash=crypto.createHash('sha256');
  for await(const bytes of require('node:fs').createReadStream(file))hash.update(bytes);
  return hash.digest('hex');
}
async function sizeOf(file){
  try{return (await fs.stat(file)).size}catch(e){if(e.code==='ENOENT')return 0;throw e}
}
async function response(fetch,url,offset,signal){
  const headers={'User-Agent':'Ziyouxing-Update','Accept':'application/octet-stream'};
  if(url===latest)headers.Accept='application/vnd.github+json';
  if(offset)headers.Range='bytes='+offset+'-';
  const res=await fetch(url,{signal,headers,credentials:'omit',cache:'no-store',redirect:'follow'});
  const end=new URL(res.url||url);
  if(end.protocol!=='https:'||!allowed.has(end.hostname))throw Error('host');
  return res;
}
async function json(fetch,url,signal){
  const res=await response(fetch,url,0,signal);
  if(res.status!==200)throw Error('http');
  const buffers=[];let total=0;
  for await(const chunk of res.body){
    if((total+=chunk.length)>524288)throw Error('limit');
    buffers.push(chunk);
  }
  return JSON.parse(Buffer.concat(buffers).toString('utf8'));
}
async function transfer(fetch,item,part,signal,progress){
  let offset=await sizeOf(part);
  if(offset>item.size){await fs.unlink(part);offset=0}
  if(offset<item.size){
    const res=await response(fetch,item.url,offset,signal);
    if(res.status===200)offset=0;
    else if(res.status!==206||res.headers.get('content-range')!=='bytes '+offset+'-'+(item.size-1)+'/'+item.size)throw Error('range');
    const out=await fs.open(part,offset?'a':'w',0o600);
    try{
      for await(const bytes of res.body){
        if(signal.aborted)throw Error('abort');
        if(offset+bytes.length>item.size)throw Error('limit');
        await out.writeFile(bytes);
        offset+=bytes.length;progress(offset);
      }
    }finally{await out.close()}
  }
  if(offset!==item.size)throw Error('incomplete');
  if(await digest(part)!==item.sha256){await fs.unlink(part);throw Error('hash')}
}
async function launch(command,args){
  await new Promise((resolve,reject)=>{
    const p=spawn(command,args,{detached:true,stdio:'ignore',windowsHide:true});
    p.once('error',reject);
    p.once('spawn',()=>{p.unref();resolve()});
  });
}
async function prepareInstaller(file,dir,platform){
  if(platform==='win-x64')return async()=>{
    // ShellExecute handles the per-machine installer's UAC prompt.
    const failure=await require('electron').shell.openPath(file);
    if(failure)throw Error('install');
  };
  const root=await fs.mkdtemp(path.join(dir,'mac-'));
  await promisify(execFile)('/usr/bin/ditto',['-x','-k',file,root],{timeout:180000});
  const script=path.join(root,'自由行-macOS-'+platform.slice(4),'安装自由行.command');
  if(!(await fs.lstat(script)).isFile())throw Error('script');
  // Run the verified installer only after the old app and proxy watchdog have exited.
  const wait='while kill -0 "$1" 2>/dev/null; do sleep 0.25; done; /bin/bash "$2" >"$3" 2>&1 || /usr/bin/open "$3"';
  return ()=>launch('/bin/bash',['-c',wait,'update',String(process.pid),script,path.join(root,'安装日志.txt')]);
}
function create({fetch,dir,platform,current,quit,allow=true}){
  let state={phase:'idle'},item,controller,timer,cancelled=false,handoff=null;
  const mac=platform.startsWith('mac-');
  const part=()=>path.join(dir,item.sha256+'.part');
  const ready=()=>path.join(dir,item.name);
  function timeout(ms){clearTimeout(timer);timer=setTimeout(()=>controller.abort(),ms);timer.unref()}
  async function work(cmd){
    controller=new AbortController();cancelled=false;
    const signal=controller.signal;
    try{
      if(cmd==='check'){
        state={phase:'checking'};item=null;timeout(30000);
        const release=await json(fetch,latest,signal);
        if(release.draft||release.prerelease||!/^build-\d{8}\.\d+$/.test(release.tag_name))throw Error('release');
        // Last release before signed update feeds existed.
        if(release.tag_name==='build-20261231.1'){state={phase:'current'};return}
        const envelope=await json(fetch,base+release.tag_name+'/updates.json',signal);
        item=verified(envelope,release.tag_name,platform);
        if(!isNewer(item.version,current,mac)){item=null;state={phase:'current'};return}
        await fs.mkdir(dir,{recursive:true,mode:0o700});
        const cached=await sizeOf(ready())===item.size&&await digest(ready())===item.sha256;
        state={phase:cached?'ready':'available',version:item.version,size:item.size,notes:item.notes,received:await sizeOf(part())};
      }else if(cmd==='download'){
        state={...state,phase:'downloading',error:null};timeout(60000);
        await transfer(fetch,item,part(),signal,n=>{timeout(60000);state.received=n});
        if(signal.aborted)throw Error('abort');
        await fs.rename(part(),ready());
        state.phase='ready';
      }else{
        state.phase='installing';
        if(await sizeOf(ready())!==item.size||await digest(ready())!==item.sha256)throw Error('hash');
        handoff=await prepareInstaller(ready(),dir,platform);
        quit();
      }
    }catch(e){
      state.phase=cancelled?'available':'error';
      state.error=cancelled?null:['hash','signature','metadata','version','platform'].includes(e.message)?'verify':cmd;
      if(cmd==='check'){item=null;delete state.version}
    }finally{clearTimeout(timer);controller=null}
  }
  return {
    action({cmd}={}){
      if(!allow)return {phase:'idle'};
      if(cmd==='cancel'&&state.phase==='downloading'&&controller){cancelled=true;controller.abort()}
      if(!controller&&!handoff&&(cmd==='check'||(cmd==='download'&&item&&state.phase!=='ready')||(cmd==='install'&&item&&state.phase==='ready')))void work(cmd);
      return {...state};
    },
    async handoff(){
      if(!handoff)return;
      const run=handoff;handoff=null;
      if(await digest(ready())!==item.sha256)throw Error('hash');
      await run();
    },
    failed(){handoff=null;if(state.phase==='installing'){state.phase='error';state.error='install'}}
  };
}
module.exports={create,verified,isNewer,transfer};
