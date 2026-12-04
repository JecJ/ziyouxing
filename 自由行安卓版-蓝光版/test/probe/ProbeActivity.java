package app.ziyouxing.probe;
import android.app.*;import android.os.*;import java.net.*;import java.io.*;import org.json.*;
public final class ProbeActivity extends Activity {
  protected void onCreate(Bundle b){super.onCreate(b);new Thread(()->{JSONObject r=new JSONObject();try{HttpURLConnection c=(HttpURLConnection)new URL("http://93.184.216.34:18881/ziyouxing-device-test").openConnection();c.setConnectTimeout(15000);c.setReadTimeout(15000);ByteArrayOutputStream out=new ByteArrayOutputStream();try(InputStream in=c.getInputStream()){byte[] buf=new byte[1024];for(int n;(n=in.read(buf))>=0;)out.write(buf,0,n);}r.put("ok",true);r.put("body",out.toString("UTF-8"));c.disconnect();}catch(Exception e){try{r.put("ok",false);r.put("error",e.toString());}catch(Exception ignored){}}try(FileOutputStream out=openFileOutput("result.json",MODE_PRIVATE)){out.write(r.toString().getBytes("UTF-8"));}catch(Exception ignored){}runOnUiThread(()->finish());}).start();}
}
