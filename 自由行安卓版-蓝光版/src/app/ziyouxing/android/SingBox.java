package app.ziyouxing.blueglass;
import org.json.*;
import java.util.*;
import static app.ziyouxing.blueglass.Json.*;

public final class SingBox {
  static boolean supports(JSONObject node){
    try{outbound(node,"test");return true;}catch(Exception ignored){return false;}
  }
  static List<String> candidates(JSONObject node){
    String pref=node.optString("preference","auto");
    if(!pref.equals("auto"))return Collections.singletonList(pref);
    List<String> order=new ArrayList<>();
    if(node.has("mihomo"))order.add("mihomo");
    if(Profiles.canXray(node))order.add("xray");
    if(supports(node))order.add("singbox");
    return order;
  }
  static JSONObject outbound(JSONObject node,String tag)throws Exception{
    JSONObject p=node.getJSONObject("mihomo");
    String type=p.getString("type");
    Exception bad=new Exception("此节点的协议或扩展参数暂不支持 sing-box");
    if(!node.optString("bridgeNodeId").isEmpty()||!Arrays.asList("http","socks5","vless","vmess","trojan","ss","hysteria2").contains(type))throw bad;
    for(String k:new String[]{"plugin","ports","fingerprint","pin-sha256","client-certificate","client-key","dialer-proxy"})if(p.has(k))throw bad;
    if(p.optBoolean("disable-sni")||p.optJSONObject("smux")!=null&&p.getJSONObject("smux").optBoolean("enabled"))throw bad;
    JSONObject o=obj("tag",tag,"type",type.equals("ss")?"shadowsocks":type.equals("socks5")?"socks":type,
      "server",p.getString("server"),"server_port",p.getInt("port"));
    if(type.equals("vless")||type.equals("vmess")){
      o.put("uuid",p.getString("uuid"));
      if(type.equals("vmess"))o.put("security",p.optString("cipher","auto")).put("alter_id",p.optInt("alterId"));
      else{
        if(!p.optString("encryption","none").equals("none"))throw bad;
        String flow=p.optString("flow");
        if(!flow.isEmpty()){if(!flow.equals("xtls-rprx-vision"))throw bad;o.put("flow",flow);}
      }
    }else if(type.equals("http")||type.equals("socks5")){
      if(!p.optString("username").isEmpty())o.put("username",p.getString("username")).put("password",p.optString("password"));
      if(type.equals("socks5"))o.put("version","5");
    }else{
      o.put("password",p.getString("password"));
      if(type.equals("ss"))o.put("method",p.getString("cipher"));
      if(type.equals("hysteria2")&&p.has("obfs")){
        if(!p.getString("obfs").equals("salamander"))throw bad;
        o.put("obfs",obj("type","salamander","password",p.getString("obfs-password")));
      }
    }
    JSONObject reality=p.optJSONObject("reality-opts");
    if(p.optBoolean("tls")||reality!=null||type.equals("hysteria2")){
      if(type.equals("ss")||type.equals("socks5"))throw bad;
      JSONObject tls=obj("enabled",true,"server_name",p.optString("servername",p.optString("sni",p.getString("server"))));
      if(p.optBoolean("skip-cert-verify"))tls.put("insecure",true);
      if(p.has("alpn"))tls.put("alpn",p.getJSONArray("alpn"));
      if(reality!=null||p.has("client-fingerprint")&&!type.equals("hysteria2"))
        tls.put("utls",obj("enabled",true,"fingerprint",p.optString("client-fingerprint","chrome")));
      if(reality!=null)tls.put("reality",obj("enabled",true,"public_key",reality.getString("public-key"),"short_id",reality.optString("short-id")));
      o.put("tls",tls);
    }
    String net=p.optString("network","tcp");
    if(!net.equals("tcp")&&!net.equals("raw")){
      if(!Arrays.asList("vmess","vless","trojan").contains(type))throw bad;
      if(net.equals("ws")){
        JSONObject ws=p.optJSONObject("ws-opts");if(ws==null)ws=obj();
        if(ws.optBoolean("v2ray-http-upgrade")||ws.has("max-early-data")||ws.has("early-data-header-name"))throw bad;
        o.put("transport",obj("type","ws","path",ws.optString("path","/"),"headers",ws.optJSONObject("headers")));
      }else if(net.equals("grpc")){
        JSONObject grpc=p.optJSONObject("grpc-opts");
        o.put("transport",obj("type","grpc","service_name",grpc==null?"":grpc.optString("grpc-service-name")));
      }else throw bad;
    }
    return o;
  }
  static JSONObject empty()throws Exception{
    return obj("log",obj("disabled",true),"inbounds",arr(),"outbounds",arr(),"route",obj("rules",arr()));
  }
  static JSONObject attach(JSONObject config,JSONObject node,String tag,int port,String secret)throws Exception{
    config.getJSONArray("inbounds").put(obj("type","socks","tag",tag,"listen","127.0.0.1","listen_port",port,
      "users",arr(obj("username","zyx","password",secret))));
    config.getJSONArray("outbounds").put(outbound(node,tag));
    config.getJSONObject("route").getJSONArray("rules").put(obj("inbound",arr(tag),"action","route","outbound",tag));
    return obj("protocol","socks","tag",tag,"settings",obj("servers",arr(obj("address","127.0.0.1","port",port,
      "users",arr(obj("user","zyx","pass",secret))))));
  }
}
