package app.ziyouxing.blueglass;
import android.app.*;
import android.content.*;
import android.content.pm.*;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.VpnService;
import android.os.*;
import android.view.*;
import android.webkit.*;
import org.json.*;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.*;
import static app.ziyouxing.blueglass.Json.*;

public final class MainActivity extends Activity {
  private WebView web;private final ExecutorService worker=Executors.newSingleThreadExecutor();private final ExecutorService testWorker=Executors.newSingleThreadExecutor();private boolean ready=false;private volatile boolean foreground=false,pushQueued=false;private final ArrayDeque<String> deferredReplies=new ArrayDeque<>();private String deferredNotice;
  private PermissionRequest cameraRequest;private ValueCallback<android.net.Uri[]> imageChooser;
  private final BroadcastReceiver receiver=new BroadcastReceiver(){public void onReceive(Context c,Intent i){push();}};
  @Override public void onCreate(Bundle saved){super.onCreate(saved);web=new WebView(this);android.widget.FrameLayout surface=new android.widget.FrameLayout(this);surface.addView(web,new android.widget.FrameLayout.LayoutParams(-1,-1));setContentView(surface);if(Build.VERSION.SDK_INT>=30)getWindow().setDecorFitsSystemWindows(false);else getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE|View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN|View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);WebSettings w=web.getSettings();w.setJavaScriptEnabled(true);w.setDomStorageEnabled(true);w.setAllowFileAccess(false);w.setAllowContentAccess(true);w.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);w.setSupportMultipleWindows(false);
    surface.setOnApplyWindowInsetsListener((view,insets)->{if(Build.VERSION.SDK_INT>=30){android.graphics.Insets bars=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());view.setPadding(bars.left,bars.top,bars.right,bars.bottom);return WindowInsets.CONSUMED;}int left=insets.getSystemWindowInsetLeft(),top=insets.getSystemWindowInsetTop(),right=insets.getSystemWindowInsetRight(),bottom=insets.getSystemWindowInsetBottom();if(Build.VERSION.SDK_INT>=28&&insets.getDisplayCutout()!=null){DisplayCutout c=insets.getDisplayCutout();left=Math.max(left,c.getSafeInsetLeft());top=Math.max(top,c.getSafeInsetTop());right=Math.max(right,c.getSafeInsetRight());bottom=Math.max(bottom,c.getSafeInsetBottom());}view.setPadding(left,top,right,bottom);return insets.consumeSystemWindowInsets();});surface.requestApplyInsets();
    web.addJavascriptInterface(new Bridge(),"Native");
    w.setMediaPlaybackRequiresUserGesture(false);
    web.setWebChromeClient(new WebChromeClient(){
      public void onPermissionRequest(PermissionRequest request){runOnUiThread(()->{boolean video=Arrays.asList(request.getResources()).contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE);if(!video||!"https://app.ziyouxing.local".equals(request.getOrigin().toString().replaceAll("/$",""))){request.deny();return;}if(checkSelfPermission(android.Manifest.permission.CAMERA)==PackageManager.PERMISSION_GRANTED)request.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});else{if(cameraRequest!=null)cameraRequest.deny();cameraRequest=request;requestPermissions(new String[]{android.Manifest.permission.CAMERA},14);}});}
      public void onPermissionRequestCanceled(PermissionRequest request){if(cameraRequest==request)cameraRequest=null;}
      public boolean onShowFileChooser(WebView view,ValueCallback<android.net.Uri[]> callback,FileChooserParams params){if(imageChooser!=null)imageChooser.onReceiveValue(null);imageChooser=callback;startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE),15);return true;}
    });
    web.setWebViewClient(new WebViewClient(){
      public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request){return true;}
      public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest request){try{android.net.Uri u=request.getUrl();if(!"app.ziyouxing.local".equals(u.getHost())||!"https".equals(u.getScheme()))return new WebResourceResponse("text/plain","UTF-8",403,"Forbidden",new HashMap<>(),new ByteArrayInputStream(new byte[0]));String f=u.getPath();if(f==null||f.equals("/"))f="/index.html";if(f.contains(".."))throw new IOException();String mime=f.endsWith(".js")?"application/javascript":f.endsWith(".css")?"text/css":f.endsWith(".svg")?"image/svg+xml":"text/html";Map<String,String> h=new HashMap<>();h.put("Content-Security-Policy","default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'none'; object-src 'none'; base-uri 'none'");return new WebResourceResponse(mime,"UTF-8",200,"OK",h,getAssets().open("web"+f));}catch(Exception e){return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));}}
      public void onPageFinished(WebView view,String url){ready=true;if(foreground){while(!deferredReplies.isEmpty())web.evaluateJavascript(deferredReplies.removeFirst(),null);push();}}
    });
    web.loadUrl("https://app.ziyouxing.local/index.html");if(Build.VERSION.SDK_INT>=33)registerReceiver(receiver,new IntentFilter(TunnelService.CHANGED),Context.RECEIVER_NOT_EXPORTED);else registerReceiver(receiver,new IntentFilter(TunnelService.CHANGED));
  }
  private JSONObject state()throws Exception{JSONObject s=Store.publicState(this);String theme=s.getJSONObject("settings").optString("theme","system");boolean systemDark=(getResources().getConfiguration().uiMode&Configuration.UI_MODE_NIGHT_MASK)==Configuration.UI_MODE_NIGHT_YES;s.put("dark",theme.equals("dark")||theme.equals("system")&&systemDark);return s;}
  private void theme(JSONObject s){boolean dark=s.optBoolean("dark");int bg=Color.parseColor(dark?"#10141e":"#f5f7fc");getWindow().setStatusBarColor(bg);getWindow().setNavigationBarColor(bg);int flags=getWindow().getDecorView().getSystemUiVisibility();getWindow().getDecorView().setSystemUiVisibility(dark?flags&~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR:flags|View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);web.setBackgroundColor(bg);if(web.getParent() instanceof View)((View)web.getParent()).setBackgroundColor(bg);}
  private void push(){if(!ready||!foreground||pushQueued||worker.isShutdown())return;pushQueued=true;worker.execute(()->{try{if(!foreground){pushQueued=false;return;}JSONObject s=state();runOnUiThread(()->{pushQueued=false;if(!ready||!foreground)return;theme(s);web.evaluateJavascript("window.receiveState("+s.toString()+")",null);});}catch(Exception e){pushQueued=false;notice("本地资料读取失败，请保留应用资料后重试。");}});}
  private void notice(String s){runOnUiThread(()->{if(ready&&foreground)web.evaluateJavascript("window.notice("+JSONObject.quote(s)+")",null);else deferredNotice=s;});}
  final class Bridge {
    @JavascriptInterface public String cameraHints(){
      JSONArray ids=new JSONArray();
      if(checkSelfPermission(android.Manifest.permission.CAMERA)!=PackageManager.PERMISSION_GRANTED)return ids.toString();
      try{
        android.hardware.camera2.CameraManager manager=(android.hardware.camera2.CameraManager)getSystemService(CAMERA_SERVICE);
        for(String id:manager.getCameraIdList()){
          android.hardware.camera2.CameraCharacteristics info=manager.getCameraCharacteristics(id);
          Integer facing=info.get(android.hardware.camera2.CameraCharacteristics.LENS_FACING);
          int[] caps=info.get(android.hardware.camera2.CameraCharacteristics.REQUEST_AVAILABLE_CAPABILITIES);
          boolean preview=false;if(caps!=null)for(int cap:caps)if(cap==android.hardware.camera2.CameraCharacteristics.REQUEST_AVAILABLE_CAPABILITIES_BACKWARD_COMPATIBLE)preview=true;
          if(preview&&facing!=null&&facing==android.hardware.camera2.CameraCharacteristics.LENS_FACING_BACK)ids.put(id);
        }
      }catch(Exception ignored){}
      return ids.toString();
    }
    @JavascriptInterface public void post(String message){if(message==null||message.length()>9*1024*1024)return;ExecutorService executor;try{executor=new JSONObject(message).optString("action").equals("testNode")?testWorker:worker;}catch(Exception invalid){return;}executor.execute(()->{JSONObject request=null;try{request=new JSONObject(message);Object value=action(request.getString("action"),request.optJSONObject("payload")!=null?request.getJSONObject("payload"):new JSONObject());respond(request,obj("ok",true,"value",value==null?JSONObject.NULL:value));}catch(Throwable e){if(request!=null)try{respond(request,obj("ok",false,"error",TunnelService.safeError(e)));}catch(Exception ignored){}}});}
  }
  private void respond(JSONObject request,JSONObject result)throws Exception{result.put("id",request.get("id"));String reply="window.receiveReply("+result.toString()+")";runOnUiThread(()->{if(isFinishing()||isDestroyed())return;if(ready&&foreground)web.evaluateJavascript(reply,null);else deferredReplies.addLast(reply);});push();}
  private void launchService(String action){Intent i=new Intent(this,TunnelService.class).setAction(action);if(action.equals(TunnelService.STOP))startService(i);else startForegroundService(i);}
  private void prepareVpn(){Intent vpn=VpnService.prepare(this);if(vpn!=null)startActivityForResult(vpn,11);else launchService(TunnelService.START);}
  private void requestConnect()throws Exception{if(Store.get(this).getJSONArray("nodes").length()==0)throw new Exception("请先导入节点");if(!TunnelService.status().getString("status").equals("stopped"))throw new Exception("连接正在运行或切换");runOnUiThread(()->{if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED)requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},10);else prepareVpn();});}
  @Override public void onRequestPermissionsResult(int request,String[] permissions,int[] results){super.onRequestPermissionsResult(request,permissions,results);if(request==10)prepareVpn();if(request==14&&cameraRequest!=null){PermissionRequest p=cameraRequest;cameraRequest=null;if(results.length>0&&results[0]==PackageManager.PERMISSION_GRANTED)p.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});else p.deny();}}
  private void ensureIdle()throws Exception{String s=TunnelService.status().getString("status");if(s.equals("starting")||s.equals("switching")||s.equals("stopping"))throw new Exception("连接正在切换，请稍候");}
  private void save(boolean reconnect)throws Exception{Store.save(this);if(reconnect&&TunnelService.status().getString("status").equals("connected"))runOnUiThread(()->launchService(TunnelService.RESTART));}
  private JSONObject find(JSONArray a,String id)throws Exception{for(int i=0;i<a.length();i++)if(a.getJSONObject(i).optString("id").equals(id))return a.getJSONObject(i);throw new Exception("项目不存在");}
  private JSONArray remove(JSONArray a,Set<String> ids)throws Exception{JSONArray n=new JSONArray();for(int i=0;i<a.length();i++)if(!ids.contains(a.getJSONObject(i).optString("id")))n.put(a.get(i));return n;}
  private void checkReferences(JSONObject d,Set<String> ids)throws Exception{NodeBridge.checkReferences(d.getJSONArray("nodes"),ids);JSONArray a=d.getJSONArray("apps");for(int i=0;i<a.length();i++)if(ids.contains(a.getJSONObject(i).optString("nodeId")))throw new Exception("请先解除应用对这些节点的指定");}
  private JSONObject addText(JSONObject d,String text,String source,String subId)throws Exception{Profiles.Result r=Profiles.parse(text,source);JSONArray ns=d.getJSONArray("nodes");if(ns.length()+r.nodes.length()>1000)throw new Exception("节点总数最多 1000 个");for(int i=0;i<r.nodes.length();i++){JSONObject n=r.nodes.getJSONObject(i);if(subId!=null)n.put("subscriptionId",subId);ns.put(n);}if(d.optString("selected").isEmpty())d.put("selected",r.nodes.getJSONObject(0).getString("id"));return obj("count",r.nodes.length(),"warnings",r.warnings);}
  private JSONObject fetchSubscription(String url)throws Exception{SubscriptionDownload.Result r=SubscriptionDownload.fetch(url);String[] title=SubscriptionName.from(r.title,r.disposition,url);return obj("text",r.text,"name",title[0],"recognized",Boolean.parseBoolean(title[1]));}
  private String read(InputStream in)throws Exception{ByteArrayOutputStream out=new ByteArrayOutputStream();byte[] buffer=new byte[16384];for(int n;(n=in.read(buffer))>=0;){out.write(buffer,0,n);if(out.size()>8*1024*1024)throw new Exception("内容超过 8 MB");}return out.toString("UTF-8");}
  private void recordDelay(LiveLatency.Session owner,JSONObject snapshot,String id,JSONObject result,String error)throws Exception{
    synchronized(Store.class){
      JSONObject current=Store.get(this);
      if(owner!=TunnelService.latency.current()||!LatencyHistory.sameRoute(snapshot,current,id))throw new Exception("节点已切换");
      if(LatencyHistory.record(current,id,result,error))Store.save(this);
    }
  }
  private Object action(String a,JSONObject p)throws Exception{
    if(a.equals("appUpdate"))return AppUpdates.handle(this,p);
    JSONObject d=Store.get(this);if(a.equals("state"))return state();if(a.equals("background")){runOnUiThread(()->moveTaskToBack(true));return null;}if(a.equals("connect")){requestConnect();return null;}if(a.equals("disconnect")){runOnUiThread(()->launchService(TunnelService.STOP));return null;}
    if(a.equals("file")){runOnUiThread(()->{Intent pick=new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*").addCategory(Intent.CATEGORY_OPENABLE);startActivityForResult(pick,12);});return null;}
    if(a.equals("previewImport")){Profiles.Result parsed=Profiles.parse(p.optString("text"),"扫码导入");JSONArray names=new JSONArray();for(int i=0;i<parsed.nodes.length();i++)names.put(parsed.nodes.getJSONObject(i).getString("name"));return obj("count",parsed.nodes.length(),"name",parsed.nodes.length()==1?names.getString(0):"","names",names);}
    if(a.equals("reorderGroup")){JSONObject result=Groups.reorderGroup(d,p);if(result.getBoolean("moved"))save(false);return result;}
    if(a.equals("reorderNode")){JSONObject result=Groups.reorder(d,p);if(result.getBoolean("moved"))save(false);return result;}
    if(a.equals("moveNodesGroup")){JSONObject result=Groups.moveMany(d,p);save(false);return result;}
    if(a.equals("apps")){List<ResolveInfo> found=getPackageManager().queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER),0);TreeMap<String,JSONObject> list=new TreeMap<>();for(ResolveInfo r:found){String pkg=r.activityInfo.packageName;if(pkg.equals(getPackageName()))continue;ApplicationInfo info=getPackageManager().getApplicationInfo(pkg,0);list.put(pkg,obj("name",getPackageManager().getApplicationLabel(info).toString(),"package",pkg,"uid",info.uid));}return new JSONArray(list.values());}
    if(a.equals("testNode")){
      String id=p.getString("id");
      if(!p.optString("kind","delay").equals("delay"))throw new Exception("下载测速已关闭");
      LiveLatency.Session owner=TunnelService.latency.current();
      if(p.optLong("session",owner.generation)!=owner.generation)throw new Exception("节点已切换");
      JSONObject snapshot=Store.snapshot(this);
      if(owner.port>0&&owner.id.equals(id)){
        if(!snapshot.optString("selected").equals(id))throw new Exception("节点已切换");
        JSONObject result;
        try{
          result=NodeTester.measureRequests(owner.port,TunnelService.status().optString("engine"),owner);
        }catch(Exception failure){
          TunnelService.latency.accept(owner,0,System.currentTimeMillis());
          throw failure;
        }
        long at=System.currentTimeMillis();
        if(!TunnelService.latency.accept(owner,result.optLong("delay"),at))throw new Exception("节点已切换");
        return result.put("measuredAt",at);
      }
      JSONObject result;
      try{result=NodeTester.run(this,snapshot,id,"delay");}
      catch(Exception failure){recordDelay(owner,snapshot,id,null,TunnelService.safeError(failure));throw failure;}
      recordDelay(owner,snapshot,id,result,null);
      return result;
    }
    if(a.equals("groupShareData")||a.equals("copyGroupShare")){JSONObject data=GroupTransfer.export(d,p);if(a.equals("copyGroupShare")){android.content.ClipData clip=android.content.ClipData.newPlainText(data.getString("name"),data.getString("text"));if(Build.VERSION.SDK_INT>=33){android.os.PersistableBundle extras=new android.os.PersistableBundle();extras.putBoolean(android.content.ClipDescription.EXTRA_IS_SENSITIVE,true);clip.getDescription().setExtras(extras);}((android.content.ClipboardManager)getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(clip);return null;}return data;}
    if(a.equals("deleteManagedGroup")){ensureIdle();GroupTransfer.delete(d,p.getString("id"),p.optBoolean("withNodes"));save(p.optBoolean("withNodes"));return null;}
    if(a.equals("renameNode")){
      JSONObject node=find(d.getJSONArray("nodes"),p.getString("id"));
      String name=p.getString("name").trim();
      if(name.isEmpty()||name.length()>100||name.chars().anyMatch(Character::isISOControl))throw new Exception("请输入 1 至 100 个字符的节点名称");
      JSONObject backup=new JSONObject(node.toString());
      if(node.has("subscriptionId")&&!node.has("subscriptionName"))node.put("subscriptionName",node.getString("name"));
      node.put("name",name);
      try{save(false);}catch(Exception ex){
        node.put("name",backup.getString("name"));
        if(!backup.has("subscriptionName"))node.remove("subscriptionName");
        throw ex;
      }
      return null;
    }
    if(a.equals("nodeEditData"))return NodeEditor.details(find(d.getJSONArray("nodes"),p.getString("id")));
    if(a.equals("saveNode")){ensureIdle();JSONArray ns=d.getJSONArray("nodes");JSONObject old=find(ns,p.getString("id")),next=NodeEditor.edit(old,p);if(!next.optString("bridgeNodeId").isEmpty()&&!NodeBridge.bridgeable(next))throw new Exception("请先取消桥接，再更改出口协议");for(int i=0;i<ns.length();i++)if(ns.getJSONObject(i).getString("id").equals(p.getString("id"))){ns.put(i,next);LatencyHistory.invalidate(d,p.getString("id"));break;}save(true);return null;}
    if(a.equals("nodeShareData")||a.equals("copyNode")){JSONObject n=find(d.getJSONArray("nodes"),p.getString("id"));String text=Profiles.share(n);if(a.equals("copyNode")){android.content.ClipData clip=android.content.ClipData.newPlainText(n.getString("name"),text);if(Build.VERSION.SDK_INT>=33){android.os.PersistableBundle extras=new android.os.PersistableBundle();extras.putBoolean(android.content.ClipDescription.EXTRA_IS_SENSITIVE,true);clip.getDescription().setExtras(extras);}((android.content.ClipboardManager)getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(clip);return null;}return obj("name",n.getString("name"),"text",text);}
    if(Arrays.asList("saveGroup","deleteGroup","moveNodeGroup","groupExpansion").contains(a)){
      if(a.equals("saveGroup"))Groups.save(d,p);else if(a.equals("deleteGroup"))Groups.delete(d,p.getString("id"));else if(a.equals("groupExpansion"))Groups.expansion(d,p.getJSONArray("ids"));else{Groups.validate(d,p.getString("groupId"));find(d.getJSONArray("nodes"),p.getString("id")).put("groupId",p.getString("groupId"));}save(false);return null;
    }
    ensureIdle();
    switch(a){
      case "import":{if(p.has("groupId"))Groups.validate(d,p.getString("groupId"));int before=d.getJSONArray("nodes").length();JSONObject result=addText(d,p.getString("text"),p.optString("name","手动导入"),null);if(p.has("groupId"))for(int i=before;i<d.getJSONArray("nodes").length();i++)d.getJSONArray("nodes").getJSONObject(i).put("groupId",p.getString("groupId"));save(true);return result;}
      case "subscription":{String url=p.getString("url"),manual=p.optString("name").trim(),id=UUID.randomUUID().toString();JSONObject response=fetchSubscription(url);String name=manual.isEmpty()?response.getString("name"):manual;JSONObject result=addText(d,response.getString("text"),name,id);d.getJSONArray("subscriptions").put(obj("id",id,"name",name,"url",url,"autoName",manual.isEmpty(),"updatedAt",System.currentTimeMillis()));save(true);return result;}
      case "updateSubscription":{JSONObject sub=find(d.getJSONArray("subscriptions"),p.getString("id"));JSONObject response=fetchSubscription(sub.getString("url"));String name=sub.optBoolean("autoName",false)&&response.getBoolean("recognized")?response.getString("name"):sub.getString("name");Profiles.Result result=Profiles.parse(response.getString("text"),name);JSONArray old=d.getJSONArray("nodes"),next=new JSONArray();Map<String,ArrayDeque<JSONObject>> names=new HashMap<>();Set<String> removed=new HashSet<>();for(int i=0;i<old.length();i++){JSONObject n=old.getJSONObject(i);if(n.optString("subscriptionId").equals(sub.getString("id"))){names.computeIfAbsent(n.optString("subscriptionName",n.getString("name")),k->new ArrayDeque<>()).add(n);removed.add(n.getString("id"));}else next.put(n);}
        for(int i=0;i<result.nodes.length();i++){JSONObject n=result.nodes.getJSONObject(i);ArrayDeque<JSONObject> same=names.get(n.getString("name"));if(same!=null&&!same.isEmpty()){JSONObject prev=same.removeFirst();if(prev.has("subscriptionName"))n.put("subscriptionName",n.getString("name")).put("name",prev.getString("name"));n.put("id",prev.getString("id"));n.put("preference",prev.optString("preference").equals("singbox")&&!SingBox.supports(n)?"auto":prev.optString("preference","auto"));if(prev.has("groupId"))n.put("groupId",prev.getString("groupId"));if(prev.has("bridgeNodeId"))n.put("bridgeNodeId",prev.getString("bridgeNodeId"));removed.remove(prev.getString("id"));}n.put("subscriptionId",sub.getString("id"));next.put(n);}checkReferences(d,removed);d.put("nodes",Groups.preserveOrder(old,next));if(removed.contains(d.optString("selected")))d.put("selected",result.nodes.getJSONObject(0).getString("id"));sub.put("name",name);sub.put("updatedAt",System.currentTimeMillis());save(true);return obj("count",result.nodes.length(),"warnings",result.warnings);}
      case "addProxyIp":{JSONObject v=LandingProxy.normalize(new JSONObject(p.toString()).put("enabled",true),null),proxy=obj("name",p.optString("name",v.getString("server")),"type",v.getString("type"),"server",v.getString("server"),"port",v.getInt("port"),"username",v.getString("username"),"password",v.getString("password"),"udp",v.getString("type").equals("socks5"));JSONObject result=addText(d,obj("proxies",arr(proxy)).toString(),"代理 IP",null);save(true);return result;}
      case "saveBridge":{String id=p.getString("id"),upstream=p.optString("bridgeNodeId");NodeBridge.validate(d.getJSONArray("nodes"),id,upstream);JSONObject n=find(d.getJSONArray("nodes"),id);if(upstream.isEmpty())n.remove("bridgeNodeId");else n.put("bridgeNodeId",upstream);n.remove("lastDelay");n.remove("lastDelayAt");n.remove("lastDelayError");save(true);return null;}
      case "select":find(d.getJSONArray("nodes"),p.getString("id"));if(d.optString("selected").equals(p.getString("id")))return null;if(TunnelService.status().getString("status").equals("connected")){
        startService(new Intent(this,TunnelService.class).setAction(TunnelService.SWITCH).putExtra("node",p.getString("id")));
        return null;
      }
      d.put("selected",p.getString("id"));break;
      case "preference":{JSONObject n=find(d.getJSONArray("nodes"),p.getString("id"));String pref=p.getString("preference");if(!Arrays.asList("auto","mihomo","xray","singbox").contains(pref))throw new Exception("内核选项无效");if(pref.equals("singbox")&&!SingBox.supports(n)||pref.equals("mihomo")&&!n.has("mihomo")||pref.equals("xray")&&!Profiles.canXray(n))throw new Exception("此节点不兼容所选内核");if(!pref.equals(n.optString("preference","auto")))LatencyHistory.invalidate(d,n.getString("id"));n.put("preference",pref);break;}
      case "deleteNode":{Set<String> ids=Collections.singleton(p.getString("id"));checkReferences(d,ids);d.put("nodes",remove(d.getJSONArray("nodes"),ids));if(ids.contains(d.optString("selected")))d.put("selected",d.getJSONArray("nodes").length()>0?d.getJSONArray("nodes").getJSONObject(0).getString("id"):"");break;}
      case "deleteSubscription":{String id=p.getString("id");Set<String> ids=new HashSet<>();JSONArray ns=d.getJSONArray("nodes");for(int i=0;i<ns.length();i++)if(ns.getJSONObject(i).optString("subscriptionId").equals(id))ids.add(ns.getJSONObject(i).getString("id"));checkReferences(d,ids);d.put("nodes",remove(ns,ids));d.put("subscriptions",remove(d.getJSONArray("subscriptions"),Collections.singleton(id)));if(ids.contains(d.optString("selected")))d.put("selected",d.getJSONArray("nodes").length()>0?d.getJSONArray("nodes").getJSONObject(0).getString("id"):"");break;}
      case "saveApp":{
        String mode=p.getString("mode"),node=p.optString("nodeId");
        if(!Arrays.asList("default","direct","proxy","smart").contains(mode))throw new Exception("连接方式无效");
        if(mode.equals("default")||mode.equals("direct"))node="";
        if(!node.isEmpty())find(d.getJSONArray("nodes"),node);
        JSONArray items=p.has("items")?p.getJSONArray("items"):arr(p);
        if(items.length()==0)throw new Exception("请选择应用");
        JSONArray apps=d.getJSONArray("apps");
        Map<String,JSONObject> merged=new LinkedHashMap<>();
        for(int i=0;i<apps.length();i++)merged.put(apps.getJSONObject(i).getString("package"),apps.getJSONObject(i));
        for(int i=0;i<items.length();i++){
          String pkg=items.getJSONObject(i).getString("package");
          if(pkg.equals(getPackageName()))throw new Exception("不能添加自由行自身");
          ApplicationInfo info=getPackageManager().getApplicationInfo(pkg,0);
          merged.put(pkg,obj("id",pkg,"package",pkg,"uid",info.uid,"name",getPackageManager().getApplicationLabel(info).toString(),"mode",mode,"nodeId",node));
        }
        d.put("apps",new JSONArray(merged.values()));break;
      }
      case "deleteApp":d.put("apps",remove(d.getJSONArray("apps"),Collections.singleton(p.getString("id"))));break;
      case "saveRule":{
        String mode=p.getString("mode"),id=p.optString("id","");
        JSONArray domains=p.has("domains")?p.getJSONArray("domains"):arr(p.getString("domain"));
        if(domains.length()==0||(!id.isEmpty()&&domains.length()!=1))throw new Exception("请输入网址");
        JSONArray sites=new JSONArray(d.getJSONArray("rules").toString());
        Map<String,Integer> byHost=new HashMap<>();int edit=-1;
        for(int i=0;i<sites.length();i++){
          JSONObject site=sites.getJSONObject(i);
          byHost.put(site.getString("domain").toLowerCase(Locale.ROOT),i);
          if(site.getString("id").equals(id))edit=i;
        }
        for(int n=0;n<domains.length();n++){
          String domain=domains.getString(n).trim().toLowerCase(Locale.ROOT);
        if(domain.length()>253||!domain.contains(".")||domain.matches(".*\\.[0-9]+")||!Arrays.asList("direct","proxy","reject").contains(mode))throw new Exception("域名规则无效");
        for(String label:domain.split("\\.",-1))if(!label.matches("[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?"))throw new Exception("域名规则无效");
          Integer index=byHost.get(domain);
          if(!id.isEmpty()){
            if(edit<0)throw new Exception("网站规则已不存在");
            if(index!=null&&index!=edit)throw new Exception("该网站已有规则，请直接编辑");
            index=edit;
          }else if(index!=null&&!p.optBoolean("overwrite"))continue;
          String key=index==null?UUID.randomUUID().toString():sites.getJSONObject(index).getString("id");
          if(index==null)index=sites.length();
          sites.put(index,obj("id",key,"domain",domain,"mode",mode));byHost.put(domain,index);
        }
        d.put("rules",sites);break;
      }
      case "deleteRule":d.put("rules",remove(d.getJSONArray("rules"),Collections.singleton(p.getString("id"))));break;
      case "settings":{JSONObject settings=copy(d.getJSONObject("settings"));if(p.has("localPort")){int port=p.getInt("localPort");if(p.getDouble("localPort")!=port||port<1024||port>65535)throw new Exception("端口须为 1024～65535 的整数");settings.put("localPort",port);}if(p.has("language")){String lang=p.getString("language");if(!Arrays.asList("zh-CN","zh-TW","en").contains(lang))throw new Exception("语言无效");settings.put("language",lang);}if(p.has("theme")){String t=p.getString("theme");if(!Arrays.asList("light","dark","system").contains(t))throw new Exception("主题无效");settings.put("theme",t);}if(p.has("mode")){String m=p.getString("mode");if(!Arrays.asList("smart","global","direct").contains(m))throw new Exception("模式无效");settings.put("mode",m);}d.put("settings",settings);save(p.has("mode")||p.has("localPort"));return state();}
      default:throw new Exception("未知操作");
    }
    save(true);return null;
  }
  @Override protected void onActivityResult(int request,int result,Intent data){super.onActivityResult(request,result,data);if(request==15){if(imageChooser!=null){imageChooser.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result,data));imageChooser=null;}return;}if(request==11){if(result==RESULT_OK)launchService(TunnelService.START);else notice("VPN 授权未完成");}if(request==12&&result==RESULT_OK&&data!=null){android.net.Uri uri=data.getData();worker.execute(()->{try(InputStream in=getContentResolver().openInputStream(uri)){ensureIdle();JSONObject r=addText(Store.get(this),read(in),"本地文件",null);save(true);notice("已导入 "+r.getInt("count")+" 个节点");push();}catch(Exception e){notice(TunnelService.safeError(e));}});}}
  @Override public void onConfigurationChanged(Configuration c){super.onConfigurationChanged(c);push();}
  @Override protected void onResume(){super.onResume();foreground=true;web.onResume();web.resumeTimers();web.post(()->{if(!ready||!foreground)return;web.evaluateJavascript("window.zyxResume && window.zyxResume()",null);while(!deferredReplies.isEmpty())web.evaluateJavascript(deferredReplies.removeFirst(),null);if(deferredNotice!=null){String message=deferredNotice;deferredNotice=null;notice(message);}web.requestLayout();web.invalidate();push();});}
  @Override protected void onPause(){foreground=false;if(ready)web.evaluateJavascript("window.zyxSuspend && window.zyxSuspend()",null);web.onPause();super.onPause();}
  @Override public void onBackPressed(){if(ready)web.evaluateJavascript("window.goBack()",null);else super.onBackPressed();}
  @Override protected void onDestroy(){foreground=false;ready=false;deferredReplies.clear();if(cameraRequest!=null)cameraRequest.deny();if(imageChooser!=null)imageChooser.onReceiveValue(null);unregisterReceiver(receiver);worker.shutdown();testWorker.shutdownNow();web.removeJavascriptInterface("Native");web.destroy();super.onDestroy();}
}
