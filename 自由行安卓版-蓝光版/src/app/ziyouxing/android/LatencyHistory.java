package app.ziyouxing.blueglass;
import org.json.*;
public final class LatencyHistory {
 private static JSONObject lookup(JSONObject data,String id)throws Exception{
   JSONArray nodes=data.getJSONArray("nodes");
   for(int i=0;i<nodes.length();i++)if(id.equals(nodes.getJSONObject(i).optString("id")))return nodes.getJSONObject(i);
   return null;
 }
 static boolean sameRoute(JSONObject snapshot,JSONObject current,String id)throws Exception{
   JSONObject a=lookup(snapshot,id),b=lookup(current,id);
   if(!sameConfig(a,b))return false;
   String upstream=a.optString("bridgeNodeId");
   return upstream.isEmpty()||sameConfig(lookup(snapshot,upstream),lookup(current,upstream));
 }
 private static boolean sameConfig(JSONObject a,JSONObject b){
   if(a==null||b==null)return false;
   for(String key:new String[]{"bridgeNodeId","preference","mihomo","xray","singbox"})
     if(!a.optString(key).equals(b.optString(key)))return false;
   return true;
 }
 static void invalidate(JSONObject data,String id)throws Exception{
   JSONArray nodes=data.getJSONArray("nodes");
   for(int i=0;i<nodes.length();i++){
     JSONObject node=nodes.getJSONObject(i);
     if(id.equals(node.getString("id"))||id.equals(node.optString("bridgeNodeId"))){
       node.remove("lastDelay");node.remove("lastDelayAt");node.remove("lastDelayError");
     }
   }
 }
 public static boolean record(JSONObject data,String id,JSONObject result,String error)throws Exception{JSONArray nodes=data.getJSONArray("nodes");for(int i=0;i<nodes.length();i++){JSONObject n=nodes.getJSONObject(i);if(!n.getString("id").equals(id))continue;n.put("lastDelayAt",System.currentTimeMillis());if(error!=null){n.put("lastDelayError",error);n.remove("lastDelay");}else{long delay=result.optLong("delay",-1);if(delay<0)throw new Exception("无有效延迟结果");n.put("lastDelay",delay);n.remove("lastDelayError");}return true;}return false;}
}
