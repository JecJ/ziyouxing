package app.ziyouxing.blueglass;
import org.json.*;
public final class LatencyHistory {
 public static boolean record(JSONObject data,String id,JSONObject result,String error)throws Exception{JSONArray nodes=data.getJSONArray("nodes");for(int i=0;i<nodes.length();i++){JSONObject n=nodes.getJSONObject(i);if(!n.getString("id").equals(id))continue;n.put("lastDelayAt",System.currentTimeMillis());if(error!=null){n.put("lastDelayError",error);n.remove("lastDelay");}else{long delay=result.optLong("delay",-1);if(delay<0)throw new Exception("无有效延迟结果");n.put("lastDelay",delay);n.remove("lastDelayError");}return true;}return false;}
}
