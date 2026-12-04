package app.ziyouxing.qrtest;
import android.app.*;import android.content.*;import android.os.*;import android.webkit.*;import android.view.*;import android.util.Base64;import org.json.*;import java.io.*;import java.util.concurrent.*;
public final class QrProbe extends Instrumentation {
 private WebView web;
 public void onCreate(Bundle args){super.onCreate(args);start();}
 private WebView find(View v){if(v instanceof WebView)return (WebView)v;if(v instanceof ViewGroup){ViewGroup g=(ViewGroup)v;for(int i=0;i<g.getChildCount();i++){WebView w=find(g.getChildAt(i));if(w!=null)return w;}}return null;}
 private String js(String script)throws Exception{CountDownLatch done=new CountDownLatch(1);String[] result={null};runOnMainSync(()->web.evaluateJavascript(script,value->{result[0]=value;done.countDown();}));if(!done.await(15,TimeUnit.SECONDS))throw new Exception("JavaScript timed out");return result[0];}
 private JSONObject camera()throws Exception{return new JSONObject((String)new JSONTokener(js("JSON.stringify((function(){var d=document.querySelector('.qr-dialog'),v=d&&d.querySelector('video');return {phase:d?d.getAttribute('data-camera'):'closed',width:v?v.videoWidth:0,height:v?v.videoHeight:0,label:v&&v.srcObject?v.srcObject.getVideoTracks()[0].label:'',status:d?d.querySelector('.qr-status').textContent:''}})())")).nextValue());}
 @Override public void finish(int code,Bundle result){try{JSONObject report=new JSONObject();for(String k:result.keySet())report.put(k,result.get(k));report.put("resultCode",code);try(FileOutputStream out=new FileOutputStream(new File(getTargetContext().getFilesDir(),"qr-probe-result.json"))){out.write(report.toString().getBytes("UTF-8"));}}catch(Exception ignored){}super.finish(code,result);}
 public void onStart(){Bundle result=new Bundle();try{
  Activity activity=startActivitySync(new Intent().setClassName(getTargetContext().getPackageName(),"app.ziyouxing.blueglass.MainActivity").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
  runOnMainSync(()->web=find(activity.getWindow().getDecorView()));if(web==null)throw new Exception("No WebView");
  for(int i=0;i<30;i++){if("true".equals(js("typeof window.ZyxQr === 'object'")))break;Thread.sleep(300);}
  js("Object.defineProperty(window,'BarcodeDetector',{configurable:true,get:function(){throw Error('Native barcode provider must remain unused')}})");
  ByteArrayOutputStream image=new ByteArrayOutputStream();try(InputStream in=getContext().getAssets().open("fixture.png")){byte[] b=new byte[4096];for(int n;(n=in.read(b))>0;)image.write(b,0,n);}
  String b64=Base64.encodeToString(image.toByteArray(),Base64.NO_WRAP);
  js("window.__qrProbe=null;(async function(){try{var b=atob('"+b64+"'),a=new Uint8Array(b.length);for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);var r=await ZyxQr.decodeImageFile(new File([a],'fixture.png',{type:'image/png'}));window.__qrProbe={ok:r.kind==='node'&&r.value.indexOf('example.test:443')>=0,kind:r.kind};}catch(e){window.__qrProbe={ok:false,error:String(e)}}})();true");
  JSONObject decoded=null;for(int i=0;i<60;i++){String value=js("JSON.stringify(window.__qrProbe)");Object parsed=new JSONTokener(value).nextValue();if(parsed instanceof String&&!parsed.equals("null")){decoded=new JSONObject((String)parsed);break;}Thread.sleep(300);}
  if(decoded==null||!decoded.optBoolean("ok"))throw new Exception("Offline image decode failed: "+decoded);result.putString("image",decoded.toString());
  js("window.__videoInputs=[];navigator.mediaDevices.enumerateDevices().then(function(ds){window.__videoInputs=ds.filter(function(d){return d.kind==='videoinput'}).map(function(d){return d.label})});true");Thread.sleep(300);result.putString("cameraLabels",js("JSON.stringify(window.__videoInputs)"));
  result.putString("nativeCameraHints",js("typeof Native.cameraHints==='function'?Native.cameraHints():'missing'"));
  js("ZyxQr.open({onResult:function(r){window.__cameraFound=r.kind}});true");JSONObject state=null;
  for(int i=0;i<50;i++){state=camera();if(state.optString("phase").equals("running")||state.optString("phase").equals("error"))break;Thread.sleep(250);}
  result.putString("camera",state.toString());
  if(!state.optString("phase").equals("running"))throw new Exception("Camera not running: "+state);
  Thread.sleep(3500);state=camera();result.putString("cameraStable",state.toString());js("window.__afterCameras=[];navigator.mediaDevices.enumerateDevices().then(function(ds){window.__afterCameras=ds.filter(function(d){return d.kind==='videoinput'}).map(function(d){return d.label})});true");Thread.sleep(250);result.putString("postPermissionLabels",js("JSON.stringify(window.__afterCameras)"));
  if(!state.optString("phase").equals("running")||state.optInt("width")<320||state.optInt("height")<240)throw new Exception("Camera unstable: "+state);
  js("ZyxQr.pause();true");if(!camera().optString("phase").equals("paused"))throw new Exception("Pause failed");
  js("ZyxQr.resume();true");for(int i=0;i<40;i++){state=camera();if(state.optString("phase").equals("running"))break;Thread.sleep(250);}
  Thread.sleep(2500);state=camera();result.putString("cameraResumed",state.toString());if(!state.optString("phase").equals("running")||state.optInt("width")<320||state.optInt("height")<240)throw new Exception("Resume failed: "+state);
  js("ZyxQr.stop();true");result.putString("lifecycle","pause/resume/close passed");finish(Activity.RESULT_OK,result);
 }catch(Throwable error){result.putString("failure",error.toString());try{js("ZyxQr.stop();true");}catch(Exception ignored){}finish(Activity.RESULT_CANCELED,result);}}
}
