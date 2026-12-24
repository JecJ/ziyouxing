'use strict';
// Build fresh outbounds from supported fields only. Never forward imported file paths.
function outbound(node,tag){
 const p=node.mihomo;
 const bad=()=>{throw Error('此节点的协议或扩展参数暂不支持 sing-box')};
 if(!p||node.bridgeNodeId||!['socks5','http','ss','vless','vmess','trojan','hysteria2'].includes(p.type))bad();
 if(p.plugin||p.smux?.enabled||p.ports||p.fingerprint||p['pin-sha256']||p['client-certificate']||p['client-key']||p['disable-sni']||p['dialer-proxy']||p['ws-opts']?.['v2ray-http-upgrade'])bad();
 const o={type:({ss:'shadowsocks',socks5:'socks'})[p.type]||p.type,tag,server:p.server,server_port:Number(p.port)};
 const required=k=>{if(!p[k])bad();return String(p[k])};
 if(['vless','vmess'].includes(p.type)){
   o.uuid=required('uuid');
   if(p.type==='vmess'){o.security=p.cipher||'auto';o.alter_id=Number(p.alterId||0)}
   else {if(p.encryption&&p.encryption!=='none')bad();if(p.flow){if(p.flow!=='xtls-rprx-vision')bad();o.flow=p.flow}}
 }else if(['http','socks5'].includes(p.type)){
   if(p.username){o.username=p.username;o.password=String(p.password||'')}
   if(p.type==='socks5')o.version='5';
 }else{
   o.password=required('password');
   if(p.type==='ss')o.method=required('cipher');
   if(p.type==='hysteria2'&&p.obfs){if(p.obfs!=='salamander')bad();o.obfs={type:p.obfs,password:required('obfs-password')}}
 }
 const reality=p['reality-opts'];
 if(p.tls||reality||p.type==='hysteria2'){
   if(['socks5','ss'].includes(p.type))bad();
   const tls=o.tls={enabled:true,server_name:p.servername||p.sni||p.server};
   if(p['skip-cert-verify']===true)tls.insecure=true;
   if(p.alpn){if(!Array.isArray(p.alpn))bad();tls.alpn=p.alpn}
   if(reality||p['client-fingerprint']&&p.type!=='hysteria2'){
     tls.utls={enabled:true,fingerprint:p['client-fingerprint']||'chrome'};
   }
   if(reality){
     if(!reality['public-key'])bad();
     tls.reality={enabled:true,public_key:reality['public-key'],short_id:reality['short-id']||''};
   }
 }
 const network=p.network||'tcp';
 if(!['tcp','raw'].includes(network)){
   if(!['vmess','vless','trojan'].includes(p.type))bad();
   if(network==='ws'){
     const ws=p['ws-opts']||{};
     if(ws['max-early-data']||ws['early-data-header-name'])bad();
     o.transport={type:'ws',path:ws.path||'/',headers:ws.headers||{}};
   }else if(network==='grpc')o.transport={type:'grpc',service_name:p['grpc-opts']?.['grpc-service-name']||''};
   else bad();
 }
 return o;
}
function supports(node){try{outbound(node,'test');return true}catch{return false}}
function empty(){return {log:{disabled:true},inbounds:[],outbounds:[],route:{rules:[]}}}
function attach(config,node,tag,port,password){
 config.inbounds.push({type:'socks',tag,listen:'127.0.0.1',listen_port:port,users:[{username:'zyx',password}]});
 config.outbounds.push(outbound(node,tag));
 config.route.rules.push({inbound:[tag],action:'route',outbound:tag});
 return {name:tag,type:'socks5',server:'127.0.0.1',port,udp:true,username:'zyx',password};
}
module.exports={supports,empty,attach,outbound};

// Probe compatible transports only during connection setup or an isolated node test.
function candidates(node){
 if(node.preference&&node.preference!=='auto')return [node.preference];
 const list=node.mihomo?['mihomo']:[];
 if(node.xray||require('./profiles.cjs').canXray(node))list.push('xray');
 if(supports(node))list.push('singbox');
 return list;
}
async function launchMatching(runtime,state,node,probe,allowFallback=true){
 const choices=candidates(node);
 if(!allowFallback)choices.splice(1);
 for(let i=0;i<choices.length;i++){
   if(i){
     await runtime.killCores();
     runtime.log('尝试兼容内核 · '+(choices[i]==='singbox'?'sing-box':'Xray'));
     runtime.overrides[node.id]=choices[i];
   }
   try{
     await runtime.launch(state);
     return await probe();
   }catch(err){if(i===choices.length-1)throw err}
 }
 throw Error('没有兼容内核');
}
module.exports.candidates=candidates;
module.exports.launchMatching=launchMatching;
