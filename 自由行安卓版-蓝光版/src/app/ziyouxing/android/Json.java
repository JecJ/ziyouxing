package app.ziyouxing.blueglass;
import org.json.*;
public final class Json {
  public static JSONObject obj(Object... pairs) throws JSONException {JSONObject o=new JSONObject();for(int i=0;i<pairs.length;i+=2)o.put((String)pairs[i],pairs[i+1]);return o;}
  public static JSONArray arr(Object... values){JSONArray a=new JSONArray();for(Object v:values)a.put(v);return a;}
  public static JSONObject copy(JSONObject o)throws JSONException{return new JSONObject(o.toString());}
}
