package app.ziyouxing.blueglass;
import org.json.*;import java.util.*;import static app.ziyouxing.blueglass.Json.*;
/** Explicit, read-only exports; never include app rules or other subscriptions. */
public final class GroupTransfer {
  public static JSONObject export(JSONObject d,JSONObject p)throws Exception{
    String group=p.getString("groupId");Groups.validate(d,group);
    if(p.optString("kind").equals("subscription")){
      if(!group.startsWith("sub:"))throw new Exception("此分组没有订阅链接");
      JSONArray subs=d.getJSONArray("subscriptions");for(int i=0;i<subs.length();i++){JSONObject s=subs.getJSONObject(i);if(group.equals("sub:"+s.getString("id")))return obj("name",s.getString("name"),"text",s.getString("url"));}
      throw new Exception("订阅不存在");
    }
    JSONArray ids=p.getJSONArray("ids");if(ids.length()==0||ids.length()>300)throw new Exception("请选择 1～300 个节点分批分享");
    Set<String> selected=new LinkedHashSet<>();for(int i=0;i<ids.length();i++)selected.add(ids.getString(i));
    List<String> texts=new ArrayList<>();JSONArray proxies=new JSONArray(),outbounds=new JSONArray();boolean links=true;JSONArray ns=d.getJSONArray("nodes");for(int i=0;i<ns.length();i++){JSONObject n=ns.getJSONObject(i);if(selected.contains(n.getString("id"))&&Groups.effective(n).equals(group)){String text=Profiles.share(n);texts.add(text);links=links&&text.matches("(?s)^[a-zA-Z0-9]+://.*");JSONObject config=copy(n.getJSONObject(n.has("mihomo")?"mihomo":"xray"));config.put(n.has("mihomo")?"name":"tag",n.getString("name"));if(n.has("mihomo"))proxies.put(config);else outbounds.put(config);selected.remove(n.getString("id"));}}
    if(!selected.isEmpty())throw new Exception("部分节点已移动或删除，请重新选择");
    JSONObject batch=new JSONObject();if(proxies.length()>0)batch.put("proxies",proxies);if(outbounds.length()>0)batch.put("outbounds",outbounds);
    return obj("name",texts.size()+" 个节点","text",links?String.join("\n",texts):batch.toString());
  }
  public static void delete(JSONObject d,String id,boolean withNodes)throws Exception{
    Groups.validate(d,id);if(id.isEmpty())throw new Exception("未分组不能删除");
    Set<String> removed=new HashSet<>();JSONArray ns=d.getJSONArray("nodes");
    if(withNodes)for(int i=0;i<ns.length();i++)if(Groups.effective(ns.getJSONObject(i)).equals(id))removed.add(ns.getJSONObject(i).getString("id"));
    NodeBridge.checkReferences(ns,removed);
    JSONArray apps=d.getJSONArray("apps");for(int i=0;i<apps.length();i++)if(removed.contains(apps.getJSONObject(i).optString("nodeId")))throw new Exception("请先解除应用对这些节点的指定");
    if(id.startsWith("sub:")){
      String subId=id.substring(4);JSONArray keep=new JSONArray(),subs=d.getJSONArray("subscriptions");for(int i=0;i<subs.length();i++)if(!subs.getJSONObject(i).getString("id").equals(subId))keep.put(subs.get(i));d.put("subscriptions",keep);
      for(int i=0;i<ns.length();i++){JSONObject n=ns.getJSONObject(i);if(n.optString("subscriptionId").equals(subId))n.remove("subscriptionId");if(n.optString("groupId").equals(id))n.remove("groupId");}
    }else Groups.delete(d,id);
    JSONArray keep=new JSONArray();for(int i=0;i<ns.length();i++)if(!removed.contains(ns.getJSONObject(i).getString("id")))keep.put(ns.get(i));d.put("nodes",keep);
    if(removed.contains(d.optString("selected")))d.put("selected",keep.length()>0?keep.getJSONObject(0).getString("id"):"");
    JSONArray expanded=d.optJSONArray("expandedGroups"),kept=new JSONArray();if(expanded!=null){for(int i=0;i<expanded.length();i++)if(!expanded.getString(i).equals(id))kept.put(expanded.getString(i));d.put("expandedGroups",kept);}
  }
}
