package app.ziyouxing.blueglass;
import org.json.*;import java.net.*;import java.nio.charset.StandardCharsets;import java.util.*;import static app.ziyouxing.blueglass.Json.*;
public final class LandingProxy {
 public static JSONObject normalize(JSONObject input,JSONObject previous)throws Exception{
  if(input==null||!(input.opt("enabled") instanceof Boolean))throw new Exception("落地代理配置无效");
  boolean enabled=input.getBoolean("enabled");String type=input.optString("type","socks5"),server=input.optString("server").trim(),user=input.optString("username"),pass=input.optBoolean("keepPassword")&&input.optString("password").isEmpty()&&previous!=null?previous.optString("password"):input.optString("password");
  if(!Arrays.asList("socks5","http").contains(type))throw new Exception("请选择 SOCKS5 或 HTTP 落地代理");
  if((user+pass).matches("(?s).*[\\r\\n\\x00].*")||user.length()>512||pass.length()>512)throw new Exception("落地代理账号或密码格式无效");
  if(type.equals("socks5")&&(user.getBytes(StandardCharsets.UTF_8).length>255||pass.getBytes(StandardCharsets.UTF_8).length>255))throw new Exception("SOCKS5 账号和密码最多各 255 字节");
  if(!pass.isEmpty()&&user.isEmpty())throw new Exception("填写密码时请同时填写用户名");
  if(server.startsWith("[")&&server.endsWith("]"))server=server.substring(1,server.length()-1);
  double number=input.has("port")&&!input.optString("port").isEmpty()?input.getDouble("port"):0;int port=(int)number;
  if(!enabled&&server.isEmpty()&&number==0)return obj("enabled",false,"type",type,"server","","port",0,"username",user,"password",pass);
  if(server.isEmpty()||server.matches("(?s).*[\\s/@?#\\\\].*"))throw new Exception("请输入代理 IP 或域名，不要包含协议和端口");
  if(server.contains(":")){if(!server.matches("[0-9a-fA-F:.]+")||!(InetAddress.getByName(server) instanceof Inet6Address))throw new Exception("落地代理地址无效");}
  else{server=IDN.toASCII(server);if(server.length()>253)throw new Exception("落地代理地址无效");for(String part:server.split("\\.",-1))if(!part.matches("[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?"))throw new Exception("落地代理地址无效");}
  if(number!=port||port<1||port>65535)throw new Exception("落地代理端口须为 1～65535 的整数");
  return obj("enabled",enabled,"type",type,"server",server,"port",port,"username",user,"password",pass);
 }
 public static JSONObject publicValue(JSONObject value)throws Exception{JSONObject safe=value==null?obj("enabled",false,"type","socks5","server","","port",0,"username",""):copy(value);safe.put("hasPassword",!safe.optString("password").isEmpty());safe.remove("password");return safe;}
 public static JSONObject mihomo(JSONObject value,String tag,String upstream)throws Exception{JSONObject v=normalize(value,null),p=obj("name",tag,"type",v.getString("type"),"server",v.getString("server"),"port",v.getInt("port"),"dialer-proxy",upstream);if(!v.optString("username").isEmpty()){p.put("username",v.getString("username"));p.put("password",v.getString("password"));}if(v.getString("type").equals("socks5"))p.put("udp",true);return p;}
 public static JSONObject xray(JSONObject value,String tag,String upstream)throws Exception{JSONObject v=normalize(value,null),server=obj("address",v.getString("server"),"port",v.getInt("port"));if(!v.optString("username").isEmpty())server.put("users",arr(obj("user",v.getString("username"),"pass",v.getString("password"))));return obj("tag",tag,"protocol",v.getString("type").equals("socks5")?"socks":"http","settings",obj("servers",arr(server)),"streamSettings",obj("sockopt",obj("dialerProxy",upstream)));}
 public static JSONArray wrapXray(JSONArray original,JSONObject value)throws Exception{if(value==null||!value.optBoolean("enabled"))return original;JSONArray result=new JSONArray();List<JSONObject> upstreams=new ArrayList<>();for(int i=0;i<original.length();i++){JSONObject raw=copy(original.getJSONObject(i));String tag=raw.getString("tag");raw.put("tag",tag+"-upstream");upstreams.add(raw);result.put(xray(value,tag,tag+"-upstream"));}for(JSONObject raw:upstreams)result.put(raw);return result;}
}
