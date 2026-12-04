package app.ziyouxing.blueglass;
public final class DelaySampling {
 public interface Probe {long measure()throws Exception;}
 public static long bestOfTwo(Probe probe)throws Exception{long best=Long.MAX_VALUE;Exception last=null;for(int i=0;i<2;i++){try{long value=probe.measure();if(value>=0)best=Math.min(best,value);else last=new Exception("未返回有效延迟");}catch(InterruptedException e){throw e;}catch(Exception e){last=e;}if(i==0)Thread.sleep(100);}if(best==Long.MAX_VALUE)throw last!=null?last:new Exception("延迟测试失败");return best;}
}
