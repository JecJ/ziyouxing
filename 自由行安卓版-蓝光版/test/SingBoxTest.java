package app.ziyouxing.blueglass;
import java.nio.file.*;
import java.util.*;
import org.json.*;
import static app.ziyouxing.blueglass.Json.*;

public class SingBoxTest {
  public static void main(String[] args)throws Exception{
    JSONObject legacy=obj("xray",obj("protocol","socks","settings",obj("servers",arr(
      obj("address","127.0.0.1","port",1080,"users",arr(obj("user","test","pass","demo")))))));
    String saved=legacy.toString();
    JSONObject migrated=Profiles.toXray(legacy).getJSONObject("settings");
    if(!saved.equals(legacy.toString())||migrated.has("servers")||!"test".equals(migrated.getString("user"))
        ||!"demo".equals(migrated.getString("pass"))||migrated.getInt("port")!=1080)throw new AssertionError("legacy migration");
    JSONObject n=obj("id","s","name","test","mihomo",obj("type","socks5","server","127.0.0.1","port",31468));
    if(!SingBox.candidates(n).equals(Arrays.asList("mihomo","xray","singbox")))throw new AssertionError();
    n.put("preference","singbox");
    if(!SingBox.candidates(n).equals(Collections.singletonList("singbox")))throw new AssertionError();
    JSONObject state=obj("selected","s","nodes",arr(n),"settings",obj("localPort",21000),
      "apps",arr(obj("uid",11010,"mode","proxy","nodeId","s")),
      "rules",arr(obj("domain","example.org","mode","reject")));
    Configuration.Built b=Configuration.build(state,true,new HashMap<>(),"secret");
    JSONObject probe=Configuration.build(state,false,new HashMap<>(),"secret").singbox;
    if(!probe.similar(b.singbox)||probe.getJSONArray("inbounds").getJSONObject(0).getInt("listen_port")==21000)throw new AssertionError();
    String rules=b.xray.getJSONObject("routing").toString();
    if(!rules.contains("example.org")||!rules.contains("11010"))throw new AssertionError();
    // A switch changes the default and exit route, preserving the pinned app and block rule.
    JSONObject next=copy(state);
    next.getJSONArray("nodes").put(copy(n).put("id","new").put("preference","xray"));
    next.put("selected","new");
    Configuration.Built switched=Configuration.build(next,true,new HashMap<>(),"new-secret");
    if(!"n-new".equals(switched.xray.getJSONArray("outbounds").getJSONObject(0).getString("tag"))
        ||!"singbox".equals(switched.engines.get("s"))||!"s".equals(state.getString("selected")))throw new AssertionError();
    JSONArray entries=switched.xray.getJSONObject("routing").getJSONArray("rules");
    boolean pinned=false,blocked=false,exit=false;
    for(int i=0;i<entries.length();i++){
      JSONObject rule=entries.getJSONObject(i);
      String tag=rule.optString("outboundTag");
      pinned|=rule.toString().contains("11010")&&tag.equals("n-s");
      blocked|=rule.toString().contains("example.org")&&tag.equals("block");
      exit|=rule.toString().contains("exit-info")&&tag.equals("n-new");
    }
    if(!pinned||!blocked||!exit)throw new AssertionError("Switch lost routing rules");
    Files.write(Paths.get(args[0],"sing-box.json"),b.singbox.toString().getBytes("UTF-8"));
    Files.write(Paths.get(args[0],"sing-xray.json"),b.xray.toString().getBytes("UTF-8"));
  }
}
