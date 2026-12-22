package app.ziyouxing.blueglass;
import org.json.*;
import java.nio.file.*;
import java.util.*;
import static app.ziyouxing.blueglass.Json.*;
public final class ProfileConfigTest {
  static int checks=0;
  static void check(boolean value,String label){if(!value)throw new AssertionError(label);checks++;System.out.println("PASS "+label);}
  public static void main(String[]args)throws Exception{
    String link="vless://11111111-1111-4111-8111-111111111111@192.0.2.1:443?security=reality&sni=example.com&pbk=abcdefghijklmnopqrstuvwxyz0123456789ABCDEFG&sid=abcd&flow=xtls-rprx-vision#Example";
    Profiles.Result r=Profiles.parse(link,"test");JSONObject m=r.nodes.getJSONObject(0);check(m.getJSONObject("mihomo").getString("flow").equals("xtls-rprx-vision"),"REALITY Vision link parsing");
    JSONObject converted=Profiles.toXray(m);check(converted.getJSONObject("streamSettings").getJSONObject("realitySettings").getString("serverName").equals("example.com"),"Xray security fields preserved");
    JSONObject x=copy(m);x.put("id","xray-test");x.put("preference","xray");
    String base=Base64.getEncoder().encodeToString((link+"\ntrojan://secret@example.net:443#Trojan").getBytes("UTF-8"));check(Profiles.parse(base,"test").nodes.length()==2,"Base64 subscription");
    JSONObject yaml=Profiles.parse("external-controller: 0.0.0.0:9999\nproxies:\n  - name: S\n    type: socks5\n    server: 192.0.2.2\n    port: 1080\n    dialer-proxy: bad", "test").nodes.getJSONObject(0);check(!yaml.getJSONObject("mihomo").has("dialer-proxy"),"Untrusted provider references removed");
    boolean rejected=false;try{Profiles.parse("proxies: []","test");}catch(Exception e){rejected=true;}check(rejected,"Empty configurations rejected");
    JSONObject xp=Profiles.parse(link.replace("security=reality","type=xhttp&path=%2Ftest&security=reality"),"test").nodes.getJSONObject(0);check(xp.has("xray")&&xp.getJSONObject("xray").getJSONObject("streamSettings").getJSONObject("xhttpSettings").getString("path").equals("/test"),"XHTTP selects native Xray");
    JSONObject app=obj("id","test.app","package","test.app","uid",10123,"name","Example","mode","smart","nodeId",x.getString("id"));
    JSONObject state=obj("nodes",arr(m,x),"selected",m.getString("id"),"apps",arr(app),"rules",arr(obj("domain","example.org","mode","proxy")),"settings",obj("mode","smart"));
    state.getJSONArray("rules").put(obj("domain","ads.example.org","mode","reject")).put(obj("domain","ok.ads.example.org","mode","direct"));
    Configuration.Built config=Configuration.build(state,true,new HashMap<>());
    check(config.engines.get(m.getString("id")).equals("mihomo")&&config.engines.get("xray-test").equals("xray"),"Both engines present in one configuration");
    check(config.mihomo.getJSONArray("listeners").getJSONObject(0).getString("listen").equals("127.0.0.1"),"Mihomo bridges restricted to loopback");
    JSONArray rules=config.xray.getJSONObject("routing").getJSONArray("rules");int appIndex=-1,defaultIndex=-1;for(int i=0;i<rules.length();i++){JSONObject rule=rules.getJSONObject(i);if(rule.has("process")&&appIndex<0)appIndex=i;if(rule.has("domain")&&rule.getJSONArray("domain").toString().equals("[\"geosite:cn\"]")&&!rule.has("process"))defaultIndex=i;}
    check(appIndex>=3,"website rules precede UID routing");
    String[] domains={"ok.ads.example.org","ads.example.org","example.org"};
    String[] routes={"direct","block","n-"+state.getString("selected")};
    for(int i=0;i<3;i++){
      JSONObject site=rules.getJSONObject(appIndex-3+i);
      check(site.getJSONArray("domain").getString(0).equals("domain:"+domains[i])&&site.getString("outboundTag").equals(routes[i]),"specific website rule "+i);
    }
    check(appIndex>=0&&appIndex<defaultIndex,"UID application rules precede default split");
    check(config.xray.getJSONArray("inbounds").getJSONObject(0).getString("protocol").equals("tun"),"Native VPN TUN inbound configured");
    Configuration.Built measurement=Configuration.build(state,false,new HashMap<>());check(measurement.xray.getJSONArray("inbounds").length()==0&&measurement.xray.getJSONObject("routing").getJSONArray("rules").length()==0,"Connectivity measurement isolated from VPN routing");
    Path out=Paths.get(args[0]);Files.createDirectories(out);Files.writeString(out.resolve("xray.json"),config.xray.toString(2));Files.writeString(out.resolve("mihomo.json"),config.mihomo.toString(2));System.out.println(checks+" checks passed");
  }
}
