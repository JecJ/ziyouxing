const {isDeepStrictEqual}=require('node:util');
const {parseProfile}=require('./profiles.cjs');
const enc=encodeURIComponent;
function clean(p){const n=structuredClone(p);delete n.name;for(const [k,v]of Object.entries({udp:true,tls:false,alterId:0,cipher:'auto',encryption:'none','skip-cert-verify':false}))if(n[k]===v)delete n[k];return n;}
function sameProxy(a,b){return isDeepStrictEqual(clean(a),clean(b));}
function candidate(p,name){
 const host=p.server.includes(':')?'['+p.server+']':p.server,address=host+':'+p.port,suffix='#'+enc(name),q=new URLSearchParams();
 if(p.type==='socks5'||p.type==='http'){if(p.tls)return null;return p.type+'://'+(p.username||p.password?enc(p.username||'')+':'+enc(p.password||'')+'@':'')+address+suffix;}
 if(p.type==='ss'&&!p.plugin)return 'ss://'+Buffer.from(p.cipher+':'+p.password).toString('base64url')+'@'+address+suffix;
 if(['vless','trojan'].includes(p.type)){
  q.set('type',p.network||'tcp');q.set('security',p['reality-opts']?'reality':p.tls?'tls':'none');
  for(const [k,v]of Object.entries({sni:p.servername,fp:p['client-fingerprint'],flow:p.flow,encryption:p.type==='vless'?p.encryption||'none':undefined,allowInsecure:p['skip-cert-verify']?'1':undefined,pbk:p['reality-opts']?.['public-key'],sid:p['reality-opts']?.['short-id'],path:p['ws-opts']?.path,host:p['ws-opts']?.headers?.Host||p['ws-opts']?.headers?.host,serviceName:p['grpc-opts']?.['grpc-service-name']}))if(v!==undefined)q.set(k,String(v));
  return p.type+'://'+enc(p.type==='vless'?p.uuid:p.password)+'@'+address+'?'+q+suffix;
 }
 if(p.type==='vmess')return 'vmess://'+Buffer.from(JSON.stringify({v:'2',ps:name,add:p.server,port:String(p.port),id:p.uuid,aid:String(p.alterId||0),scy:p.cipher||'auto',net:p.network||'tcp',type:'none',tls:p.tls?'tls':'',sni:p.servername||'',fp:p['client-fingerprint']||'chrome',path:p['ws-opts']?.path||p['grpc-opts']?.['grpc-service-name']||'',host:p['ws-opts']?.headers?.Host||''})).toString('base64');
 if(p.type==='hysteria2'){for(const [k,v]of Object.entries({sni:p.sni||p.server,insecure:p['skip-cert-verify']?'1':undefined,obfs:p.obfs,'obfs-password':p['obfs-password']}))if(v!==undefined)q.set(k,String(v));return 'hysteria2://'+enc(p.password)+'@'+address+'?'+q+suffix;}
 return null;
}
function renamed(uri,name){if(uri.startsWith('vmess://')&&!uri.includes('@')){const p=JSON.parse(Buffer.from(uri.slice(8),'base64').toString('utf8'));p.ps=name;return 'vmess://'+Buffer.from(JSON.stringify(p)).toString('base64');}return uri.split('#')[0]+'#'+enc(name);}
function nodeShareData(state,id){
 const n=state.nodes.find(n=>n.id===id);if(!n)throw Error('节点不存在');
 let text=null,format='uri';
 if(n.shareUri){try{const raw=renamed(n.shareUri,n.name),parsed=parseProfile(raw).nodes[0];if(n.mihomo&&parsed.mihomo&&sameProxy(n.mihomo,parsed.mihomo)||n.xray&&parsed.xray&&isDeepStrictEqual(n.xray,parsed.xray))text=raw;}catch{}}
 if(!text&&n.mihomo){try{const raw=candidate(n.mihomo,n.name);if(raw){const parsed=parseProfile(raw).nodes[0];if(parsed.mihomo&&sameProxy(n.mihomo,parsed.mihomo))text=raw;}}catch{}}
 if(!text){const config=n.mihomo?{proxies:[{...structuredClone(n.mihomo),name:n.name}]}:{outbounds:[{...structuredClone(n.xray),tag:n.name}]};text='v2rayn://'+Buffer.from(JSON.stringify(config)).toString('base64');format='config';}
 return {name:n.name,text,format,bridged:!!n.bridgeNodeId};
}
function subscriptionShareData(state,id){const s=state.subscriptions.find(s=>s.id===id);if(!s)throw Error('订阅不存在');const u=new URL(s.url);if(!['https:','http:'].includes(u.protocol))throw Error('订阅地址无效');return {name:s.name,text:s.url,format:'subscription'};}
function shareData(state,p){if(p.kind==='node')return nodeShareData(state,p.id);if(p.kind==='subscription')return subscriptionShareData(state,p.id);throw Error('分享类型无效');}
module.exports={nodeShareData,subscriptionShareData,shareData};
