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
  JSONObject order=obj("selected","b","groups",arr(obj("id","x","name","X")),"subscriptions",arr(obj("id","s","name","S")),"nodes",arr(obj("id","a","subscriptionId","s"),obj("id","x","groupId","x"),obj("id","b","subscriptionId","s","lastDelay",38),obj("id","c","subscriptionId","s"),obj("id","d","subscriptionId","s")));
  for(String direction:new String[]{"top","bottom","up","down"}){Groups.reorder(order,obj("id","b","direction",direction));if(!order.getJSONArray("nodes").getJSONObject(1).optString("id").equals("x"))throw new AssertionError("Other group moved");}
  if(!order.getJSONArray("nodes").getJSONObject(4).optString("id").equals("b")||!order.getString("selected").equals("b")||order.getJSONArray("nodes").getJSONObject(4).getInt("lastDelay")!=38)throw new AssertionError("Order or metadata");
  if(Groups.reorder(order,obj("id","b","direction","bottom")).getBoolean("moved"))throw new AssertionError("Boundary");
  JSONArray refreshed=Groups.preserveOrder(order.getJSONArray("nodes"),arr(obj("id","b"),obj("id","new"),obj("id","a"),obj("id","d")));if(!refreshed.getJSONObject(0).getString("id").equals("a")||!refreshed.getJSONObject(2).getString("id").equals("b")||!refreshed.getJSONObject(3).getString("id").equals("new"))throw new AssertionError("Refresh order lost");
  Groups.reorder(order,obj("id","b","targetId","a","placement","before"));if(!order.getJSONArray("nodes").getJSONObject(0).getString("id").equals("b"))throw new AssertionError("Drag before");
  Groups.reorder(order,obj("id","b","targetId","d","placement","after"));if(!order.getJSONArray("nodes").getJSONObject(4).getString("id").equals("b"))throw new AssertionError("Drag after");
  String unchanged=order.toString();try{Groups.reorder(order,obj("id","b","targetId","x","placement","after"));throw new AssertionError("Cross-group drag accepted");}catch(AssertionError e){throw e;}catch(Exception expected){}if(!order.toString().equals(unchanged))throw new AssertionError("Invalid drag changed data");
  String nodesBefore=order.getJSONArray("nodes").toString();order.put("expandedGroups",arr("sub:s"));
  Groups.reorderGroup(order,obj("id","sub:s","targetId","x","placement","before"));
  JSONObject loaded=new JSONObject(order.toString());if(!Groups.list(loaded).getJSONObject(1).getString("id").equals("sub:s"))throw new AssertionError("Group order reload");
  Groups.reorderGroup(order,obj("id","","targetId","x","placement","after"));if(!Groups.list(order).getJSONObject(2).getString("id").equals(""))throw new AssertionError("Default group drag");
  if(!order.getJSONArray("nodes").toString().equals(nodesBefore)||!order.getString("selected").equals("b")||!order.getJSONArray("expandedGroups").getString(0).equals("sub:s"))throw new AssertionError("Group drag changed node/expansion state");
  String groupBefore=order.toString();try{Groups.reorderGroup(order,obj("id","x","targetId","missing","placement","before"));throw new AssertionError("Missing group accepted");}catch(AssertionError e){throw e;}catch(Exception expected){}if(!order.toString().equals(groupBefore))throw new AssertionError("Invalid group drop mutated state");
  Groups.save(order,obj("name","New"));if(!Groups.list(order).getJSONObject(3).getString("name").equals("New"))throw new AssertionError("New group should append");
  System.out.println("Group drag, reload, new groups and node/expansion preservation passed");
  System.out.println("Four-way node order, boundaries, unrelated group slots and subscription refresh order passed");
  System.out.println("Atomic batch moves, metadata retention and QR original names passed");
 }
}
