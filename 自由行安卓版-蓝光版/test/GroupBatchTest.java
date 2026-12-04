package app.ziyouxing.blueglass;
import org.json.*;import static app.ziyouxing.blueglass.Json.*;
public class GroupBatchTest {
 public static void main(String[] args)throws Exception{
  JSONObject d=obj("selected","a","nodes",arr(obj("id","a","subscriptionId","s","lastDelay",38),obj("id","b"),obj("id","c")),"subscriptions",arr(obj("id","s","name","Airport")),"groups",arr(obj("id","target","name","Target")));
  String original=d.toString();try{Groups.moveMany(d,obj("ids",arr("a","missing"),"groupId","target"));throw new AssertionError("Missing node accepted");}catch(AssertionError e){throw e;}catch(Exception expected){}if(!d.toString().equals(original))throw new AssertionError("Partial mutation");
  try{Groups.moveMany(d,obj("ids",arr("a"),"groupId","missing"));throw new AssertionError("Missing group accepted");}catch(AssertionError e){throw e;}catch(Exception expected){}if(!d.toString().equals(original))throw new AssertionError("Partial mutation");
  if(Groups.moveMany(d,obj("ids",arr("a","b","a"),"groupId","target")).getInt("count")!=2)throw new AssertionError("Count");
  if(!d.getString("selected").equals("a")||!d.getJSONArray("nodes").getJSONObject(0).getString("subscriptionId").equals("s")||d.getJSONArray("nodes").getJSONObject(0).getInt("lastDelay")!=38)throw new AssertionError("Node metadata lost");
  if(d.getJSONArray("nodes").getJSONObject(2).has("groupId"))throw new AssertionError("Unselected node moved");
  String name="香港 · 家庭 & A",text="socks://dTpw@example.test:1080#"+java.net.URLEncoder.encode(name,"UTF-8").replace("+","%20");if(!Profiles.parse(text,"Other source").nodes.getJSONObject(0).getString("name").equals(name))throw new AssertionError("QR name lost");
  System.out.println("Atomic batch moves, metadata retention and QR original names passed");
 }
}
