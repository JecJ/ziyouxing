package app.ziyouxing.blueglass;
import org.json.*;import static app.ziyouxing.blueglass.Json.*;
public final class GroupNameTest {
  static void check(boolean ok,String text){if(!ok)throw new AssertionError(text);System.out.println("PASS "+text);}
  public static void main(String[] args)throws Exception{
    JSONObject d=obj("nodes",arr(obj("id","n","subscriptionId","s")),"subscriptions",arr(obj("id","s","name","机场")));
    check(Groups.list(d).getJSONObject(1).getInt("count")==1,"legacy subscription auto grouping");
    Groups.save(d,obj("name","自建"));String id=d.getJSONArray("groups").getJSONObject(0).getString("id");d.getJSONArray("nodes").getJSONObject(0).put("groupId",id);Groups.expansion(d,arr(id));Groups.delete(d,id);check(d.getJSONArray("nodes").length()==1&&Groups.effective(d.getJSONArray("nodes").getJSONObject(0)).equals("sub:s"),"group deletion preserves nodes and restores subscription group");
    String title="base64:"+java.util.Base64.getEncoder().encodeToString("自动机场".getBytes("UTF-8"));check(SubscriptionName.from(title,null,"https://example.test/a")[0].equals("自动机场"),"airport title recognition");
    check(SubscriptionName.from(null,"attachment; filename*=UTF-8''%E6%9C%BA%E5%9C%BA.yaml","https://example.test/a")[0].equals("机场"),"UTF8 filename recognition");
    check(SubscriptionName.from(null,null,"https://example.test/token?secret=x")[0].equals("example.test"),"safe fallback excludes subscription tokens");
    String original="vless://11111111-1111-4111-8111-111111111111@example.com:443?security=tls#Share";JSONObject node=Profiles.parse(original,"test").nodes.getJSONObject(0);check(Profiles.share(node).equals(original),"share preserves imported node link");node.remove("shareUri");check(Profiles.parse(Profiles.share(node),"roundtrip").nodes.length()==1,"legacy node exports reusable link");
    node.getJSONObject("mihomo").put("alpn",arr("h2"));String shared=Profiles.share(node);check(new JSONObject(shared).getJSONArray("proxies").length()==1&&Profiles.parse(shared,"roundtrip").nodes.getJSONObject(0).getJSONObject("mihomo").has("alpn"),"complex share preserves fields and only includes current node");
  }
}
