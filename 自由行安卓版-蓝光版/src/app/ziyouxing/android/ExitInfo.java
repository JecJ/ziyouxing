package app.ziyouxing.blueglass;
import org.json.*;import java.net.*;import java.io.*;import static app.ziyouxing.blueglass.Json.*;
public final class ExitInfo {
 public static JSONObject parse(JSONObject data)throws Exception{String ip=data.optString("ip"),code=data.optString("country_code");if(!data.optBoolean("success")||!ip.matches("[0-9a-fA-F:.]+")||(!ip.contains(":")&&!ip.matches("[0-9]+\\.[0-9]+\\.[0-9]+\\.[0-9]+"))||!code.matches("[A-Z]{2}"))throw new Exception("出口信息无效");InetAddress.getByName(ip);return obj("ip",ip,"countryCode",code,"country",data.optString("country",code));}
 public static JSONObject lookup(int port)throws Exception{
  HttpURLConnection c=(HttpURLConnection)new URL("https://ipwho.is/?fields=success,ip,country,country_code").openConnection(new Proxy(Proxy.Type.SOCKS,new InetSocketAddress("127.0.0.1",port)));c.setConnectTimeout(5000);c.setReadTimeout(5000);c.setInstanceFollowRedirects(false);c.setRequestProperty("Accept","application/json");c.setRequestProperty("Accept-Encoding","identity");
  try{if(c.getResponseCode()!=200)throw new Exception("出口查询暂不可用");ByteArrayOutputStream out=new ByteArrayOutputStream();try(InputStream in=c.getInputStream()){byte[] bytes=new byte[2048];for(int n;(n=in.read(bytes))!=-1;){if(out.size()+n>65536)throw new Exception("出口响应过大");out.write(bytes,0,n);}}return parse(new JSONObject(out.toString("UTF-8")));}finally{c.disconnect();}
 }
}
