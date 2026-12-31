package app.ziyouxing.blueglass;
import android.content.Context;import org.json.*;import java.io.*;import java.net.*;import java.nio.charset.StandardCharsets;import java.util.concurrent.TimeUnit;import libv2ray.*;import static app.ziyouxing.blueglass.Json.*;
public final class NodeTester {
 private static int port()throws Exception{try(ServerSocket s=new ServerSocket(0,1,InetAddress.getByName("127.0.0.1"))){return s.getLocalPort();}}
 public static JSONObject run(Context context,JSONObject state,String id,String kind)throws Exception{
  JSONObject node=NodeBridge.find(state.getJSONArray("nodes"),id),landing=null;
  if(!node.optString("bridgeNodeId").isEmpty()){NodeBridge.validate(state.getJSONArray("nodes"),id,node.getString("bridgeNodeId"));JSONObject p=node.getJSONObject("mihomo");landing=obj("enabled",true,"type",p.getString("type"),"server",p.getString("server"),"port",p.getInt("port"),"username",p.optString("username"),"password",p.optString("password"));node=NodeBridge.find(state.getJSONArray("nodes"),node.getString("bridgeNodeId"));}
  Exception failure=new Exception("没有兼容内核");
  for(String choice:SingBox.candidates(node)){
    JSONObject attempt=copy(node);attempt.put("preference",choice);
    try{return runOnce(context,attempt,kind,landing);}
    catch(Exception e){if(!kind.equals("delay")||e instanceof InterruptedException||Thread.currentThread().isInterrupted())throw e;failure=e;}
  }
  throw failure;
 }
 private static final String[] TARGETS={"https://www.google.com/generate_204","https://www.gstatic.com/generate_204","https://cp.cloudflare.com/generate_204"};
 static JSONObject measureRequests(int port,String engine)throws Exception{
  return measureRequests(port,engine,null);
 }
 static JSONObject measureRequests(int port,String engine,LiveLatency.Session session)throws Exception{
  for(String url:TARGETS){try{long delay=DelaySampling.bestOfTwo(()->{
    if(session!=null&&TunnelService.latency.current()!=session)throw new InterruptedException("节点已切换");
    return RealDelayHttp.measure(port,url);
  });return obj("delay",delay,"target",new URL(url).getHost(),"engine",engine,"method","real-http-get","samples",2);}catch(InterruptedException e){throw e;}catch(Exception ignored){}}
  throw new Exception("真连接延迟测试失败：测试地址均未响应，节点可能仍可访问其他网站");
 }
 private static JSONObject runOnce(Context context,JSONObject node,String kind,JSONObject landing)throws Exception{
  if(!kind.equals("delay")&&!kind.equals("speed"))throw new Exception("测试类型无效");int port=port(),apiPort=port();String token=java.util.UUID.randomUUID().toString();Process process=null,sbProcess=null;CoreController core=null;File dir=new File(context.getCacheDir(),"node-test-"+java.util.UUID.randomUUID());dir.mkdirs();
  try{String engine=node.getString("preference");boolean mihomo=engine.equals("mihomo");
   if(mihomo){JSONObject proxy=copy(node.getJSONObject("mihomo"));proxy.put("name","TEST");JSONArray testProxies=arr(proxy);if(landing!=null&&landing.optBoolean("enabled")){proxy.put("name","TEST-upstream");testProxies.put(LandingProxy.mihomo(landing,"TEST","TEST-upstream"));}JSONObject config=obj("external-controller","127.0.0.1:"+apiPort,"secret",token,"mixed-port",port,"allow-lan",false,"bind-address","127.0.0.1","mode","rule","log-level","silent","proxies",testProxies,"rules",arr("MATCH,TEST"));File file=new File(dir,"config.json");try(FileOutputStream out=new FileOutputStream(file)){out.write(config.toString().getBytes(StandardCharsets.UTF_8));}process=new ProcessBuilder(context.getApplicationInfo().nativeLibraryDir+"/libmihomo.so","-d",dir.getAbsolutePath(),"-f",file.getAbsolutePath()).redirectErrorStream(true).start();final Process proc=process;Thread drain=new Thread(()->{try(InputStream in=proc.getInputStream()){byte[] b=new byte[4096];while(in.read(b)!=-1){}}catch(Exception ignored){}});drain.setDaemon(true);drain.start();
   }else{go.Seq.setContext(context.getApplicationContext());JSONObject outbound;
    if(engine.equals("singbox")){
      int local=port();while(local==port)local=port();
      JSONObject sb=SingBox.empty();
      outbound=SingBox.attach(sb,node,"TEST",local,java.util.UUID.randomUUID().toString());
      sbProcess=SingBoxProcess.start(context,dir,sb);
    }else outbound=Profiles.toXray(node);
    outbound.put("tag","TEST");JSONObject config=obj("log",obj("loglevel","none"),"inbounds",arr(obj("listen","127.0.0.1","port",port,"protocol","socks","settings",obj("auth","noauth","udp",false))),"outbounds",LandingProxy.wrapXray(arr(outbound),landing));core=Libv2ray.newCoreController(new CoreCallbackHandler(){public long startup(){return 0;}public long shutdown(){return 0;}public long onEmitStatus(long code,String message){return 0;}});core.startLoop(config.toString(),0);}
   boolean ready=false;for(int i=0;i<50;i++){if(process!=null&&!process.isAlive())throw new Exception("测试内核启动失败");try(Socket s=new Socket()){s.connect(new InetSocketAddress("127.0.0.1",port),100);ready=true;break;}catch(IOException ignored){}Thread.sleep(100);}if(!ready)throw new Exception("测试内核启动超时");
   if(kind.equals("delay"))return measureRequests(port,engine);
   String url=kind.equals("delay")?"https://www.gstatic.com/generate_204":"https://speed.cloudflare.com/__down?bytes=10000000";HttpURLConnection connection=(HttpURLConnection)new URL(url).openConnection(new Proxy(Proxy.Type.SOCKS,new InetSocketAddress("127.0.0.1",port)));connection.setConnectTimeout(10000);connection.setReadTimeout(7000);connection.setInstanceFollowRedirects(false);connection.setRequestProperty("Accept-Encoding","identity");connection.setRequestProperty("Cache-Control","no-cache");long start=System.nanoTime();try{int code=connection.getResponseCode();if(code<200||code>=300)throw new Exception("测试服务响应 "+code);if(kind.equals("delay"))return obj("delay",(System.nanoTime()-start)/1000000,"engine",engine);long bytes=0,transfer=System.nanoTime();try(InputStream in=connection.getInputStream()){byte[] buf=new byte[32768];while(bytes<10000000&&(System.nanoTime()-transfer)<6000000000L){int count=in.read(buf);if(count<0)break;bytes+=count;}}if(bytes==0)throw new Exception("测速未收到数据");return obj("speed",Math.round(bytes/Math.max(.05,(System.nanoTime()-transfer)/1e9)),"bytes",bytes,"engine",engine);}finally{connection.disconnect();}
  }finally{SingBoxProcess.stop(sbProcess);if(core!=null)try{core.stopLoop();}catch(Exception ignored){}if(process!=null){process.destroy();if(!process.waitFor(2,TimeUnit.SECONDS))process.destroyForcibly();}File[] files=dir.listFiles();if(files!=null)for(File f:files)f.delete();dir.delete();}
 }
}
