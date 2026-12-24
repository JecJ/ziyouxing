const sb=require('./singbox.cjs');
const {toXray}=require('./profiles.cjs');
const {validateBridge}=require('./node-bridge.cjs');
function buildConfig(state,options){
  const {resourceDir,runtimeDir,token,ports,corePaths,overrides={}}=options;
  const proxies=[],inbounds=[],outbounds=[],routing=[],mapping={};
  let offset=0;
  function bridgePort(){
    let port;
    do{port=ports.bridge+offset++;}while([ports.api,ports.dns,ports.mixed,ports.geo].includes(port));
    if(port>65535)throw Error('本地内核端口不足');
    return port;
  }
  const singbox=sb.empty();
  for(const n of state.nodes){
    const tag='n-'+n.id, engine=n.bridgeNodeId?'mihomo':overrides[n.id]||(n.preference==='singbox'?'singbox':null)||((n.preference==='xray'||!n.mihomo)?'xray':'mihomo');
    if(engine==='singbox'){
      const secret=require('node:crypto').createHash('sha256').update('local-socks:'+token).digest('hex');
      proxies.push(sb.attach(singbox,n,tag,bridgePort(),secret));
    }else if(engine==='xray'){
      const port=bridgePort(); const outbound=toXray(n);outbound.tag=tag;outbounds.push(outbound);
      inbounds.push({tag,listen:'127.0.0.1',port,protocol:'socks',settings:{auth:'noauth',udp:true,ip:'127.0.0.1'}});
      routing.push({type:'field',inboundTag:[tag],outboundTag:tag});
      proxies.push({name:tag,type:'socks5',server:'127.0.0.1',port,udp:true});
    }else{if(!n.mihomo)throw Error(`${n.name} 需要 Xray`);proxies.push({...structuredClone(n.mihomo),name:tag});}
    mapping[n.id]={tag,engine};
  }
  if(!proxies.length)throw Error('请先导入节点');
  if(!mapping[state.selected])throw Error('请先选择有效节点');
  for(const n of state.nodes)if(n.bridgeNodeId){validateBridge(state.nodes,n.id,n.bridgeNodeId);proxies.find(p=>p.name===mapping[n.id].tag)['dialer-proxy']=mapping[n.bridgeNodeId].tag;}

  const rules=['IP-CIDR,127.0.0.0/8,DIRECT,no-resolve','IP-CIDR,10.0.0.0/8,DIRECT,no-resolve','IP-CIDR,172.16.0.0/12,DIRECT,no-resolve','IP-CIDR,192.168.0.0/16,DIRECT,no-resolve','IP-CIDR6,::1/128,DIRECT,no-resolve','IP-CIDR6,fc00::/7,DIRECT,no-resolve'];
  for(const file of Object.values(corePaths||{}))rules.push(`PROCESS-PATH,${file},DIRECT`);
  const domestic=['RULE-SET,cn-domain,DIRECT','RULE-SET,cn-ip,DIRECT,no-resolve'];
  for(const rule of [...(state.rules||[])].sort((a,b)=>b.domain.length-a.domain.length)){
    if(!/^[a-zA-Z0-9._*-]+$/.test(rule.domain))throw Error('域名规则格式无效');
    rules.push(`DOMAIN-SUFFIX,${rule.domain},${rule.mode==='direct'?'DIRECT':rule.mode==='reject'?'REJECT':'PROXY'}`);
  }
  for(const app of state.apps){
    if(app.mode==='default')continue;
    const match=app.path?`PROCESS-PATH,${app.path}`:`PROCESS-NAME,${app.process}`;
    if(/[\r\n,]/.test(app.path||app.process))throw Error('应用路径包含不支持的字符');
    const target=app.nodeId?mapping[app.nodeId]?.tag:'PROXY';if(!target)throw Error(`应用 ${app.name} 指定的节点已不存在`);
    if(app.mode==='smart'){
      rules.push(`AND,((${match}),(RULE-SET,cn-domain)),DIRECT`);
      rules.push(`AND,((${match}),(RULE-SET,cn-ip)),DIRECT`);
    }
    rules.push(`${match},${app.mode==='direct'?'DIRECT':target}`);
  }
  if(state.settings.mode==='smart')rules.push(...domestic);
  rules.push(`MATCH,${state.settings.mode==='direct'?'DIRECT':'PROXY'}`);
  const path=require('node:path');
  const mihomo={
    'mixed-port':ports.mixed,'allow-lan':false,'bind-address':'127.0.0.1',mode:'rule','log-level':'warning',ipv6:false,
    'external-controller':`127.0.0.1:${ports.api}`,secret:token,'find-process-mode':'always',
    profile:{'store-selected':false,'store-fake-ip':false},
    tun:{enable:!!state.settings.tun,stack:'mixed','auto-route':true,'auto-detect-interface':true,'strict-route':true,'dns-hijack':['any:53'],'exclude-process':Object.values(corePaths||{}).map(file=>path.basename(file))},
    dns:{enable:true,listen:`127.0.0.1:${ports.dns}`,ipv6:false,'enhanced-mode':'fake-ip','fake-ip-range':'198.18.0.1/16','fake-ip-filter':['*.lan','*.local','localhost'],'default-nameserver':['223.5.5.5','119.29.29.29'],'proxy-server-nameserver':['https://dns.alidns.com/dns-query'],'direct-nameserver':['https://dns.alidns.com/dns-query'],nameserver:['https://1.1.1.1/dns-query#PROXY'],'nameserver-policy':{'rule-set:cn-domain':['https://dns.alidns.com/dns-query'],'geosite:private':['system']}},
    ...(ports.geo?{listeners:[{name:'exit-info',type:'http',listen:'127.0.0.1',port:ports.geo,proxy:mapping[state.selected].tag}]}:{}),
    proxies,'proxy-groups':[{name:'PROXY',type:'select',proxies:[mapping[state.selected].tag,...Object.values(mapping).map(p=>p.tag).filter(n=>n!==mapping[state.selected].tag)]}],
    'rule-providers':{
      'cn-domain':{type:'file',behavior:'domain',format:'mrs',path:path.join(runtimeDir,'cn-domain.mrs')},
      'cn-ip':{type:'file',behavior:'ipcidr',format:'mrs',path:path.join(runtimeDir,'cn-ip.mrs')}
    },rules
  };
  // Avoid implicit geosite downloads: all normal routing data is bundled.
  delete mihomo.dns['nameserver-policy']['geosite:private'];
  return {mihomo,singbox:singbox.inbounds.length?singbox:null,xray:inbounds.length?{log:{loglevel:'warning'},inbounds,outbounds,routing:{domainStrategy:'AsIs',rules:routing}}:null,mapping};
}
module.exports={buildConfig};
