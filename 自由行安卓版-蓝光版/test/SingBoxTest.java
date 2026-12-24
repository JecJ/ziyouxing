package app.ziyouxing.blueglass;
import java.nio.file.*;
import java.util.*;
import org.json.*;
import static app.ziyouxing.blueglass.Json.*;

public class SingBoxTest {
  public static void main(String[] args)throws Exception{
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
    Files.write(Paths.get(args[0],"sing-box.json"),b.singbox.toString().getBytes("UTF-8"));
    Files.write(Paths.get(args[0],"sing-xray.json"),b.xray.toString().getBytes("UTF-8"));
  }
}
