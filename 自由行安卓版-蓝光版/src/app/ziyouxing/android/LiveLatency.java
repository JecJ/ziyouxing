package app.ziyouxing.blueglass;

import org.json.JSONObject;
import org.json.JSONException;

// The local exit-info SOCKS listener is pinned to the selected outbound,
// including in direct mode. Never publish a result from a previous listener.
final class LiveLatency {
  static final class Session {
    final String id;
    final int port;
    final long generation;
    private Session(String id,int port,long generation){
      this.id=id;this.port=port;this.generation=generation;
    }
  }
  private Session session=new Session("",0,0);
  private long delay,at;
  private boolean failed;
  private static final long MAX_AGE=120_000;

  synchronized void bind(String id,int port){
    session=new Session(id,port,session.generation+1);
    delay=at=0;
    failed=false;
  }
  synchronized void reset(){bind("",0);}
  synchronized Session current(){return session;}

  synchronized boolean accept(Session owner,long value,long now){
    if(owner!=session||owner.port<=0)return false;
    failed=value<=0;
    delay=failed?0:value;
    at=now;
    return true;
  }
  synchronized long value(long now){
    return now>=at&&now-at<MAX_AGE?delay:0;
  }
  synchronized JSONObject append(JSONObject status,long now)throws JSONException{
    long ms=value(now);
    return status.put("delaySession",session.generation).put("delayNodeId",session.id)
      .put("delay",ms>0?ms:JSONObject.NULL).put("delayAt",at)
      .put("delayFailed",failed&&now>=at&&now-at<MAX_AGE);
  }
}
