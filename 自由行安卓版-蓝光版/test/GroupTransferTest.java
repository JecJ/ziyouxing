package app.ziyouxing.blueglass;
import org.json.*;import static app.ziyouxing.blueglass.Json.*;
public class GroupTransferTest {
 static void check(boolean b,String m){if(!b)throw new AssertionError(m);System.out.println("PASS "+m);}
 static JSONObject fixture()throws Exception{
  JSONObject a=Profiles.parse("hysteria2://password@example.com:443#HY2","test").nodes.getJSONObject(0);a.put("id","a").put("subscriptionId","s");
  JSONObject b=Profiles.parse("{\"outbounds\":[{\"protocol\":\"vless\",\"tag\":\"XHTTP\",\"settings\":{\"vnext\":[{\"address\":\"example.com\",\"port\":443,\"users\":[{\"id\":\"11111111-1111-4111-8111-111111111111\",\"encryption\":\"none\"}]}]},\"streamSettings\":{\"network\":\"xhttp\"}}]}","test").nodes.getJSONObject(0);b.put("id","b").put("subscriptionId","s");
  return obj("nodes",arr(a,b),"subscriptions",arr(obj("id","s","name","Airport","url","https://example.test/private-token")),"groups",arr(obj("id","g","name","custom")),"apps",new JSONArray(),"selected","a","expandedGroups",arr("sub:s","g"));
 }
 public static void main(String[] args)throws Exception{
  JSONObject d=fixture();String before=d.toString();JSONObject p=obj("groupId","sub:s","kind","subscription");check(GroupTransfer.export(d,p).getString("text").equals("https://example.test/private-token"),"explicit subscription URL export");
  p=obj("groupId","sub:s","kind","nodes","ids",arr("a","b"));String text=GroupTransfer.export(d,p).getString("text");Profiles.Result parsed=Profiles.parse(text,"transfer");check(parsed.nodes.length()==2,"mixed Mihomo/Xray batch imports without losing nodes");check(text.contains("xhttp")&&text.contains("password"),"complex protocol fields preserved");check(d.toString().equals(before),"export does not mutate data");
  boolean rejected=false;try{GroupTransfer.export(d,obj("groupId","g","kind","nodes","ids",arr("a")));}catch(Exception e){rejected=true;}check(rejected,"reject node from another group");
  GroupTransfer.delete(d,"sub:s",false);check(d.getJSONArray("subscriptions").length()==0&&d.getJSONArray("nodes").length()==2&&Groups.effective(d.getJSONArray("nodes").getJSONObject(0)).equals(""),"delete subscription group preserves detached nodes");check(d.getString("selected").equals("a"),"keep current selected node");
  d=fixture();d.getJSONArray("nodes").getJSONObject(1).put("groupId","g");GroupTransfer.delete(d,"sub:s",true);check(d.getJSONArray("nodes").length()==1&&d.getString("selected").equals("b")&&Groups.effective(d.getJSONArray("nodes").getJSONObject(0)).equals("g"),"delete group nodes but preserve nodes moved to other groups");
  d=fixture();d.getJSONArray("apps").put(obj("nodeId","a"));before=d.toString();rejected=false;try{GroupTransfer.delete(d,"sub:s",true);}catch(Exception e){rejected=true;}check(rejected&&d.toString().equals(before),"app reference blocks deletion atomically");
  d=fixture();d.getJSONArray("nodes").getJSONObject(0).put("groupId","g");GroupTransfer.delete(d,"g",true);check(d.getJSONArray("nodes").length()==1&&d.getJSONArray("groups").length()==0,"delete custom group with nodes");
 }
}
