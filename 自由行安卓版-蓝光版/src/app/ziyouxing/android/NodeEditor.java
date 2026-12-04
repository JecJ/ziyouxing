package app.ziyouxing.blueglass;
import org.json.*;import static app.ziyouxing.blueglass.Json.*;
public final class NodeEditor {
 public static JSONObject details(JSONObject n)throws Exception{return obj("text",(n.has("mihomo")?obj("proxies",arr(n.getJSONObject("mihomo"))):obj("outbounds",arr(n.getJSONObject("xray")))).toString(2));}
 public static JSONObject edit(JSONObject n,JSONObject p)throws Exception{String name=p.optString("name").trim();if(name.isEmpty()||name.length()>100||name.contains("\n")||name.contains("\r"))throw new Exception("请输入 1～100 字的节点名称");Profiles.Result parsed=Profiles.parse(p.optString("text"),n.optString("source"));if(parsed.nodes.length()!=1)throw new Exception("编辑时只能保存一个节点");JSONObject next=parsed.nodes.getJSONObject(0);next.put("id",n.getString("id"));next.put("name",name);next.put("source",n.optString("source"));String pref=n.optString("preference","auto");if(pref.equals("mihomo")&&!next.has("mihomo")||pref.equals("xray")&&!Profiles.canXray(next))pref="auto";next.put("preference",pref);for(String k:new String[]{"groupId","subscriptionId","bridgeNodeId"})if(n.has(k))next.put(k,n.get(k));return next;}
}
