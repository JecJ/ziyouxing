'use strict';
const {execFile}=require('node:child_process');
const {promisify}=require('node:util');
const execute=promisify(execFile);
const fs=require('node:fs/promises');
const path=require('node:path');
const TYPES=['web','secureweb','socksfirewall'];
const shellQuote=value=>"'"+String(value).replaceAll("'", "'\"'\"'")+"'";
const appleQuote=value=>'"'+String(value).replaceAll('\\','\\\\').replaceAll('"','\\"').replaceAll('\n','\\n').replaceAll('\r','\\r')+'"';
async function query(args){const {stdout}=await execute('/usr/sbin/networksetup',args,{encoding:'utf8',timeout:10000,env:{...process.env,LC_ALL:'C',LANG:'en_US.UTF-8'}});return stdout;}
function parseFields(text){return Object.fromEntries(text.trim().split(/\r?\n/).map(line=>{const i=line.indexOf(':');return i<0?['','']:[line.slice(0,i).trim(),line.slice(i+1).trim()];}));}
function requireEnabled(fields){if(!['Yes','No'].includes(fields.Enabled))throw Error('无法读取 macOS 代理状态，未修改系统设置');return fields.Enabled==='Yes';}
async function captureSnapshot(run=query){
  const lines=(await run(['-listallnetworkservices'])).trim().split(/\r?\n/).slice(1);
  const services=[];
  for(const name of lines){
    if(!name||name.startsWith('*'))continue;
    if(/[\x00-\x1f]/.test(name))throw Error('网络服务名称含不支持的字符');
    const proxies={};
    for(const type of TYPES){
      const fields=parseFields(await run(['-get'+type+'proxy',name]));
      const enabled=requireEnabled(fields);
      if(fields['Authenticated Proxy Enabled']==='1')throw Error('已有网络代理使用认证，请先在系统设置中停用该认证代理');
      const port=Number(fields.Port);
      if(!Number.isInteger(port)||port<0||port>65535)throw Error('无法读取 macOS 代理端口');
      proxies[type]={enabled,server:fields.Server||'',port};
    }
    const auto=parseFields(await run(['-getautoproxyurl',name]));
    const discovery=parseFields(await run(['-getproxyautodiscovery',name]));
    const discoveryValue=discovery['Auto Proxy Discovery'];
    const discoveryEnabled=['On','Off'].includes(discoveryValue)?discoveryValue==='On':requireEnabled(discovery);
    services.push({name,proxies,autoEnabled:requireEnabled(auto),discoveryEnabled});
  }
  if(!services.length)throw Error('未找到已启用的 macOS 网络服务');
  return {version:1,services};
}
function command(args){return '/usr/sbin/networksetup '+args.map(shellQuote).join(' ');}
function setCommands(snapshot,port){
  if(!Number.isInteger(port)||port<1024||port>65535)throw Error('代理端口无效');
  return snapshot.services.flatMap(({name})=>[
    ...TYPES.flatMap(type=>[command(['-set'+type+'proxy',name,'127.0.0.1',port]),command(['-set'+type+'proxystate',name,'on'])]),
    command(['-setautoproxystate',name,'off']),command(['-setproxyautodiscovery',name,'off'])
  ]);
}
function restoreCommands(snapshot){
  if(snapshot.version!==1||!Array.isArray(snapshot.services))throw Error('代理备份格式无效，请保留备份文件');
  return snapshot.services.flatMap(({name,proxies,autoEnabled,discoveryEnabled})=>[
    ...TYPES.flatMap(type=>{
      const proxy=proxies[type];
      // networksetup rejects an empty server/port. Unconfigured proxies only need disabling.
      return [...(proxy.server&&proxy.port>0?[command(['-set'+type+'proxy',name,proxy.server,proxy.port])]:[]),command(['-set'+type+'proxystate',name,proxy.enabled?'on':'off'])];
    }),
    command(['-setautoproxystate',name,autoEnabled?'on':'off']),command(['-setproxyautodiscovery',name,discoveryEnabled?'on':'off'])
  ]);
}
async function privilegedBatch(commands){
  // One macOS authorization dialog for the complete operation; passwords never enter JavaScript.
  const source='do shell script '+appleQuote('set -e\n'+commands.join('\n'))+' with administrator privileges';
  await execute('/usr/bin/osascript',['-e',source],{encoding:'utf8',timeout:180000});
}
async function enable(backup,port){
  const snapshot=await captureSnapshot();
  const commands=setCommands(snapshot,port);
  await fs.mkdir(path.dirname(backup),{recursive:true});
  await fs.writeFile(backup,JSON.stringify(snapshot),{mode:0o600});
  await privilegedBatch(commands);
}
async function restore(backup){
  let snapshot;try{snapshot=JSON.parse(await fs.readFile(backup,'utf8'));}catch(error){if(error.code==='ENOENT')return;throw error;}
  await privilegedBatch(restoreCommands(snapshot));
  await fs.unlink(backup);
}
module.exports={captureSnapshot,setCommands,restoreCommands,shellQuote,appleQuote,enable,restore};
