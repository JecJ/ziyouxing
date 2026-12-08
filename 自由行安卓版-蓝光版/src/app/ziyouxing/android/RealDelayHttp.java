package app.ziyouxing.blueglass;
import java.io.InputStream;
import java.net.*;
public final class RealDelayHttp {
 public static long measure(int port,String url)throws Exception{
  if(Thread.currentThread().isInterrupted())throw new InterruptedException();
  HttpURLConnection c=(HttpURLConnection)new URL(url).openConnection(new Proxy(Proxy.Type.SOCKS,new InetSocketAddress("127.0.0.1",port)));
  c.setConnectTimeout(6000);c.setReadTimeout(6000);c.setInstanceFollowRedirects(false);c.setUseCaches(false);c.setRequestMethod("GET");c.setRequestProperty("Accept-Encoding","identity");c.setRequestProperty("Cache-Control","no-cache");
  boolean consumed=false;long start=System.nanoTime();
  try{
   int code=c.getResponseCode();if(code<200||code>=300)throw new Exception("测试服务响应 "+code);
   try(InputStream in=c.getInputStream()){byte[] bytes=new byte[4096];int total=0;for(int n;(n=in.read(bytes))!=-1;){total+=n;if(total>65536)throw new Exception("延迟测试响应过大");}}
   consumed=true;return Math.max(1,(System.nanoTime()-start)/1000000);
  }finally{
   // Fully consumed responses return to the pool. disconnect() here closes the
   // reusable socket and adds another proxy/TLS handshake to the second sample.
   if(!consumed)c.disconnect();
  }
 }
}
