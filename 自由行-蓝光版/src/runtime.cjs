const {transportNode}=require('./node-bridge.cjs');
const fs=require('node:fs/promises');const path=require('node:path');const net=require('node:net');
const {spawn,execFile}=require('node:child_process');const {promisify}=require('node:util');const exec=promisify(execFile);
const YAML=require('yaml');const crypto=require('node:crypto');const {buildConfig}=require('./config.cjs');const {canXray}=require('./profiles.cjs');
const {exitInfo}=require('./exit-info.cjs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function freePort(){return new Promise((resolve,reject)=>{const s=net.createServer();s.on('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p));});});}
class Runtime {
  constructor(resourceDir,userDir,onChange){this.resourceDir=resourceDir;this.dir=path.join(userDir,'runtime');this.backup=path.join(userDir,'proxy-backup.json');this.childrenFile=path.join(userDir,'children.json');this.onChange=onChange;this.children=[];this.logs=[];this.status='stopped';this.overrides={};this.mapping={};this.lastError='';this.transfer={up:0,down:0,uploadTotal:0,downloadTotal:0};this.busy=false;this.exitGeneration=0;this.exitInfo=null;}
  log(message){this.logs.push({time:Date.now(),message});this.logs=this.logs.slice(-150);this.onChange?.();}
  proxyScript(){return path.join(__dirname.replace('app.asar','app.asar.unpacked'),'windows-proxy.ps1');}
  async ps(action,extra=[]){return exec('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',this.proxyScript(),'-Action',action,...extra],{windowsHide:true,timeout:15000,encoding:'utf8'});}
  async recover(){try{await fs.access(this.backup);}catch{return;}await this.ps('restore',['-Backup',this.backup]);await fs.unlink(this.backup);this.log('已恢复上次运行前的系统代理设置');}
  async api(url,method='GET',body){const r=await fetch(`http://127.0.0.1:${this.ports.api}${url}`,{method,headers:{Authorization:'Bearer '+this.token,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('内核接口响应 '+r.status);return r.status===204?null:r.json();}
  async validate(config){
    await fs.mkdir(this.dir,{recursive:true});
    for(const name of ['cn-domain.mrs','cn-ip.mrs'])await fs.copyFile(path.join(this.resourceDir,name),path.join(this.dir,name));
    const mfile=path.join(this.dir,'mihomo.yaml'),xfile=path.join(this.dir,'xray.json');
    await fs.writeFile(mfile,YAML.stringify(config.mihomo),{mode:0o600});
    await exec(path.join(this.resourceDir,'mihomo.exe'),['-t','-d',this.dir,'-f',mfile],{windowsHide:true,timeout:20000});
    if(config.xray){await fs.writeFile(xfile,JSON.stringify(config.xray),{mode:0o600});await exec(path.join(this.resourceDir,'xray.exe'),['run','-test','-c',xfile],{windowsHide:true,timeout:20000,env:{...process.env,XRAY_LOCATION_ASSET:this.resourceDir}});}
    return {mfile,xfile};
  }
  child(file,args){
    const c=spawn(file,args,{windowsHide:true,env:{...process.env,XRAY_LOCATION_ASSET:this.resourceDir},stdio:['ignore','pipe','pipe']});
    c.on('error',()=>this.log(path.basename(file)+' 无法启动'));
    // Core logs can contain private destinations and credentials; do not forward raw logs to the UI.
    c.stdout.resume();c.stderr.resume();
    c.on('exit',(code)=>{if(this.status==='connected'&&!this.busy){this.lastError=path.basename(file)+' 意外退出 ('+code+')';this.log(this.lastError);void this.stop();}});
    this.children.push(c);return c;
  }
  async launch(state){
    const corePaths={mihomo:path.join(this.resourceDir,'mihomo.exe'),xray:path.join(this.resourceDir,'xray.exe')};
    const config=buildConfig(state,{resourceDir:this.resourceDir,runtimeDir:this.dir,token:this.token,ports:this.ports,corePaths,overrides:this.overrides});
    const files=await this.validate(config);this.mapping=config.mapping;
    if(config.xray){this.child(corePaths.xray,['run','-c',files.xfile]);await sleep(250);}
    this.child(corePaths.mihomo,['-d',this.dir,'-f',files.mfile]);await fs.writeFile(this.childrenFile,JSON.stringify(this.children.map(c=>c.pid).filter(Boolean)));
    for(let i=0;i<40;i++){try{await this.api('/version');return;}catch{}if(this.children.some(c=>c.exitCode!==null))throw Error('内核启动失败，请检查节点配置或端口占用');await sleep(150);}
    throw Error('内核启动超时');
  }
  async probe(id){const tag=this.mapping[id]?.tag;if(!tag)throw Error('节点未加载');const r=await this.api(`/proxies/${encodeURIComponent(tag)}/delay?timeout=8000&url=${encodeURIComponent('https://www.gstatic.com/generate_204')}`);if(typeof r?.delay!=='number')throw Error('节点连接测试失败');return r.delay;}
  async killCores(){const children=this.children.splice(0);for(const c of children){if(c.exitCode===null){c.kill();await Promise.race([new Promise(r=>c.once('exit',r)),sleep(2500)]);if(c.exitCode===null){try{await exec('taskkill.exe',['/PID',String(c.pid),'/T','/F'],{windowsHide:true,timeout:5000});}catch{}}}}await fs.writeFile(this.childrenFile,'[]');}
  loadedState(state){const rank=new Map((this.state?.nodes||[]).map((n,i)=>[n.id,i]));return {...state,nodes:[...state.nodes].sort((a,b)=>(rank.get(a.id)??Infinity)-(rank.get(b.id)??Infinity))};}
  async reloadMode(state){
    if(this.busy)throw Error('正在处理连接，请稍候');
    if(this.status!=='connected')return;
    this.busy=true;this.onChange?.();
    try{
      const config=buildConfig(this.loadedState(state),{resourceDir:this.resourceDir,runtimeDir:this.dir,token:this.token,ports:this.ports,corePaths:{mihomo:path.join(this.resourceDir,'mihomo.exe'),xray:path.join(this.resourceDir,'xray.exe')},overrides:this.overrides});
      const payload=YAML.stringify(config.mihomo);
      await this.api('/configs?force=false','PUT',{payload});
      this.state=structuredClone(this.loadedState(state));
      await fs.writeFile(path.join(this.dir,'mihomo.yaml'),payload,{mode:0o600});
      this.log('默认模式已切换 · '+({smart:'智能分流',global:'全局代理',direct:'全部直连'}[state.settings.mode]));
    }finally{this.busy=false;this.onChange?.();}
  }
  async switchNode(state){
    if(this.busy)throw Error('正在处理连接，请稍候');
    if(this.status!=='connected')return;
    if(!this.mapping[state.selected])throw Error('节点未加载，请重新连接');
    const previous=structuredClone(this.state),oldDelay=this.delay;
    this.busy=true;this.onChange?.();
    const configFor=s=>buildConfig(this.loadedState(s),{resourceDir:this.resourceDir,runtimeDir:this.dir,token:this.token,ports:this.ports,corePaths:{mihomo:path.join(this.resourceDir,'mihomo.exe'),xray:path.join(this.resourceDir,'xray.exe')},overrides:this.overrides});
    let applied=false;
    try{
      const delay=await this.probe(state.selected);
      const payload=YAML.stringify(configFor(state).mihomo);
      applied=true;await this.api('/configs?force=false','PUT',{payload});
      await this.api('/proxies/PROXY','PUT',{name:this.mapping[state.selected].tag});
      await fs.writeFile(path.join(this.dir,'mihomo.yaml'),payload,{mode:0o600});
      this.state=structuredClone(this.loadedState(state));this.delay=delay;this.failures=0;this.retried=false;
      this.log('已切换节点 · '+state.nodes.find(n=>n.id===state.selected).name);
      void this.refreshExitInfo();
    }catch(error){
      if(applied){try{await this.api('/configs?force=false','PUT',{payload:YAML.stringify(configFor(previous).mihomo)});await this.api('/proxies/PROXY','PUT',{name:this.mapping[previous.selected].tag});}catch(rollback){this.lastError='切换失败，恢复原节点配置失败，请检查连接';throw Error(this.lastError);}}
      this.state=previous;this.delay=oldDelay;throw error;
    }finally{this.busy=false;this.onChange?.();}
  }
  async checkLocalPort(port){await new Promise((resolve,reject)=>{const s=net.createServer();s.once('error',()=>reject(Error('本地代理端口 '+port+' 已被占用或无法使用')));s.listen(port,'127.0.0.1',()=>s.close(resolve));});}
  async start(state){
    if(this.busy)throw Error('正在处理连接，请稍候');this.busy=true;this.lastError='';this.status='starting';this.onChange?.();this.state=structuredClone(state);this.overrides={};
    try{
      if(state.settings.tun){const result=await exec('powershell.exe',['-NoProfile','-Command','[Security.Principal.WindowsPrincipal]::new([Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)'],{windowsHide:true,timeout:10000});if(result.stdout.trim()!=='True')throw Error('TUN 需要管理员权限，请以管理员身份重启自由行。');}
      await this.recover();await fs.mkdir(this.dir,{recursive:true});
      this.token=crypto.randomBytes(24).toString('hex');
      // Xray bridges use one contiguous local range; core validation catches conflicts before system changes.
      this.ports={mixed:state.settings.localPort||57700,api:await freePort(),dns:await freePort(),geo:await freePort(),bridge:32000+crypto.randomInt(10000)};
      await this.checkLocalPort(this.ports.mixed);await this.launch(state);
      const selected=transportNode(state);
      try{this.delay=await this.probe(state.selected);}catch(error){
        if(selected.preference==='auto'&&selected.mihomo&&canXray(selected)){
          this.log('默认连接未通过，尝试 Xray 兼容连接');await this.killCores();this.overrides[selected.id]='xray';await this.launch(state);this.delay=await this.probe(state.selected);
        }else throw error;
      }
      if(state.settings.systemProxy){const previous=(await this.ps('read')).stdout.trim();JSON.parse(previous);await fs.writeFile(this.backup,previous,{mode:0o600});await this.ps('set',['-Port',String(this.ports.mixed)]);}
      this.status='connected';this.failures=0;this.connectedAt=Date.now();this.log('连接测试通过 · '+this.mapping[state.selected].engine);
      this.timer=setInterval(()=>void this.poll(),2000);this.health=setInterval(()=>void this.checkHealth(),60000);void this.refreshExitInfo();
    }catch(e){this.lastError=this.cleanError(e);await this.cleanup();this.status='stopped';throw Error(this.lastError);}finally{this.busy=false;this.onChange?.();}
  }
  cleanError(e){if(e.message?.includes('Command failed'))return '内核配置校验失败。请检查节点协议和参数；当前连接未启用。';return String(e.message||e).replace(/(?:vless|vmess|trojan|ss):\/\/\S+/g,'[节点]').slice(0,250);}
  async refreshExitInfo(){const generation=++this.exitGeneration;this.exitInfo={pending:true};this.onChange?.();try{const result=await exitInfo(this.ports.geo);if(generation===this.exitGeneration&&this.status==='connected')this.exitInfo=result;}catch{if(generation===this.exitGeneration&&this.status==='connected')this.exitInfo={error:true};}if(generation===this.exitGeneration)this.onChange?.();}
  async poll(){if(this.status!=='connected'||this.busy)return;try{const c=await this.api('/connections');const now=Date.now(),elapsed=this.lastPoll?(now-this.lastPoll)/1000:2;this.transfer={up:Math.max(0,(c.uploadTotal-this.transfer.uploadTotal)/elapsed),down:Math.max(0,(c.downloadTotal-this.transfer.downloadTotal)/elapsed),uploadTotal:c.uploadTotal,downloadTotal:c.downloadTotal};this.lastPoll=now;this.onChange?.();}catch{}}
  async checkHealth(){if(this.busy||this.status!=='connected')return;try{this.delay=await this.probe(this.state.selected);this.failures=0;}catch{this.failures++;if(this.failures<2){this.log('连接探测未通过，下一次复查');return;}
      const n=transportNode(this.state);
      if(n?.preference==='auto'&&n.mihomo&&canXray(n)&&!this.retried){this.retried=true;this.busy=true;this.log('连续两次探测失败，切换兼容内核；现有连接可能中断');try{await this.killCores();this.overrides[n.id]=this.mapping[n.id].engine==='xray'?'mihomo':'xray';await this.launch(this.state);this.delay=await this.probe(this.state.selected);this.failures=0;void this.refreshExitInfo();}catch{this.lastError='兼容内核探测仍失败，已断开并恢复代理';await this.cleanup();this.status='stopped';}finally{this.busy=false;this.onChange?.();}}
      else {this.lastError='节点持续不可达，已断开并恢复代理';await this.stop();}
    }}
  async cleanup(){this.exitGeneration++;this.exitInfo=null;clearInterval(this.timer);clearInterval(this.health);await this.recover();await this.killCores();this.transfer={up:0,down:0,uploadTotal:0,downloadTotal:0};this.lastPoll=0;this.retried=false;for(const f of ['mihomo.yaml','xray.json'])await fs.rm(path.join(this.dir,f),{force:true});}
  async stop(){if(this.busy)throw Error('正在处理连接，请稍候');this.busy=true;try{await this.cleanup();this.status='stopped';this.log('已断开连接');}finally{this.busy=false;this.onChange?.();}}
  snapshot(){return {exitInfo:this.exitInfo,status:this.status,busy:this.busy,lastError:this.lastError,delay:this.delay,connectedAt:this.connectedAt,mapping:this.mapping,ports:this.status==='connected'?{mixed:this.ports.mixed}:null,transfer:this.transfer,logs:this.logs};}
}
module.exports={Runtime,freePort};
