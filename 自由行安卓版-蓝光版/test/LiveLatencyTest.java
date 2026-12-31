package app.ziyouxing.blueglass;

import org.json.JSONObject;
import static app.ziyouxing.blueglass.Json.*;

public final class LiveLatencyTest {
  private static void check(boolean ok){if(!ok)throw new AssertionError();}
  public static void main(String[] args)throws Exception{
    LiveLatency m=new LiveLatency();
    m.bind("a",20809);
    LiveLatency.Session old=m.current();
    check(m.accept(old,71,1000));
    check(m.append(new JSONObject(),1500).getLong("delay")==71);
    check(m.value(999)==0);
    check(m.value(121000)==0);
    check(m.accept(old,0,2000));
    check(m.append(new JSONObject(),2500).isNull("delay"));
    check(m.append(new JSONObject(),2500).getBoolean("delayFailed"));
    m.bind("b",20809);
    check(!m.accept(old,2196,3000));
    check(m.value(3000)==0);
    check(m.accept(m.current(),31,3000));
    m.reset();
    check(m.value(3000)==0);
    m.bind("a",20809);
    check(!m.accept(old,142,3500));
    JSONObject n=obj("id","a","preference","auto","lastDelay",91,"lastDelayAt",1300);
    JSONObject b=obj("id","b","bridgeNodeId","a","lastDelay",32);
    JSONObject data=obj("nodes",arr(n,b)),copy=new JSONObject(data.toString());
    n.put("name","new");
    check(LatencyHistory.sameRoute(copy,data,"b"));
    n.put("preference","xray");
    check(!LatencyHistory.sameRoute(copy,data,"b"));
    LatencyHistory.invalidate(data,"a");
    check(!n.has("lastDelay")&&!b.has("lastDelay"));
    System.out.println("Live delay lifecycle, expiry, stale callbacks and bridge invalidation passed");
  }
}
