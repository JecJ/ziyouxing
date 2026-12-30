const Share=require('../ui/share-codec.js');
const YAML = require('yaml');
const { randomUUID } = require('node:crypto');
const MIHOMO_TYPES=new Set(['ss','ssr','vmess','vless','trojan','hysteria','hysteria2','tuic','wireguard','socks5','http','snell','anytls','mieru','ssh']);
function cleanName(s) { return String(s || '未命名节点').replace(/[\r\n,]/g,' ').slice(0,100); }
function base64(s) { return Buffer.from(s.replace(/-/g,'+').replace(/_/g,'/'),'base64').toString('utf8'); }
function wrap(proxy,source) {
  if(!proxy || !MIHOMO_TYPES.has(proxy.type)) throw Error(`暂不支持的节点协议：${proxy?.type || '未知'}`);
  if(!proxy.server || !Number.isInteger(Number(proxy.port)) || Number(proxy.port)<1 || Number(proxy.port)>65535) throw Error('节点地址或端口无效');
  const p=structuredClone(proxy);p.name=cleanName(p.name);p.port=Number(p.port);
  // Provider paths, dialer references and foreign interface bindings must not escape the imported profile.
  for(const k of ['dialer-proxy','interface-name','routing-mark']) delete p[k];
  return {id:randomUUID(),name:p.name,source,preference:'auto',mihomo:p};
}
function uri(line,source) {
  line=Share.normalizeUri(line);const extra=Share.extraProxy(line);if(extra)return wrap(extra,source);
  if(line.startsWith('vmess://')&&!line.includes('@')) {
    const v=JSON.parse(base64(line.slice(8))); const p={name:v.ps,type:'vmess',server:v.add,port:Number(v.port),uuid:v.id,alterId:Number(v.aid||0),cipher:v.scy||'auto',udp:true,tls:v.tls==='tls',servername:v.sni||v.host,'client-fingerprint':v.fp||'chrome'};
    if(v.net==='ws'){p.network='ws';p['ws-opts']={path:v.path||'/',headers:{Host:v.host||v.add}};}
    else if(v.net==='grpc'){p.network='grpc';p['grpc-opts']={'grpc-service-name':v.path||''};}
    else if(v.net && !['tcp','raw'].includes(v.net)){const host=String(v.add).includes(':')?'['+v.add+']':v.add,u=new URL('vmess://'+encodeURIComponent(v.id)+'@'+host+':'+v.port);u.hash=cleanName(v.ps||v.add);for(const [k,value] of Object.entries({type:v.net,security:v.tls||'none',encryption:v.scy||'auto',alterId:v.aid||0,sni:v.sni||v.host||v.add,fp:v.fp||'chrome',path:v.path||'/',host:v.host||'',mode:v.type||'auto',serviceName:v.path||'',alpn:v.alpn||'',allowInsecure:v.insecure||'0'}))u.searchParams.set(k,String(value));return xrayUri(u,source);}
    return wrap(p,source);
  }
  if(line.startsWith('ss://')) {
    let value=line.slice(5), hash=value.indexOf('#'); const name=hash<0?'Shadowsocks':decodeURIComponent(value.slice(hash+1));value=hash<0?value:value.slice(0,hash);
    if(!value.includes('@')) value=base64(value);
    const u=new URL('ss://'+value);
    let auth=decodeURIComponent(u.username)+(u.password?':'+decodeURIComponent(u.password):'');if(!auth.includes(':'))auth=base64(auth);
    const split=auth.indexOf(':');return wrap(Share.ssPlugin({name,type:'ss',server:u.hostname.replace(/^\[|\]$/g,''),port:Number(u.port),cipher:auth.slice(0,split),password:auth.slice(split+1),udp:true},u.searchParams.get('plugin')),source);
  }
  const u=new URL(line);const type=u.protocol.slice(0,-1);const q=u.searchParams;
  const p={name:decodeURIComponent(u.hash.slice(1))||`${u.hostname}:${u.port}`,type:type==='hy2'?'hysteria2':type==='https'?'http':type,server:u.hostname.replace(/^\[|\]$/g,''),port:Number(u.port||(type==='socks5'?1080:type==='http'?80:443)),udp:true};
  if(['vless','trojan','vmess'].includes(type)) {
    const network=q.get('type')||'tcp'; const security=q.get('security')||(type==='trojan'?'tls':'none');
    if(!['tcp','raw','ws','grpc'].includes(network)) return xrayUri(u,source);
    p.tls=security!=='none';p.servername=q.get('sni')||q.get('peer')||p.server;p['client-fingerprint']=q.get('fp')||'chrome';
    if(q.get('allowInsecure')==='1')p['skip-cert-verify']=true;
    if(type==='vmess'){p.uuid=decodeURIComponent(u.username);p.cipher=q.get('encryption')||'auto';p.alterId=Number(q.get('alterId')||0);}
    else if(type==='vless'){p.uuid=decodeURIComponent(u.username);if(q.get('flow'))p.flow=q.get('flow');if(q.get('encryption') && q.get('encryption')!=='none')return xrayUri(u,source);}
    else p.password=decodeURIComponent(u.username);
    if(security==='reality')p['reality-opts']={'public-key':q.get('pbk')||'', 'short-id':q.get('sid')||''};
    if(network==='ws'){p.network='ws';p['ws-opts']={path:q.get('path')||'/',headers:{Host:q.get('host')||p.server}};}
    if(network==='grpc'){p.network='grpc';p['grpc-opts']={'grpc-service-name':q.get('serviceName')||''};}
  } else if(['hy2','hysteria2'].includes(type)) {p.password=decodeURIComponent(u.username);p.sni=q.get('sni')||p.server;p['skip-cert-verify']=q.get('insecure')==='1';if(q.get('obfs')){p.obfs=q.get('obfs');p['obfs-password']=q.get('obfs-password')||'';}}
  else if(['socks5','http','https'].includes(type)){p.username=decodeURIComponent(u.username);p.password=decodeURIComponent(u.password);if(type==='https'){p.tls=true;p.sni=q.get('sni')||p.server;p['skip-cert-verify']=q.get('allowInsecure')==='1';}}
  else throw Error(`暂不支持的链接类型：${type}`);
  return wrap(p,source);
}
function xrayUri(u,source){
  const q=u.searchParams, protocol=u.protocol.slice(0,-1), network=q.get('type')||'tcp';
  if(!['tcp','raw','ws','grpc','xhttp','httpupgrade','kcp'].includes(network))throw Error(`尚未实现该传输格式：${network}`);
  const host=u.hostname.replace(/^\[|\]$/g,'');const user=['vless','vmess'].includes(protocol)?{id:decodeURIComponent(u.username),...(protocol==='vless'?{encryption:q.get('encryption')||'none',...(q.get('flow')?{flow:q.get('flow')}:{})}:{security:q.get('encryption')||'auto',alterId:Number(q.get('alterId')||0)})}:{password:decodeURIComponent(u.username)};
  const stream={network,security:q.get('security')||(protocol==='trojan'?'tls':'none')};
  if(stream.security==='reality')stream.realitySettings={serverName:q.get('sni')||host,fingerprint:q.get('fp')||'chrome',publicKey:q.get('pbk')||'',shortId:q.get('sid')||'',spiderX:q.get('spx')||'/'};
  if(stream.security==='tls')stream.tlsSettings={serverName:q.get('sni')||host,allowInsecure:q.get('allowInsecure')==='1',fingerprint:q.get('fp')||'chrome'};
  if(network==='xhttp')stream.xhttpSettings={host:q.get('host')||'',path:q.get('path')||'/',mode:q.get('mode')||'auto'};
  if(network==='httpupgrade')stream.httpupgradeSettings={host:q.get('host')||host,path:q.get('path')||'/'};
  if(network==='kcp')throw Error('KCP 链接参数存在多种格式，请改用 Xray JSON 导入');
  const out={protocol,settings:['vless','vmess'].includes(protocol)?{vnext:[{address:host,port:Number(u.port||443),users:[user]}]}:{servers:[{address:host,port:Number(u.port||443),...user}]},streamSettings:stream};
  return {id:randomUUID(),name:cleanName(decodeURIComponent(u.hash.slice(1))||host),source,preference:'auto',xray:out};
}
function parseProfile(content,source='本地导入') {
  if(typeof content!=='string'||content.length>8*1024*1024)throw Error('导入内容为空或超过 8 MB');
  let text=Share.unpack(content);if(!text)throw Error('导入内容为空');
  if(!text.includes('://')&&!/^(\{|\[|proxies\s*:)/.test(text)&&/^[\w+/=\s-]+$/.test(text)) {const decoded=base64(text);if(decoded.includes('://'))text=decoded;}
  const nodes=[],warnings=[];
  if(/^[a-z][a-z0-9+.-]*:\/\//i.test(text)) {
    for(const [i,line] of text.split(/\r?\n/).entries()){if(!line.trim())continue;try{nodes.push({...uri(line.trim(),source),shareUri:line.trim()});}catch(e){warnings.push(`第 ${i+1} 行：${e.message}`);}}
  } else {
    const doc=YAML.parseDocument(text,{maxAliasCount:50,uniqueKeys:true});if(doc.errors.length)throw Error('配置格式错误：'+doc.errors[0].message);
    const value=doc.toJS({maxAliasCount:50});
    if(value?.outbounds) {
      for(const out of value.outbounds){if(['freedom','blackhole','dns','loopback'].includes(out.protocol))continue;
        if(!['vless','vmess','trojan','shadowsocks','socks','http','wireguard','hysteria','masque'].includes(out.protocol)){warnings.push(`跳过协议 ${out.protocol}`);continue;}
        if(out.proxySettings||out.streamSettings?.sockopt?.dialerProxy){warnings.push(`跳过依赖其他出站的 ${out.tag||out.protocol}`);continue;}
        const copy=structuredClone(out);delete copy.tag;
        nodes.push({id:randomUUID(),name:cleanName(out.tag||out.protocol),source,preference:'xray',xray:copy});
      }
      warnings.push('已提取 Xray 出站节点；原文件的入站、路由和 DNS 不会覆盖软件设置。');
    } else {
      const list=Array.isArray(value)?value:value?.proxies;
      if(!Array.isArray(list))throw Error('未找到节点。支持节点链接、Base64 订阅、含 proxies 的 YAML 或 Xray JSON；仅含远程 provider 的配置请导入其节点订阅地址。');
      for(const p of list){try{nodes.push(wrap(p,source));}catch(e){warnings.push(e.message);}}
      if(value?.rules||value?.['proxy-groups'])warnings.push('已提取节点；使用自由行内置分流，不执行文件原有规则和远程配置。');
    }
  }
  if(!nodes.length)throw Error(warnings.join('\n')||'没有可用节点');
  if(nodes.length>500)throw Error('单次最多导入 500 个节点');
  return {nodes,warnings};
}
// Xray 26.12.22 accepts flat outbound settings. Keep stored profiles portable.
function toXray(node){
  const out=profileOutbound(node);
  if(!['socks','http','shadowsocks','trojan','vmess','vless'].includes(out.protocol))return out;
  const s=out.settings;
  if(!s)return out;
  const key=['vmess','vless'].includes(out.protocol)?'vnext':'servers';
  if(!(key in s))return out;
  const list=s[key];
  if(!Array.isArray(list)||list.length!==1||!list[0])throw Error('Xray 节点需要单个服务器');
  const {users,...server}=list[0];
  if(users!=null&&(!Array.isArray(users)||users.length>1))throw Error('Xray 节点只支持单个用户');
  delete s[key];
  Object.assign(s,server,users?.[0]||{});
  return out;
}
function profileOutbound(node){
  if(node.xray)return structuredClone(node.xray);
  const p=node.mihomo;if(!p||!['vless','vmess','trojan','ss','socks5','http'].includes(p.type))throw Error('此节点暂不支持 Xray 转换');
  if(p.plugin||p['smux']?.enabled||p['dialer-proxy'])throw Error('此节点扩展参数暂不支持 Xray 转换');
  const network=p.network||'tcp';if(!['tcp','ws','grpc'].includes(network))throw Error('此传输暂不支持 Xray 转换');
  let settings,protocol=p.type;
  if(['vless','vmess'].includes(p.type))settings={vnext:[{address:p.server,port:p.port,users:[{id:p.uuid,...(p.type==='vless'?{encryption:p.encryption||'none',...(p.flow?{flow:p.flow}:{})}:{security:p.cipher||'auto',alterId:p.alterId||0})}]}]};
  else if(p.type==='trojan')settings={servers:[{address:p.server,port:p.port,password:p.password}]};
  else if(p.type==='ss'){protocol='shadowsocks';settings={servers:[{address:p.server,port:p.port,method:p.cipher,password:p.password}]};}
  else {protocol=p.type==='socks5'?'socks':'http';settings={servers:[{address:p.server,port:p.port,...(p.username?{users:[{user:p.username,pass:p.password||''}]}:{})}]};}
  const stream={network,security:p['reality-opts']?'reality':p.tls?'tls':'none'};
  if(p['reality-opts'])stream.realitySettings={serverName:p.servername||p.server,fingerprint:p['client-fingerprint']||'chrome',publicKey:p['reality-opts']['public-key'],shortId:p['reality-opts']['short-id']||''};
  else if(p.tls)stream.tlsSettings={serverName:p.servername||p.sni||p.server,allowInsecure:!!p['skip-cert-verify'],fingerprint:p['client-fingerprint']||'chrome',...(p.alpn?{alpn:p.alpn}:{})};
  if(network==='ws')stream.wsSettings={path:p['ws-opts']?.path||'/',headers:p['ws-opts']?.headers||{}};
  if(network==='grpc')stream.grpcSettings={serviceName:p['grpc-opts']?.['grpc-service-name']||''};
  return {protocol,settings,streamSettings:stream};
}
function canXray(n){try{toXray(n);return true;}catch{return false;}}
module.exports={parseProfile,toXray,canXray,cleanName};
