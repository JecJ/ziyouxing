package app.ziyouxing.blueglass;
import android.app.*;
import android.content.*;
import android.net.*;
import android.os.*;
import android.system.OsConstants;
import org.json.*;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.*;
import java.lang.Process;
import libv2ray.*;
import static app.ziyouxing.blueglass.Json.*;

public final class TunnelService extends VpnService {
  public static final String SWITCH="app.ziyouxing.SWITCH",START="app.ziyouxing.START",STOP="app.ziyouxing.STOP",RESTART="app.ziyouxing.RESTART",CHANGED="app.ziyouxing.CHANGED";
  private static volatile String phase="stopped",engine="",error="";
  private static volatile JSONObject exitInfo;private volatile long exitGeneration=0;private final ExecutorService exitWorker=Executors.newSingleThreadExecutor();
  static final LiveLatency latency=new LiveLatency();
  private static volatile long up=0,down=0,upload=0,download=0;
  private static final ArrayDeque<String> logs=new ArrayDeque<>();
  private final ScheduledExecutorService worker=Executors.newSingleThreadScheduledExecutor();
  private CoreController core;private Process mihomo,singbox;private ParcelFileDescriptor tun;
  private volatile boolean desired=false;private JSONObject live;private Configuration.Built built;private Map<String,String> overrides=new HashMap<>();private int healthTick=0,failures=0;private long lastRecovery=-60000L;
  public static synchronized JSONObject status()throws JSONException{return latency.append(obj("exitInfo",exitInfo==null?JSONObject.NULL:exitInfo,"status",phase,"engine",engine,"error",error,"up",up,"down",down,"upload",upload,"download",download,"logs",new JSONArray(logs)),System.currentTimeMillis());}
  private void update(String message){synchronized(TunnelService.class){if(message!=null&&!message.isEmpty()){logs.addLast(message);while(logs.size()>30)logs.removeFirst();}}sendBroadcast(new Intent(CHANGED).setPackage(getPackageName()));if(!phase.equals("stopped"))notifyState();}
  private String localText(String zh,String tw,String en){try{String lang=Store.get(this).getJSONObject("settings").optString("language","zh-CN");return lang.equals("en")?en:lang.equals("zh-TW")?tw:zh;}catch(Exception ignored){return zh;}}
  private Notification notification(){
    long delay=latency.value(System.currentTimeMillis());
    Intent open=new Intent(this,MainActivity.class);PendingIntent p=PendingIntent.getActivity(this,0,open,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    PendingIntent stop=PendingIntent.getService(this,1,new Intent(this,TunnelService.class).setAction(STOP),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    return new Notification.Builder(this,"vpn").setSmallIcon(R.drawable.ic_notification).setContentTitle(localText("自由行 · ","自由行 · ","Ziyouxing · ")+(phase.equals("stopping")?localText("正在断开","正在中斷連線","Disconnecting"):phase.equals("connected")?localText("已连接","已連線","Connected"):localText("正在连接","正在連線","Connecting")))
      .setContentText(phase.equals("stopping")?localText("正在停止 VPN","正在停止 VPN","Stopping VPN"):phase.equals("connected")?engine+(delay>0?" · "+delay+" ms":"")+" · "+localText("点击打开","點擊開啟","Tap to open"):localText("正在验证节点与启动 VPN","正在驗證節點與啟動 VPN","Validating node and starting VPN"))
      .setContentIntent(p).setOngoing(true).setColor(phase.equals("connected")?0xff9955e8:0xff1763f3).addAction(new Notification.Action.Builder(null,localText("断开","中斷連線","Disconnect"),stop).build()).build();
  }
  private void notifyState(){((NotificationManager)getSystemService(NOTIFICATION_SERVICE)).notify(1,notification());}
  @Override public void onCreate(){super.onCreate();NotificationChannel ch=new NotificationChannel("vpn","VPN 连接",NotificationManager.IMPORTANCE_LOW);((NotificationManager)getSystemService(NOTIFICATION_SERVICE)).createNotificationChannel(ch);go.Seq.setContext(getApplicationContext());worker.scheduleWithFixedDelay(()->tick(),3,3,TimeUnit.SECONDS);}
  @Override public int onStartCommand(Intent intent,int flags,int startId){
    String action=intent!=null?intent.getAction():STOP;
    if(STOP.equals(action)){desired=false;if(!phase.equals("stopped")){phase="stopping";latency.reset();update(null);}worker.execute(()->{cleanup();phase="stopped";update("已断开 VPN");stopForeground(STOP_FOREGROUND_REMOVE);stopSelf();});return START_NOT_STICKY;}
    if(phase.equals("starting")||phase.equals("switching")||phase.equals("stopping"))return START_NOT_STICKY;
    if(SWITCH.equals(action)){
      if(!desired||!phase.equals("connected"))return START_NOT_STICKY;
      String target=intent.getStringExtra("node");
      phase="switching";latency.reset();error="";update("正在切换节点");
      worker.execute(()->switchNode(target));return START_NOT_STICKY;
    }
    desired=true;phase="starting";latency.reset();error="";lastRecovery=-60000L;startForeground(1,notification());update(null);
    worker.execute(()->{cleanup();overrides.clear();connect(true);});return START_NOT_STICKY;
  }
  private void assets() throws Exception {
    File dir=new File(getFilesDir(),"core");
    if(!dir.isDirectory()&&!dir.mkdirs())throw new IOException("无法创建内核目录");
    long update=getPackageManager().getPackageInfo(getPackageName(),0).lastUpdateTime;
    SharedPreferences prefs=getSharedPreferences("routing-assets",MODE_PRIVATE);
    boolean changed=prefs.getLong("updated",-1)!=update;
    for(String name:new String[]{"geoip.dat","geosite.dat"}){
      File dest=new File(dir,name);
      if(!changed&&dest.length()>0)continue;
      File tmp=File.createTempFile(name,".tmp",dir);
      try{
        try(InputStream in=getAssets().open(name);OutputStream out=new FileOutputStream(tmp)){
          byte[] buffer=new byte[32768];
          for(int n;(n=in.read(buffer))!=-1;)out.write(buffer,0,n);
        }
        if(tmp.length()==0||!tmp.renameTo(dest))throw new IOException("分流数据更新失败");
      }finally{if(tmp.exists())tmp.delete();}
    }
    if(changed)prefs.edit().putLong("updated",update).apply();
    Libv2ray.initCoreEnv(dir.getAbsolutePath(),"");
  }
  private void startMihomo(Configuration.Built config)throws Exception{
    if(config.mihomo==null)return;File dir=new File(getFilesDir(),"core"),file=new File(dir,"mihomo.json");try(FileOutputStream out=new FileOutputStream(file)){out.write(config.mihomo.toString().getBytes(StandardCharsets.UTF_8));}
    String executable=getApplicationInfo().nativeLibraryDir+"/libmihomo.so";
    Process validation=new ProcessBuilder(executable,"-t","-d",dir.getAbsolutePath(),"-f",file.getAbsolutePath()).redirectErrorStream(true).start();
    drain(validation);if(!validation.waitFor(20,TimeUnit.SECONDS)||validation.exitValue()!=0){validation.destroy();throw new Exception("Mihomo 配置校验失败，请检查节点参数");}
    mihomo=new ProcessBuilder(executable,"-d",dir.getAbsolutePath(),"-f",file.getAbsolutePath()).redirectErrorStream(true).start();drain(mihomo);
    JSONArray ls=config.mihomo.getJSONArray("listeners");int port=ls.getJSONObject(0).getInt("port");
    for(int i=0;i<50;i++){if(!mihomo.isAlive())throw new Exception("Mihomo 启动失败");try(Socket s=new Socket()){s.connect(new InetSocketAddress("127.0.0.1",port),150);return;}catch(IOException ignored){}Thread.sleep(100);}throw new Exception("Mihomo 启动超时");
  }
  private void drain(Process p){Thread t=new Thread(()->{try(InputStream in=p.getInputStream()){byte[] bytes=new byte[4096];while(in.read(bytes)!=-1){}}catch(Exception ignored){}},"core-output");t.setDaemon(true);t.start();}
  private JSONObject selected()throws Exception{String id=live.getString("selected");JSONArray ns=live.getJSONArray("nodes");for(int i=0;i<ns.length();i++)if(ns.getJSONObject(i).getString("id").equals(id))return ns.getJSONObject(i);throw new Exception("请先导入并选择节点");}
  private void cleanup(){
    stopEngines();
    if(tun!=null){try{tun.close();}catch(Exception ignored){}tun=null;}
  }
  private void startCore(Configuration.Built config)throws Exception{
    if(!desired||tun==null)throw new Exception("VPN 已取消");
      core=Libv2ray.newCoreController(new CoreCallbackHandler(){public long startup(){return 0;}public long shutdown(){return 0;}public long onEmitStatus(long code,String message){return 0;}});
      core.registerProcessFinder((network,src,srcPort,dest,destPort)->{try{ConnectivityManager cm=(ConnectivityManager)getSystemService(CONNECTIVITY_SERVICE);return cm.getConnectionOwnerUid(network.equals("udp")?OsConstants.IPPROTO_UDP:OsConstants.IPPROTO_TCP,new InetSocketAddress(InetAddress.getByName(src),(int)srcPort),new InetSocketAddress(InetAddress.getByName(dest),(int)destPort));}catch(Exception e){return -1;}});
      core.startLoop(config.xray.toString(),tun.getFd());
      if(!core.getIsRunning()||!desired)throw new Exception("VPN 启动未完成");
  }
  private void installEngines(Configuration.Built config)throws Exception{
    startMihomo(config);
    if(config.singbox!=null)singbox=SingBoxProcess.start(this,new File(getFilesDir(),"core"),config.singbox);
    startCore(config);
  }
  // Only the engines change. Android owns the TUN descriptor and the same app exclusions.
  private void switchNode(String target){
    if(!desired)return;
    boolean interrupted=false;
    try{
      JSONObject next=copy(live).put("selected",target);
      JSONObject node=NodeBridge.transport(next);
      String id=node.getString("id");
      List<String> order=new ArrayList<>(SingBox.candidates(node));
      String last=overrides.get(id);
      if(last!=null&&order.remove(last))order.add(0,last);
      Configuration.Built ready=null;
      for(String choice:order){
        if(!desired)return;
        try{
          Map<String,String> plan=new HashMap<>(overrides);
          plan.put(id,choice);
          Configuration.Built candidate=Configuration.build(next,true,plan,UUID.randomUUID().toString());
          interrupted=true;
          stopEngines();
          installEngines(candidate);
          ready=candidate;
          break;
        }catch(Exception failure){if(interrupted)stopEngines();}
      }
      if(ready==null)throw new Exception("新节点启动失败");
      if(!desired)return;
      synchronized(Store.class){
        JSONObject data=Store.get(this);
        String previous=data.getString("selected");
        data.put("selected",target);
        try{Store.save(this);}catch(Exception failure){data.put("selected",previous);throw failure;}
      }
      live=next;built=ready;overrides.put(id,ready.engines.get(id));
      String type=built.engines.get(id);
      engine=type.equals("singbox")?"sing-box":type.equals("mihomo")?"Mihomo":"Xray";
      latency.bind(target,built.exitInfoPort);phase="connected";failures=0;healthTick=19;
      update("已切换节点 · "+engine);lookupExit();
    }catch(Exception failure){
      if(!desired)return;
      try{
        if(interrupted){stopEngines();installEngines(built);}
        if(!desired)return;
        latency.bind(live.getString("selected"),built.exitInfoPort);phase="connected";error="切换失败，已保留原节点";update(error);lookupExit();
      }catch(Exception recovery){
        desired=false;cleanup();phase="stopped";error="切换失败，原节点恢复失败，请重新连接";
        update(error);stopForeground(STOP_FOREGROUND_REMOVE);stopSelf();
      }
    }
  }
  private void connect(boolean fallback){
    try{
      live=Store.snapshot(this);
      JSONArray refreshed=new JSONArray();JSONArray storedApps=live.getJSONArray("apps");for(int i=0;i<storedApps.length();i++){JSONObject a=storedApps.getJSONObject(i);try{a.put("uid",getPackageManager().getApplicationInfo(a.getString("package"),0).uid);refreshed.put(a);}catch(android.content.pm.PackageManager.NameNotFoundException ignored){}}
      live.put("apps",refreshed);assets();JSONObject node=NodeBridge.transport(live);
      String secret=UUID.randomUUID().toString();
      List<String> order=new ArrayList<>(SingBox.candidates(node));
      String id=node.getString("id"),last=overrides.get(id);
      if(last!=null&&order.remove(last))order.add(0,last);
      if(order.isEmpty())throw new Exception("没有兼容内核");
      for(int i=0;i<order.size();i++){
        if(!desired)throw new Exception("连接已取消");
        String choice=order.get(i);
        overrides.put(id,choice);
        if(i>0)update("尝试兼容内核 · "+choice);
        try{
          built=Configuration.build(live,false,overrides,secret);
          startMihomo(built);
          if(built.singbox!=null)singbox=SingBoxProcess.start(this,new File(getFilesDir(),"core"),built.singbox);
          boolean ok=false;
          for(String url:new String[]{"https://www.gstatic.com/generate_204","https://cp.cloudflare.com/generate_204"}){
            if(!desired)break;
            try{long delay=Libv2ray.measureOutboundDelay(built.xray.toString(),url);if(delay>=0){ok=true;break;}}catch(Exception ignored){}
          }
          if(!ok)throw new Exception("节点连接测试失败，请检查网络和节点配置");
          break;
        }catch(Exception failure){
          cleanup();
          if(!fallback||i+1==order.size()||!desired)throw failure;
        }
      }
      if(!desired)throw new Exception("连接已取消");
      Builder builder=new Builder().setSession("自由行").setMtu(1500).addAddress("172.30.66.1",30).addAddress("fd66:66::1",126).addRoute("0.0.0.0",0).addRoute("::",0).addDnsServer("1.1.1.1").setBlocking(false).setMetered(false);
      // The service and native child share this UID. Excluding it keeps all
      // upstream sockets outside the VPN and prevents recursive routing.
      builder.addDisallowedApplication(getPackageName());
      JSONArray apps=live.getJSONArray("apps");for(int i=0;i<apps.length();i++){JSONObject a=apps.getJSONObject(i);if(a.optString("mode").equals("direct")){try{builder.addDisallowedApplication(a.getString("package"));}catch(Exception ignored){}}}
      builder.setConfigureIntent(PendingIntent.getActivity(this,2,new Intent(this,MainActivity.class),PendingIntent.FLAG_IMMUTABLE));tun=builder.establish();if(tun==null)throw new Exception("VPN 授权已失效，请重新授权");
      built=Configuration.build(live,true,overrides,secret);
      startCore(built);
      if(!core.getIsRunning()||!desired)throw new Exception("VPN 启动未完成");engine=built.engines.get(id).equals("singbox")?"sing-box":built.engines.get(id).equals("mihomo")?"Mihomo":"Xray";
      latency.bind(live.getString("selected"),built.exitInfoPort);phase="connected";failures=0;healthTick=0;upload=download=up=down=0;update("VPN 已启动 · "+engine);lookupExit();
    }catch(Throwable e){error=safeError(e);desired=false;cleanup();phase="stopped";update(error);stopForeground(STOP_FOREGROUND_REMOVE);stopSelf();}
  }
  private void lookupExit(){final long generation=++exitGeneration;final int port=built.exitInfoPort;try{exitInfo=obj("pending",true);update(null);}catch(Exception ignored){}exitWorker.execute(()->{JSONObject result;try{result=ExitInfo.lookup(port);}catch(Exception e){try{result=obj("error",true);}catch(Exception ignored){return;}}if(generation==exitGeneration&&desired&&phase.equals("connected")){exitInfo=result;update(null);}});}
  private void tick(){if(!phase.equals("connected")||!desired||core==null)return;try{
    if(!core.getIsRunning()||(singbox!=null&&!singbox.isAlive())||(mihomo!=null&&!mihomo.isAlive())){
      long now=android.os.SystemClock.elapsedRealtime();
      if(now-lastRecovery<60000)throw new Exception("内核反复退出，已停止自动重试");
      lastRecovery=now;
      if(!desired)return;
      phase="switching";update("内核退出，正在恢复 VPN");cleanup();
      if(desired)connect(true);
      return;
    }
    try{

    java.util.Set<String> chainedExits=NodeBridge.chainedExitTags(live.getJSONArray("nodes"));long u=0,d=0;String stats=core.queryAllOutboundTrafficStats();for(String entry:stats.split(";")){String[] v=entry.split(",");if(v.length==3&&!chainedExits.contains(v[0])){long amount=Long.parseLong(v[2]);if(v[1].equals("uplink"))u+=amount;else if(v[1].equals("downlink"))d+=amount;}}upload+=u;download+=d;up=u/3;down=d/3;update(null);
    }catch(Exception ignored){up=down=0;}
    if(++healthTick>=20){
      healthTick=0;
      if(live.getJSONObject("settings").optString("mode").equals("direct"))return;
      for(String target:new String[]{"https://www.gstatic.com/generate_204","https://cp.cloudflare.com/generate_204"}){
        if(!desired)return;
        try{
          long ms=core.measureDelay(target);
          if(ms<0)continue;
          // The connectivity probe can use another route and is not a node speed test.
          if(failures>0)update("连接探测已恢复");
          failures=0;return;
        }catch(Exception ignored){}
      }
      if(++failures==1||failures%5==0)update("探测暂未响应，保留 VPN 并继续复查");
    }
  }catch(Throwable e){error=safeError(e);desired=false;cleanup();phase="stopped";update(error);stopForeground(STOP_FOREGROUND_REMOVE);stopSelf();}}
  private void stopEngines(){latency.reset();SingBoxProcess.stop(singbox);singbox=null;exitGeneration++;exitInfo=null;if(core!=null){try{core.stopLoop();}catch(Exception ignored){}core=null;}if(mihomo!=null){mihomo.destroy();try{if(!mihomo.waitFor(2,TimeUnit.SECONDS))mihomo.destroyForcibly();}catch(Exception ignored){}mihomo=null;}new File(getFilesDir(),"core/mihomo.json").delete();up=down=0;}
  static String safeError(Throwable e){String s=e.getMessage();if(s==null||s.contains("://")||s.contains("config error")||s.length()>180)return "连接失败，请检查节点参数、VPN 授权和网络。";return s;}
  @Override public void onRevoke(){desired=false;worker.execute(()->{cleanup();phase="stopped";update("VPN 授权被撤销");stopForeground(STOP_FOREGROUND_REMOVE);stopSelf();});}
  @Override public void onDestroy(){desired=false;worker.execute(()->{cleanup();phase="stopped";update(null);});worker.shutdown();exitWorker.shutdownNow();super.onDestroy();}
}
