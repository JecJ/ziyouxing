package app.ziyouxing.blueglass;
import org.json.*;
import org.yaml.snakeyaml.Yaml;
import org.yaml.snakeyaml.LoaderOptions;
import org.yaml.snakeyaml.constructor.SafeConstructor;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import static app.ziyouxing.blueglass.Json.*;

public final class Profiles {
  private static final Set<String> TYPES=new HashSet<>(Arrays.asList("ss","ssr","vmess","vless","trojan","hysteria","hysteria2","tuic","wireguard","socks5","http","snell","anytls","mieru","ssh"));
  public static class Result {public JSONArray nodes=new JSONArray(),warnings=new JSONArray();}
  static String decode(String s){try{return URLDecoder.decode(s.replace("+","%2B"),"UTF-8");}catch(Exception e){return s;}}
  static String b64(String s){return new String(Base64.getDecoder().decode(s.replace('-','+').replace('_','/').replaceAll("\\s","")),StandardCharsets.UTF_8);}
  static Map<String,String> query(URI u){Map<String,String> q=new HashMap<>();if(u.getRawQuery()!=null)for(String p:u.getRawQuery().split("&")){String[] v=p.split("=",2);q.put(decode(v[0]),v.length>1?decode(v[1]):"");}return q;}
  static String name(String s){return s.replaceAll("[\\r\\n,]"," ").substring(0,Math.min(s.length(),100));}
  static JSONObject wrap(JSONObject p,String source)throws Exception{
    if(!TYPES.contains(p.optString("type")))throw new Exception("不支持的协议："+p.optString("type"));
    int port=p.optInt("port");if(port<1||port>65535||p.optString("server").isEmpty())throw new Exception("无效的节点地址或端口");
    p=copy(p);p.remove("dialer-proxy");p.remove("interface-name");p.remove("routing-mark");
    return obj("id",UUID.randomUUID().toString(),"name",name(p.optString("name","未命名节点")),"source",source,"preference","auto","mihomo",p);
  }
  static JSONObject rawXray(JSONObject out,String label,String source)throws Exception{
    if(out.has("proxySettings")||out.optJSONObject("streamSettings")!=null&&out.getJSONObject("streamSettings").optJSONObject("sockopt")!=null&&out.getJSONObject("streamSettings").getJSONObject("sockopt").has("dialerProxy"))throw new Exception("暂不支持依赖其他出站的配置");
    JSONObject c=copy(out);c.remove("tag");return obj("id",UUID.randomUUID().toString(),"name",name(label),"source",source,"preference","auto","xray",c);
  }
  public static Result parse(String text,String source)throws Exception{
    if(text==null||text.length()>8*1024*1024)throw new Exception("内容过大，最多 8 MB");text=ShareLinks.unpack(text);if(text.isEmpty())throw new Exception("内容为空");
    if(!text.contains("://")&&text.matches("[A-Za-z0-9+/=_\\s-]+")){try{String d=b64(text);if(d.contains("://"))text=d;}catch(Exception ignored){}}
    Result r=new Result();
    if(text.matches("(?s)^[a-zA-Z][a-zA-Z0-9+.-]*://.*")){
      int i=0;for(String line:text.split("\\r?\\n")){i++;if(line.trim().isEmpty())continue;try{JSONObject n=link(line.trim(),source);n.put("shareUri",line.trim());r.nodes.put(n);}catch(Exception e){r.warnings.put("第 "+i+" 行："+e.getMessage());}}
    }else{
      LoaderOptions opts=new LoaderOptions();opts.setMaxAliasesForCollections(30);opts.setCodePointLimit(8*1024*1024);opts.setAllowDuplicateKeys(false);
      Object value=new Yaml(new SafeConstructor(opts)).load(text);
      JSONObject doc=value instanceof Map?new JSONObject((Map<?,?>)value):new JSONObject();
      if(doc.has("outbounds")){
        JSONArray outs=doc.getJSONArray("outbounds");for(int i=0;i<outs.length();i++){JSONObject o=outs.getJSONObject(i);String p=o.optString("protocol");if(Arrays.asList("freedom","blackhole","dns","loopback").contains(p))continue;try{r.nodes.put(rawXray(o,o.optString("tag",p),source));}catch(Exception e){r.warnings.put(e.getMessage());}}
        r.warnings.put("仅导入独立出站，原文件入站、路由及 DNS 不会覆盖软件设置。");
      }
      if(doc.has("proxies")||!doc.has("outbounds")){
        JSONArray ps=value instanceof List?new JSONArray((List<?>)value):doc.optJSONArray("proxies");if(ps==null)throw new Exception("未找到节点；请导入节点链接、含 proxies 的 YAML 或 Xray JSON");
        for(int i=0;i<ps.length();i++){try{r.nodes.put(wrap(ps.getJSONObject(i),source));}catch(Exception e){r.warnings.put(e.getMessage());}}
        if(doc.has("rules")||doc.has("proxy-groups"))r.warnings.put("已提取节点，使用自由行的分流规则。");
      }
    }
    if(r.nodes.length()==0)throw new Exception(r.warnings.length()>0?r.warnings.getString(0):"没有可用节点");if(r.nodes.length()>300)throw new Exception("单次最多导入 300 个节点");return r;
  }
  static JSONObject link(String text,String source)throws Exception{
    text=ShareLinks.normalize(text);JSONObject extra=ShareLinks.extra(text);if(extra!=null)return wrap(extra,source);
    if(text.startsWith("vmess://")&&!text.contains("@")){
      JSONObject v=new JSONObject(b64(text.substring(8)));String net=v.optString("net","tcp");JSONObject p=obj("name",v.optString("ps","VMess"),"type","vmess","server",v.getString("add"),"port",v.getInt("port"),"uuid",v.getString("id"),"alterId",v.optInt("aid"),"cipher",v.optString("scy","auto"),"udp",true,"tls",v.optString("tls").equals("tls"),"servername",v.optString("sni",v.optString("host")),"client-fingerprint",v.optString("fp","chrome"));
      if(!Arrays.asList("tcp","raw","ws","grpc").contains(net)){Map<String,String> q=new HashMap<>();q.put("type",net);q.put("security",v.optString("tls","none"));q.put("encryption",v.optString("scy","auto"));q.put("alterId",String.valueOf(v.optInt("aid")));q.put("sni",v.optString("sni",v.optString("host",v.getString("add"))));q.put("fp",v.optString("fp","chrome"));q.put("path",v.optString("path","/"));q.put("host",v.optString("host"));q.put("mode",v.optString("type","auto"));return xrayLink("vmess",v.getString("id"),v.getString("add"),v.getInt("port"),v.optString("ps","VMess"),q,source);}transport(p,net,v.optString("path","/"),v.optString("host"),v.optString("path"));return wrap(p,source);
    }
    if(text.startsWith("ss://")){
      String body=text.substring(5),label="Shadowsocks";int hash=body.indexOf('#');if(hash>=0){label=decode(body.substring(hash+1));body=body.substring(0,hash);}if(!body.contains("@"))body=b64(body);
      URI u=new URI("ss://"+body);String auth=decode(u.getRawUserInfo());if(!auth.contains(":"))auth=b64(auth);int pos=auth.indexOf(':');if(pos<1)throw new Exception("SS 认证格式无效");
      return wrap(ShareLinks.ssPlugin(obj("name",label,"type","ss","server",u.getHost(),"port",u.getPort(),"cipher",auth.substring(0,pos),"password",auth.substring(pos+1),"udp",true),query(u).get("plugin")),source);
    }
    URI u=new URI(text);String type=u.getScheme().toLowerCase(Locale.ROOT);Map<String,String> q=query(u);String server=u.getHost();if(server==null)throw new Exception("节点地址无效");server=server.replaceAll("^\\[|\\]$","");
    int port=u.getPort()>=0?u.getPort():type.equals("socks5")?1080:type.equals("http")?80:443;String label=u.getRawFragment()!=null?decode(u.getRawFragment()):server;
    String user=decode(u.getRawUserInfo()==null?"":u.getRawUserInfo());JSONObject p=obj("name",label,"type",type.equals("hy2")?"hysteria2":type.equals("https")?"http":type,"server",server,"port",port,"udp",true);
    if(type.equals("vless")||type.equals("trojan")||type.equals("vmess")){
      String network=q.getOrDefault("type","tcp"),security=q.getOrDefault("security",type.equals("trojan")?"tls":"none");
      if(network.equals("xhttp")||network.equals("httpupgrade")||type.equals("vless")&&!q.getOrDefault("encryption","none").equals("none"))return xrayLink(type,user,server,port,label,q,source);
      if(type.equals("vmess")){p.put("uuid",user);p.put("cipher",q.getOrDefault("encryption","auto"));p.put("alterId",Integer.parseInt(q.getOrDefault("alterId","0")));}
      else if(type.equals("vless")){p.put("uuid",user);if(q.containsKey("flow"))p.put("flow",q.get("flow"));}else p.put("password",user);
      p.put("tls",!security.equals("none"));p.put("servername",q.getOrDefault("sni",q.getOrDefault("peer",server)));p.put("client-fingerprint",q.getOrDefault("fp","chrome"));
      if(q.getOrDefault("allowInsecure","0").equals("1"))p.put("skip-cert-verify",true);
      if(security.equals("reality"))p.put("reality-opts",obj("public-key",q.getOrDefault("pbk",""),"short-id",q.getOrDefault("sid","")));
      transport(p,network,q.getOrDefault("path","/"),q.getOrDefault("host",server),q.getOrDefault("serviceName",""));
    }else if(type.equals("hysteria2")||type.equals("hy2")){
      p.put("password",user);p.put("sni",q.getOrDefault("sni",server));p.put("skip-cert-verify",q.getOrDefault("insecure","0").equals("1"));if(q.containsKey("obfs")){p.put("obfs",q.get("obfs"));p.put("obfs-password",q.getOrDefault("obfs-password",""));}
    }else if(type.equals("socks5")||type.equals("http")||type.equals("https")){if(type.equals("https")){p.put("tls",true);p.put("sni",q.getOrDefault("sni",server));p.put("skip-cert-verify",q.getOrDefault("allowInsecure","0").equals("1"));}int i=user.indexOf(':');p.put("username",i>=0?user.substring(0,i):user);p.put("password",i>=0?user.substring(i+1):"");}
    else throw new Exception("暂不支持链接协议："+type);
    return wrap(p,source);
  }
  static void transport(JSONObject p,String net,String path,String host,String service)throws Exception{
    if(net.equals("ws")){p.put("network","ws");p.put("ws-opts",obj("path",path,"headers",obj("Host",host)));}
    else if(net.equals("grpc")){p.put("network","grpc");p.put("grpc-opts",obj("grpc-service-name",service));}
    else if(!net.equals("tcp")&&!net.equals("raw"))throw new Exception("复杂传输请使用原生 Xray JSON 导入："+net);
  }
  static JSONObject xrayLink(String protocol,String user,String server,int port,String label,Map<String,String>q,String source)throws Exception{
    String network=q.getOrDefault("type","tcp");JSONObject stream=obj("network",network,"security",q.getOrDefault("security",protocol.equals("trojan")?"tls":"none"));
    if(stream.getString("security").equals("reality"))stream.put("realitySettings",obj("serverName",q.getOrDefault("sni",server),"fingerprint",q.getOrDefault("fp","chrome"),"publicKey",q.getOrDefault("pbk",""),"shortId",q.getOrDefault("sid",""),"spiderX",q.getOrDefault("spx","/")));
    if(stream.getString("security").equals("tls"))stream.put("tlsSettings",obj("serverName",q.getOrDefault("sni",server),"allowInsecure",q.getOrDefault("allowInsecure","0").equals("1")));
    if(network.equals("xhttp"))stream.put("xhttpSettings",obj("host",q.getOrDefault("host",""),"path",q.getOrDefault("path","/"),"mode",q.getOrDefault("mode","auto")));
    else if(network.equals("httpupgrade"))stream.put("httpupgradeSettings",obj("host",q.getOrDefault("host",server),"path",q.getOrDefault("path","/")));
    else if(network.equals("ws"))stream.put("wsSettings",obj("path",q.getOrDefault("path","/"),"headers",obj("Host",q.getOrDefault("host",server))));
    else if(network.equals("grpc"))stream.put("grpcSettings",obj("serviceName",q.getOrDefault("serviceName","")));
    else if(!network.equals("tcp")&&!network.equals("raw"))throw new Exception("暂不支持传输："+network);
    JSONObject settings;if(protocol.equals("vless")||protocol.equals("vmess")){JSONObject auth=obj("id",user);if(protocol.equals("vless")){auth.put("encryption",q.getOrDefault("encryption","none"));if(q.containsKey("flow"))auth.put("flow",q.get("flow"));}else{auth.put("security",q.getOrDefault("encryption","auto"));auth.put("alterId",Integer.parseInt(q.getOrDefault("alterId","0")));}settings=obj("vnext",arr(obj("address",server,"port",port,"users",arr(auth))));}else settings=obj("servers",arr(obj("address",server,"port",port,"password",user)));
    return rawXray(obj("protocol",protocol,"settings",settings,"streamSettings",stream),label,source);
  }
  public static JSONObject toXray(JSONObject node)throws Exception{
    JSONObject out=profileOutbound(node);
    String protocol=out.optString("protocol");
    JSONObject settings=out.optJSONObject("settings");
    if(settings==null||!Arrays.asList("socks","http","shadowsocks","trojan","vmess","vless").contains(protocol))return out;
    String key=protocol.equals("vmess")||protocol.equals("vless")?"vnext":"servers";
    if(!settings.has(key))return out;
    JSONArray list=settings.getJSONArray(key);
    if(list.length()!=1)throw new Exception("Xray 节点需要单个服务器");
    JSONObject server=list.getJSONObject(0);
    JSONArray users=server.optJSONArray("users");
    if(server.has("users")&&(users==null||users.length()>1))throw new Exception("Xray 节点只支持单个用户");
    settings.remove(key);
    server.remove("users");
    for(Iterator<String> it=server.keys();it.hasNext();){String k=it.next();settings.put(k,server.get(k));}
    if(users!=null&&users.length()==1){
      JSONObject user=users.getJSONObject(0);
      for(Iterator<String> it=user.keys();it.hasNext();){String k=it.next();settings.put(k,user.get(k));}
    }
    return out;
  }
  private static JSONObject profileOutbound(JSONObject node)throws Exception{
    if(node.has("xray"))return copy(node.getJSONObject("xray"));JSONObject p=node.getJSONObject("mihomo");String type=p.getString("type"),network=p.optString("network","tcp");
    if(!Arrays.asList("vless","vmess","trojan","ss","socks5","http").contains(type)||p.has("plugin")||!Arrays.asList("tcp","ws","grpc").contains(network))throw new Exception("该节点暂不能转换到 Xray");
    JSONObject settings;String protocol=type;
    if(type.equals("vless")||type.equals("vmess")){JSONObject user=obj("id",p.getString("uuid"));if(type.equals("vless")){user.put("encryption",p.optString("encryption","none"));if(p.has("flow"))user.put("flow",p.get("flow"));}else{user.put("security",p.optString("cipher","auto"));user.put("alterId",p.optInt("alterId"));}settings=obj("vnext",arr(obj("address",p.getString("server"),"port",p.getInt("port"),"users",arr(user))));}
    else {JSONObject s=obj("address",p.getString("server"),"port",p.getInt("port"));if(type.equals("ss")){protocol="shadowsocks";s.put("method",p.getString("cipher"));s.put("password",p.getString("password"));}else if(type.equals("trojan"))s.put("password",p.getString("password"));else{protocol=type.equals("socks5")?"socks":"http";if(!p.optString("username").isEmpty())s.put("users",arr(obj("user",p.optString("username"),"pass",p.optString("password"))));}settings=obj("servers",arr(s));}
    JSONObject stream=obj("network",network,"security",p.has("reality-opts")?"reality":p.optBoolean("tls")?"tls":"none");
    if(p.has("reality-opts")){JSONObject r=p.getJSONObject("reality-opts");stream.put("realitySettings",obj("serverName",p.optString("servername",p.getString("server")),"fingerprint",p.optString("client-fingerprint","chrome"),"publicKey",r.getString("public-key"),"shortId",r.optString("short-id")));}
    else if(p.optBoolean("tls")){JSONObject tls=obj("serverName",p.optString("servername",p.getString("server")),"allowInsecure",p.optBoolean("skip-cert-verify"),"fingerprint",p.optString("client-fingerprint","chrome"));if(p.has("alpn"))tls.put("alpn",p.get("alpn"));stream.put("tlsSettings",tls);}
    if(network.equals("ws")){JSONObject w=p.optJSONObject("ws-opts");stream.put("wsSettings",obj("path",w!=null?w.optString("path","/"):"/","headers",w!=null?w.optJSONObject("headers"):new JSONObject()));}
    if(network.equals("grpc"))stream.put("grpcSettings",obj("serviceName",p.getJSONObject("grpc-opts").optString("grpc-service-name")));
    return obj("protocol",protocol,"settings",settings,"streamSettings",stream);
  }
  public static boolean canXray(JSONObject n){try{toXray(n);return true;}catch(Exception e){return false;}}
  private static String encode(String value)throws Exception{return java.net.URLEncoder.encode(value,"UTF-8").replace("+","%20");}
  private static String uriFor(JSONObject p,String label)throws Exception{
    Set<String> supported=new HashSet<>(Arrays.asList("name","type","server","port","username","password","udp","uuid","tls","servername","client-fingerprint","skip-cert-verify","flow","reality-opts","network","ws-opts","grpc-opts","encryption","cipher","sni","obfs","obfs-password"));java.util.Iterator<String> keys=p.keys();while(keys.hasNext())if(!supported.contains(keys.next()))return null;if(p.has("udp")&&!p.getBoolean("udp"))return null;
    JSONObject ws=p.optJSONObject("ws-opts");if(ws!=null){java.util.Iterator<String> w=ws.keys();while(w.hasNext())if(!Arrays.asList("path","headers").contains(w.next()))return null;JSONObject h=ws.optJSONObject("headers");if(h!=null){java.util.Iterator<String> hs=h.keys();while(hs.hasNext())if(!hs.next().equalsIgnoreCase("Host"))return null;}}
    JSONObject reality=p.optJSONObject("reality-opts");if(reality!=null){java.util.Iterator<String> rk=reality.keys();while(rk.hasNext())if(!Arrays.asList("public-key","short-id").contains(rk.next()))return null;}JSONObject grpc=p.optJSONObject("grpc-opts");if(grpc!=null){java.util.Iterator<String> gk=grpc.keys();while(gk.hasNext())if(!gk.next().equals("grpc-service-name"))return null;}
    String type=p.getString("type"),host=p.getString("server");if(host.contains(":"))host="["+host+"]";String address=host+":"+p.getInt("port"),suffix="#"+encode(label);
    if(type.equals("socks5")||type.equals("http")){if(type.equals("http")&&p.optString("username").isEmpty())return null;String user=p.optString("username");return type+"://"+(user.isEmpty()?"":encode(user)+":"+encode(p.optString("password"))+"@")+address+suffix;}
    if(type.equals("ss")&&!p.has("plugin")){String auth=Base64.getUrlEncoder().withoutPadding().encodeToString((p.getString("cipher")+":"+p.getString("password")).getBytes(StandardCharsets.UTF_8));return "ss://"+auth+"@"+address+suffix;}
    if(type.equals("vless")||type.equals("trojan")){
      String network=p.optString("network","tcp");if(!Arrays.asList("tcp","ws","grpc").contains(network))return null;
      StringBuilder q=new StringBuilder("type=").append(encode(network)).append("&security=").append(p.has("reality-opts")?"reality":p.optBoolean("tls")?"tls":"none");
      if(p.has("servername"))q.append("&sni=").append(encode(p.getString("servername")));if(p.has("client-fingerprint"))q.append("&fp=").append(encode(p.getString("client-fingerprint")));if(p.has("flow"))q.append("&flow=").append(encode(p.getString("flow")));if(p.optBoolean("skip-cert-verify"))q.append("&allowInsecure=1");
      if(p.has("reality-opts")){JSONObject r=p.getJSONObject("reality-opts");q.append("&pbk=").append(encode(r.getString("public-key"))).append("&sid=").append(encode(r.optString("short-id")));}
      if(network.equals("ws")){JSONObject w=p.optJSONObject("ws-opts");if(w!=null){q.append("&path=").append(encode(w.optString("path","/")));JSONObject headers=w.optJSONObject("headers");if(headers!=null)q.append("&host=").append(encode(headers.optString("Host",headers.optString("host"))));}}
      if(network.equals("grpc"))q.append("&serviceName=").append(encode(p.getJSONObject("grpc-opts").optString("grpc-service-name")));
      if(type.equals("vless"))q.append("&encryption=").append(encode(p.optString("encryption","none")));
      return type+"://"+encode(p.getString(type.equals("vless")?"uuid":"password"))+"@"+address+"?"+q+suffix;
    }
    if(type.equals("hysteria2")){String q="sni="+encode(p.optString("sni",p.getString("server")))+(p.optBoolean("skip-cert-verify")?"&insecure=1":"");if(p.has("obfs"))q+="&obfs="+encode(p.getString("obfs"))+"&obfs-password="+encode(p.optString("obfs-password"));return "hysteria2://"+encode(p.getString("password"))+"@"+address+"?"+q+suffix;}
    return null;
  }
  public static String share(JSONObject n)throws Exception{
    if(n.has("shareUri"))return n.getString("shareUri");
    if(n.has("mihomo")){JSONObject p=n.getJSONObject("mihomo");String link=uriFor(p,n.getString("name"));if(link!=null)return link;return obj("proxies",arr(copy(p))).toString();}
    JSONObject out=copy(n.getJSONObject("xray"));out.put("tag",n.getString("name"));return obj("outbounds",arr(out)).toString();
  }
}
