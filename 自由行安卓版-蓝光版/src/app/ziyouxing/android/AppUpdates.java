package app.ziyouxing.blueglass;

import android.app.Activity;
import android.content.*;
import android.content.pm.*;
import android.net.*;
import android.provider.Settings;
import android.util.Base64;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.security.spec.X509EncodedKeySpec;
import java.util.Arrays;
import java.util.concurrent.Executors;
import org.json.JSONObject;

/** All downloads stay in private storage. The UI can only request named operations. */
final class AppUpdates {
  static final String AUTHORITY="app.ziyouxing.blueglass.update";
  private static final String API="https://api.github.com/repos/JecJ/ziyouxing/releases/latest";
  private static final String BASE="https://github.com/JecJ/ziyouxing/releases/download/";
  private static final String KEY="MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEAw1NnT5eds6f7Yw7UWNpF8xV5VVJUlk77DY/ePTe7aaKyLM8yGlI7xAaLQZ4Vdn0UXvW4DvduY4BwyDYn+nORyancPsaDdoY3zKvFBqiYkQE3o02NZD4wmWxPSGhJLG/ldbIgGhebQ/c8W2+lL9QeTQmfE5KFZUQSQqaEGMJ9eUfn4VXeROuWiD2XQylxjeRMg4yYb/D1bHVqVMrItJRAO+gIXzK5xXBvfh0lBmfeYR+t4JMJoLYnWoRl8r/G0bm8Bg6ecKzmuB41sXBxF05oaFvIWR8VYdvgermOU4Z+RyDi8BvFFxyAmwB1O9d7dOKWjXRlN5dT+yl6ZK41dUHY7jva6PJOi/xYPIYV8lcUUGDEWJP0sFhyuZMP+0TkiPC6W7dYsJnr6ACTcTUk5tZtuImk5PKsOvUZS9EaTda6dnHR7/grLYDMd0GEIRL2Zf9tPNHuh0BOhfjjWCPW6MBs+s9DcYZkEFvJleULxL4QEdIzQri12/YkWPyhK2z/COhxAgMBAAE=";
  private static final AppUpdates INSTANCE=new AppUpdates();
  private final java.util.concurrent.ExecutorService io=Executors.newSingleThreadExecutor();
  private volatile HttpURLConnection active;
  private volatile boolean cancelled;
  private volatile long received;
  private String phase="idle",error="",notes="",version="",url="",sha="";
  private long size,code;
  private boolean wifiOnly;
  static File apk(Context c){return new File(c.getCacheDir(),"zyx-update.apk");}
  private File partial(Context c){return new File(c.getCacheDir(),"zyx-"+sha+".part");}
  static JSONObject handle(Activity activity,JSONObject payload)throws Exception{
    return INSTANCE.action(activity,payload);
  }
  private synchronized JSONObject action(Activity activity,JSONObject p)throws Exception{
    String cmd=p.optString("cmd");
    Context c=activity.getApplicationContext();
    boolean busy=phase.equals("checking")||phase.equals("downloading")||phase.equals("installing");
    if(cmd.equals("cancel")&&phase.equals("downloading")){
      cancelled=true;
      HttpURLConnection request=active;
      if(request!=null)new Thread(request::disconnect).start();
    }else if(!busy){
      if(cmd.equals("check")){
        version="";notes="";received=size=0;error="";phase="checking";
        io.execute(()->run(c,"check",null));
      }else if(cmd.equals("download")&&!version.isEmpty()&&!phase.equals("ready")){
        wifiOnly=p.optBoolean("wifi",true);cancelled=false;error="";phase="downloading";
        io.execute(()->run(c,"download",null));
      }else if(cmd.equals("install")&&phase.equals("ready")){
        phase="installing";error="";
        io.execute(()->run(c,"install",activity));
      }
    }
    return new JSONObject().put("phase",phase).put("error",error).put("notes",notes)
      .put("version",version).put("size",size).put("received",received);
  }
  private synchronized void finish(String next,String message){phase=next;error=message;}
  private void run(Context c,String cmd,Activity activity){
    try{
      if(cmd.equals("check"))check(c);
      else if(cmd.equals("download"))download(c);
      else{
        validate(c,apk(c));
        activity.runOnUiThread(()->install(activity));
      }
    }catch(Exception e){
      if(cmd.equals("download")&&cancelled)finish("available","");
      else if(e instanceof WifiRequired)finish("available","wifi");
      else finish("error",e instanceof GeneralSecurityException?"verify":cmd);
    }
  }
  private void install(Activity a){
    if(a.isFinishing()||a.isDestroyed()||!a.hasWindowFocus()){finish("ready","");return;}
    try{
      if(!a.getPackageManager().canRequestPackageInstalls()){
        a.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,Uri.parse("package:"+a.getPackageName())));
        finish("ready","permission");
        return;
      }
      Uri uri=Uri.parse("content://"+AUTHORITY+"/update.apk");
      Intent intent=new Intent(Intent.ACTION_VIEW).setDataAndType(uri,"application/vnd.android.package-archive")
        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
      a.startActivity(intent);
      finish("ready","");
    }catch(Exception e){finish("ready","install");}
  }
  private static class WifiRequired extends IOException {}
  private void network(Context c)throws IOException{
    if(cancelled)throw new InterruptedIOException();
    if(!wifiOnly)return;
    ConnectivityManager cm=c.getSystemService(ConnectivityManager.class);
    NetworkCapabilities n=cm.getNetworkCapabilities(cm.getActiveNetwork());
    if(n==null||!n.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)||n.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR))
      throw new WifiRequired();
  }
  private HttpURLConnection open(String address,long offset,Context download)throws Exception{
    URL target=new URL(address);
    for(int i=0;i<6;i++){
      if(download!=null)network(download);
      if(!target.getProtocol().equals("https")||target.getUserInfo()!=null||target.getPort()!=-1&&target.getPort()!=443||
        !Arrays.asList("api.github.com","github.com","release-assets.githubusercontent.com","objects.githubusercontent.com").contains(target.getHost()))
        throw new GeneralSecurityException();
      HttpURLConnection h=(HttpURLConnection)target.openConnection();
      h.setInstanceFollowRedirects(false);h.setUseCaches(false);
      h.setConnectTimeout(15000);h.setReadTimeout(30000);
      h.setRequestProperty("User-Agent","Ziyouxing-Update");h.setRequestProperty("Accept-Encoding","identity");
      if(offset>0)h.setRequestProperty("Range","bytes="+offset+"-");
      active=h;
      try{
        int status=h.getResponseCode();
        if(status==200||status==206)return h;
        if(status<300||status>=400||h.getHeaderField("Location")==null)throw new IOException();
        target=new URL(target,h.getHeaderField("Location"));
      }catch(Exception e){h.disconnect();throw e;}
      h.disconnect();
    }
    throw new IOException();
  }
  private JSONObject json(String address)throws Exception{
    HttpURLConnection h=open(address,0,null);
    try(InputStream in=h.getInputStream();ByteArrayOutputStream buffer=new ByteArrayOutputStream()){
      byte[] block=new byte[8192];int n;
      while((n=in.read(block))!=-1){
        if(buffer.size()+n>524288)throw new IOException();
        buffer.write(block,0,n);
      }
      return new JSONObject(buffer.toString("UTF-8"));
    }finally{h.disconnect();active=null;}
  }
  private void check(Context c)throws Exception{
    JSONObject latest=json(API);
    String tag=latest.getString("tag_name");
    if(latest.optBoolean("draft")||latest.optBoolean("prerelease")||!tag.matches("build-[0-9]{8}\\.[0-9]+"))throw new IOException();
    if(tag.equals("build-20261231.1")){finish("current","");return;}
    JSONObject envelope=json(BASE+tag+"/updates.json");
    byte[] bytes=Base64.decode(envelope.getString("data"),Base64.DEFAULT);
    java.security.Signature verifier=java.security.Signature.getInstance("SHA256withRSA");
    verifier.initVerify(KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(Base64.decode(KEY,Base64.DEFAULT))));
    verifier.update(bytes);
    if(!verifier.verify(Base64.decode(envelope.getString("signature"),Base64.DEFAULT)))throw new GeneralSecurityException();
    JSONObject doc=new JSONObject(new String(bytes,StandardCharsets.UTF_8));
    String abi="arm64-v8a".equals(android.os.Build.SUPPORTED_ABIS[0])?"arm64-v8a":"universal";
    JSONObject f=doc.getJSONObject("files").getJSONObject("android-"+abi);
    String name=f.getString("name"),v=f.getString("version"),digest=f.getString("sha256"),changes=doc.getString("notes");
    long length=f.getLong("size"),next=f.getLong("code");
    if(doc.getInt("schema")!=1||!tag.equals(doc.getString("tag"))||changes.length()>4000||
      !v.matches("[0-9]{1,6}\\.[0-9]{1,6}\\.[0-9]{1,6}")||!name.equals("Ziyouxing-Blueglass-Android-"+v+"-"+abi+".apk")||
      !digest.matches("[a-f0-9]{64}")||length<1024||length>536870912||next<=0)throw new GeneralSecurityException();
    if(next<=c.getPackageManager().getPackageInfo(c.getPackageName(),0).getLongVersionCode()){
      finish("current","");return;
    }
    boolean ready=apk(c).length()==length&&digest.equals(hash(apk(c)));
    synchronized(this){
      sha=digest;version=v;notes=changes;size=length;code=next;url=BASE+tag+"/"+name;
      received=partial(c).length();finish(ready?"ready":"available","");
    }
  }
  private static String hash(File f)throws Exception{
    MessageDigest digest=MessageDigest.getInstance("SHA-256");
    try(InputStream in=new FileInputStream(f)){
      byte[] buf=new byte[65536];int n;
      while((n=in.read(buf))!=-1)digest.update(buf,0,n);
    }
    StringBuilder s=new StringBuilder();
    for(byte b:digest.digest())s.append(String.format(java.util.Locale.ROOT,"%02x",b&255));
    return s.toString();
  }
  private void validate(Context c,File f)throws Exception{
    if(f.length()!=size||!sha.equals(hash(f)))throw new GeneralSecurityException();
    PackageManager pm=c.getPackageManager();
    PackageInfo now=pm.getPackageInfo(c.getPackageName(),PackageManager.GET_SIGNING_CERTIFICATES);
    PackageInfo next=pm.getPackageArchiveInfo(f.getAbsolutePath(),PackageManager.GET_SIGNING_CERTIFICATES);
    if(next==null||next.signingInfo==null||!now.packageName.equals(next.packageName)||!version.equals(next.versionName)||
       next.getLongVersionCode()!=code||code<=now.getLongVersionCode()||
       !Arrays.equals(now.signingInfo.getApkContentsSigners(),next.signingInfo.getApkContentsSigners()))throw new GeneralSecurityException();
  }
  private void download(Context c)throws Exception{
    File file=partial(c);
    if(file.length()>size&&!file.delete())throw new IOException();
    received=file.length();
    if(received<size){
      HttpURLConnection h=open(url,received,c);
      try{
        if(h.getResponseCode()==200)received=0;
        else if(!("bytes "+received+"-"+(size-1)+"/"+size).equals(h.getHeaderField("Content-Range")))throw new IOException();
        try(InputStream in=h.getInputStream();OutputStream out=new FileOutputStream(file,received>0)){
          byte[] buf=new byte[65536];long checkAt=0;int n;
          while((n=in.read(buf))!=-1){
            if(cancelled)throw new InterruptedIOException();
            if(android.os.SystemClock.elapsedRealtime()>=checkAt){
              network(c);checkAt=android.os.SystemClock.elapsedRealtime()+500;
            }
            if(received+n>size)throw new IOException();
            out.write(buf,0,n);received+=n;
          }
        }
      }finally{h.disconnect();active=null;}
    }
    if(received!=size)throw new IOException();
    if(!sha.equals(hash(file))){file.delete();received=0;throw new GeneralSecurityException();}
    if(cancelled){finish("available","");return;}
    if(!file.renameTo(apk(c)))throw new IOException();
    try{validate(c,apk(c));}catch(Exception e){apk(c).delete();throw e;}
    finish("ready","");
  }
}
