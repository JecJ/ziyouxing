package app.ziyouxing.blueglass;
import android.content.Context;
import org.json.JSONObject;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.TimeUnit;

final class SingBoxProcess {
  static Process start(Context context, File dir, JSONObject config)throws Exception{
    File f=new File(dir,"sing-box.json");
    try(FileOutputStream out=new FileOutputStream(f)){out.write(config.toString().getBytes(StandardCharsets.UTF_8));}
    Process child=null;
    try{
      int port=config.getJSONArray("inbounds").getJSONObject(config.getJSONArray("inbounds").length()-1).getInt("listen_port");
      String exe=context.getApplicationInfo().nativeLibraryDir+"/libsingbox.so";
      child=new ProcessBuilder(exe,"run","-c",f.getAbsolutePath()).directory(dir)
        .redirectErrorStream(true).redirectOutput(new File("/dev/null")).start();
      for(int i=0;i<70;i++){
        if(!child.isAlive())throw new IOException("sing-box 启动失败，请检查节点配置");
        try(Socket s=new Socket()){
          s.connect(new InetSocketAddress("127.0.0.1",port),100);
          return child;
        }catch(IOException ignored){Thread.sleep(100);}
      }
      throw new IOException("sing-box 启动超时");
    }catch(Exception e){stop(child);throw e;}
    finally{f.delete();}
  }
  static void stop(Process p){
    if(p==null)return;
    p.destroy();
    try{if(!p.waitFor(2,TimeUnit.SECONDS))p.destroyForcibly();}
    catch(InterruptedException e){p.destroyForcibly();Thread.currentThread().interrupt();}
  }
}
