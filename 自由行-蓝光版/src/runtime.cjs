const {probeTargets}=require('./delay-probe.cjs');
const {NodeLatency}=require('./node-latency.cjs');
const {transportNode}=require('./node-bridge.cjs');
const fs=require('node:fs/promises');const path=require('node:path');const net=require('node:net');
const {spawn,execFile}=require('node:child_process');const {promisify}=require('node:util');const exec=promisify(execFile);
const YAML=require('yaml');const crypto=require('node:crypto');const {buildConfig}=require('./config.cjs');const {canXray}=require('./profiles.cjs');
const {exitInfo}=require('./exit-info.cjs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function freePort(){return new Promise((resolve,reject)=>{const s=net.createServer();s.on('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p));});});}
class Runtime {
  constructor(resourceDir,userDir,onChange,measureDelay){this.nodeLatency=new NodeLatency(onChange,measureDelay);this.resourceDir=resourceDir;this.dir=path.join(userDir,'runtime');this.backup=path.join(userDir,'proxy-backup.json');this.childrenFile=path.join(userDir,'children-'+process.pid+'.json');this.onChange=onChange;this.children=[];this.logs=[];this.status='stopped';this.overrides={};this.mapping={};this.lastError='';this.transfer={up:0,down:0,uploadTotal:0,downloadTotal:0};this.busy=false;this.exitGeneration=0;this.exitInfo=null;}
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
    const sfile=path.join(this.dir,'sing-box.json');
    if(config.singbox){
      await fs.writeFile(sfile,JSON.stringify(config.singbox),{mode:0o600});
      try{await exec(path.join(this.resourceDir,process.platform==='darwin'?'sing-box':'sing-box.exe'),['check','-c',sfile],{windowsHide:true,timeout:20000});}
      catch{throw Error('sing-box 配置校验失败，请检查节点参数或内核文件');}
    }else await fs.rm(sfile,{force:true});
    return {mfile,xfile,sfile};
  }
  child(file,args){
    const c=spawn(file,args,{windowsHide:true,env:{...process.env,XRAY_LOCATION_ASSET:this.resourceDir},stdio:['ignore','pipe','pipe']});
    c.on('error',()=>this.log(path.basename(file)+' 无法启动'));
    // Core logs can contain private destinations and credentials; do not forward raw logs to the UI.
    c.stdout.resume();c.stderr.resume();
    c.on('exit',(code,signal)=>{
      if(!this.children.includes(c))return;
      this.log(path.basename(file)+' 意外退出 ('+(signal??code)+')');
      if(this.status==='connected'&&!this.busy)void this.restartCore();
    });
    this.children.push(c);return c;
  }
  async waitListener(port,child){
    for(let i=0;i<80;i++){
      if(!child.pid||child.exitCode!=null||child.signalCode!=null)throw Error('内核提前退出，请检查端口和配置');
      const ready=await new Promise(resolve=>{
        const client=net.connect(port,'127.0.0.1');
        const finish=ok=>{client.destroy();resolve(ok);};
        client.setTimeout(250,()=>finish(false));
        client.once('error',()=>finish(false));
        client.once('connect',()=>finish(true));
      });
      if(ready)return;
      await sleep(100);
    }
    throw Error('本地代理端口启动超时');
  }
  async launch(state){
    const corePaths={singbox:path.join(this.resourceDir,'sing-box.exe'),mihomo:path.join(this.resourceDir,'mihomo.exe'),xray:path.join(this.resourceDir,'xray.exe')};
    const config=buildConfig(state,{resourceDir:this.resourceDir,runtimeDir:this.dir,token:this.token,ports:this.ports,corePaths,overrides:this.overrides});
    const files=await this.validate(config);this.mapping=config.mapping;
    if(config.xray){
      const child=this.child(corePaths.xray,['run','-c',files.xfile]);
      await fs.writeFile(this.childrenFile,JSON.stringify([child.pid].filter(Boolean)));
      await this.waitListener(config.xray.inbounds.at(-1).port,child);
    }
    if(config.singbox){
      const child=this.child(corePaths.singbox,['run','-c',files.sfile]);
      await fs.writeFile(this.childrenFile,JSON.stringify(this.children.map(c=>c.pid).filter(Boolean)));
      await this.waitListener(config.singbox.inbounds.at(-1).listen_port,child);
    }
    const primary=this.child(corePaths.mihomo,['-d',this.dir,'-f',files.mfile]);await fs.writeFile(this.childrenFile,JSON.stringify(this.children.map(c=>c.pid).filter(Boolean)));
    await this.waitListener(this.ports.mixed,primary);
    if(this.ports.geo)await this.waitListener(this.ports.geo,primary);
    for(let i=0;i<40;i++){try{await this.api('/version');return;}catch{}if(this.children.some(c=>c.exitCode!==null))throw Error('内核启动失败，请检查节点配置或端口占用');await sleep(150);}
    throw Error('内核启动超时');
  }
  refreshLatency(){
    if(this.status!=='connected'||!this.nodeLatency.measure||!this.ports?.geo)return;
    // Latency errors are display-only. The regular health loop remains independent.
    this.nodeLatency.refresh(this.state.selected,this.ports.geo,true)?.catch(()=>{});
  }
  testLatency(id,isolated){
    if(this.busy)throw Error('连接正在切换，请稍候');
    if(this.status==='connected'&&this.state.selected===id){
      return this.nodeLatency.refresh(id,this.ports.geo);
    }
    return this.nodeLatency.run(id,isolated,false);
  }
  async probe(id){
    if(!this.mapping[id]?.tag)throw Error('节点未加载');
    return (await probeTargets(this,id,['https://www.gstatic.com/generate_204','https://cp.cloudflare.com/generate_204'])).delay;
  }
  async killCores(){const children=this.children.splice(0);for(const c of children){if(c.exitCode===null&&c.signalCode==null){c.kill();await Promise.race([new Promise(r=>c.once('exit',r)),sleep(2500)]);if(c.exitCode===null&&c.signalCode==null){try{await exec('taskkill.exe',['/PID',String(c.pid),'/T','/F'],{windowsHide:true,timeout:5000});}catch{}}}}await fs.writeFile(this.childrenFile,'[]');}
  loadedState(state){const rank=new Map((this.state?.nodes||[]).map((n,i)=>[n.id,i]));return {...state,nodes:[...state.nodes].sort((a,b)=>(rank.get(a.id)??Infinity)-(rank.get(b.id)??Infinity))};}
  async reloadMode(state){
    if(this.busy)throw Error('正在处理连接，请稍候');
    if(this.status!=='connected')return;
    this.busy=true;this.onChange?.();
    try{
      const config=buildConfig(this.loadedState(state),{resourceDir:this.resourceDir,runtimeDir:this.dir,token:this.token,ports:this.ports,corePaths:{singbox:path.join(this.resourceDir,'sing-box.exe'),mihomo:path.join(this.resourceDir,'mihomo.exe'),xray:path.join(this.resourceDir,'xray.exe')},overrides:this.overrides});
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
    const id=state.selected, target=this.mapping[id]?.tag, previous=this.mapping[this.state.selected]?.tag;
    if(!target||!previous)throw Error('节点未加载，请重新连接');
    if(target===previous)return;
    this.nodeLatency.forget(this.state.selected);
    this.nodeLatency.forget(id);
    const select=async name=>{
      await this.api('/proxies/PROXY','PUT',{name});
      if((await this.api('/proxies/PROXY')).now!==name)throw Error('内核未切换到指定节点');
    };
    this.busy=true;this.onChange?.();
    try{
      try{await select(target);}
      catch(error){
        try{await select(previous);}
        catch{this.lastError='切换失败，无法确认当前节点，请检查连接';throw Error(this.lastError);}
        this.refreshLatency();
        throw error;
      }
      // Keep the loaded node order and bridge ports. Only the live selector changes.
      const session=this.state={...this.state,selected:id};
      this.delay=null;this.failures=0;this.lastError='';
      this.log('已切换节点 · '+session.nodes.find(n=>n.id===id).name);
      void this.refreshExitInfo();
      this.refreshLatency();
      void this.probe(id).then(delay=>{
        if(this.state===session&&this.status==='connected'){this.delay=delay;this.onChange?.();}
      }).catch(()=>{
        if(this.state===session&&this.status==='connected')this.log('测速地址暂未响应，已保留新节点');
      });
    }finally{this.busy=false;this.onChange?.();}
  }
  async checkLocalPort(port){await new Promise((resolve,reject)=>{const s=net.createServer();s.once('error',()=>reject(Error('本地代理端口 '+port+' 已被占用或无法使用')));s.listen(port,'127.0.0.1',()=>s.close(resolve));});}
  async start(state){
    if(this.busy)throw Error('正在处理连接，请稍候');this.busy=true;this.restartTimes=[];this.lastError='';this.status='starting';this.nodeLatency.clear();this.onChange?.();this.state=structuredClone(state);this.overrides={};
    try{
      if(state.settings.tun){const result=await exec('powershell.exe',['-NoProfile','-Command','[Security.Principal.WindowsPrincipal]::new([Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)'],{windowsHide:true,timeout:10000});if(result.stdout.trim()!=='True')throw Error('TUN 需要管理员权限，请以管理员身份重启自由行。');}
      await this.recover();await fs.mkdir(this.dir,{recursive:true});
      this.token=crypto.randomBytes(24).toString('hex');
      // Xray bridges use one contiguous local range; core validation catches conflicts before system changes.
      this.ports={mixed:state.settings.localPort||57700,api:await freePort(),dns:await freePort(),geo:await freePort(),bridge:32000+crypto.randomInt(10000)};
      await this.checkLocalPort(this.ports.mixed);
      this.delay=await require('./singbox.cjs').launchMatching(this,state,transportNode(state),()=>this.probe(state.selected));
      if(state.settings.systemProxy){const previous=(await this.ps('read')).stdout.trim();JSON.parse(previous);await fs.writeFile(this.backup,previous,{mode:0o600});await this.ps('set',['-Port',String(this.ports.mixed)]);}
      this.status='connected';this.failures=0;this.connectedAt=Date.now();this.log('连接测试通过 · '+this.mapping[state.selected].engine);
      this.timer=setInterval(()=>void this.poll(),2000);this.health=setInterval(()=>{void this.checkHealth();if(!this.busy)this.refreshLatency();},60000);
      this.refreshLatency();void this.refreshExitInfo();
    }catch(e){this.lastError=this.cleanError(e);await this.cleanup();this.status='stopped';throw Error(this.lastError);}finally{this.busy=false;this.onChange?.();}
  }
  cleanError(e){if(e.message?.includes('Command failed'))return '内核配置校验失败。请检查节点协议和参数；当前连接未启用。';return String(e.message||e).replace(/(?:vless|vmess|trojan|ss):\/\/\S+/g,'[节点]').slice(0,250);}
  async refreshExitInfo(){const generation=++this.exitGeneration;this.exitInfo={pending:true};this.onChange?.();try{const result=await exitInfo(this.ports.geo);if(generation===this.exitGeneration&&this.status==='connected')this.exitInfo=result;}catch{if(generation===this.exitGeneration&&this.status==='connected')this.exitInfo={error:true};}if(generation===this.exitGeneration)this.onChange?.();}
  async poll(){if(this.status!=='connected'||this.busy)return;
    if(this.children.some(c=>c.exitCode!=null||c.signalCode!=null))return this.restartCore();
    try{const c=await this.api('/connections');const now=Date.now(),elapsed=this.lastPoll?(now-this.lastPoll)/1000:2;this.transfer={up:Math.max(0,(c.uploadTotal-this.transfer.uploadTotal)/elapsed),down:Math.max(0,(c.downloadTotal-this.transfer.downloadTotal)/elapsed),uploadTotal:c.uploadTotal,downloadTotal:c.downloadTotal};this.lastPoll=now;this.onChange?.();}catch{}}
  async restartCore(){
    if(this.busy||this.status!=='connected')return;
    this.busy=true;
    this.nodeLatency.forget(this.state.selected);
    this.restartTimes=(this.restartTimes||[]).filter(t=>Date.now()-t<60000);
    try{
      while(this.restartTimes.length<3){
        this.restartTimes.push(Date.now());
        this.log('内核退出，正在恢复原连接 · '+this.restartTimes.length+'/3');
        try{
          await this.killCores();
          await this.launch(this.state);
          if(this.children.some(c=>c.exitCode!=null||c.signalCode!=null))throw Error('内核已停止');
          this.failures=0;this.lastPoll=0;
          this.log('内核已重新启动，保留原代理设置');
          this.refreshLatency();
          void this.refreshExitInfo();
          return;
        }catch{await sleep(500*this.restartTimes.length);}
      }
      this.lastError='内核反复退出，已停止自动重试';
      this.log(this.lastError);
      try{await this.cleanup();}catch{this.log('清理未完成，请检查系统代理设置');}
      this.status='stopped';
    }finally{this.busy=false;this.onChange?.();}
  }
  async checkHealth(){
    if(this.busy||this.status!=='connected'||this.healthChecking||this.state.settings?.mode==='direct')return;
    const session=this.state;
    this.healthChecking=true;
    try{
      const delay=await this.probe(session.selected);
      if(this.state!==session||this.status!=='connected'||this.busy)return;
      this.delay=delay;
      if(this.failures)this.log('连接探测已恢复');
      this.failures=0;
    }catch{
      if(this.state!==session||this.status!=='connected'||this.busy)return;
      this.failures++;
      if(this.failures===1||this.failures%5===0)this.log('测试地址暂未响应，保留当前连接并继续复查');
    }finally{this.healthChecking=false;this.onChange?.();}
  }
  async cleanup(){this.nodeLatency.clear();this.delay=null;this.exitGeneration++;this.exitInfo=null;clearInterval(this.timer);clearInterval(this.health);await this.recover();await this.killCores();this.transfer={up:0,down:0,uploadTotal:0,downloadTotal:0};this.lastPoll=0;this.retried=false;for(const f of ['mihomo.yaml','xray.json','sing-box.json'])await fs.rm(path.join(this.dir,f),{force:true});}
  async stop(){if(this.busy)throw Error('正在处理连接，请稍候');this.busy=true;try{await this.cleanup();this.status='stopped';this.log('已断开连接');}finally{this.busy=false;this.onChange?.();}}
  snapshot(){return {exitInfo:this.exitInfo,status:this.status,busy:this.busy,lastError:this.lastError,...this.nodeLatency.snapshot(this.status==='connected'?this.state.selected:null),connectedAt:this.connectedAt,mapping:this.mapping,ports:this.status==='connected'?{mixed:this.ports.mixed}:null,transfer:this.transfer,logs:this.logs};}
}
module.exports={Runtime,freePort};
