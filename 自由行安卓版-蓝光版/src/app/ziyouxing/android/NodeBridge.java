package app.ziyouxing.blueglass;
import org.json.*;import java.util.*;
public final class NodeBridge {
 public static boolean bridgeable(JSONObject node){JSONObject p=node.optJSONObject("mihomo");return p!=null&&Arrays.asList("socks5","http").contains(p.optString("type"));}
 public static JSONObject find(JSONArray nodes,String id)throws Exception{for(int i=0;i<nodes.length();i++)if(nodes.getJSONObject(i).getString("id").equals(id))return nodes.getJSONObject(i);throw new Exception("中转节点不存在");}
 public static void validate(JSONArray nodes,String id,String target)throws Exception{JSONObject node=find(nodes,id);if(target.isEmpty())return;if(!bridgeable(node))throw new Exception("只有 SOCKS5／HTTP 出口节点可以设置桥接");JSONObject upstream=find(nodes,target);if(id.equals(target))throw new Exception("不能桥接到节点自身");if(!upstream.optString("bridgeNodeId").isEmpty())throw new Exception("不支持循环或多层桥接，请选择未桥接的中转节点");for(int i=0;i<nodes.length();i++)if(nodes.getJSONObject(i).optString("bridgeNodeId").equals(id))throw new Exception("该节点已被用作中转，不能再设置桥接");}
 public static void checkReferences(JSONArray nodes,Set<String> removed)throws Exception{for(int i=0;i<nodes.length();i++){JSONObject node=nodes.getJSONObject(i);if(!removed.contains(node.getString("id"))&&removed.contains(node.optString("bridgeNodeId")))throw new Exception("节点正在被用作中转，请先取消或修改桥接");}}
 public static JSONObject transport(JSONObject state)throws Exception{JSONObject node=find(state.getJSONArray("nodes"),state.getString("selected"));return node.optString("bridgeNodeId").isEmpty()?node:find(state.getJSONArray("nodes"),node.getString("bridgeNodeId"));}
 public static Set<String> chainedExitTags(JSONArray nodes)throws Exception{Set<String> tags=new HashSet<>();for(int i=0;i<nodes.length();i++){JSONObject n=nodes.getJSONObject(i);if(!n.optString("bridgeNodeId").isEmpty())tags.add("n-"+n.getString("id"));}return tags;}
}
