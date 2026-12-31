package app.ziyouxing.blueglass;
import android.content.Context;
import android.security.keystore.*;
import android.util.AtomicFile;
import org.json.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import javax.crypto.*;
import javax.crypto.spec.GCMParameterSpec;
import static app.ziyouxing.blueglass.Json.*;

public final class Store {
  private static JSONObject data;
  private static SecretKey key()throws Exception{KeyStore ks=KeyStore.getInstance("AndroidKeyStore");ks.load(null);String alias="ziyouxing-profiles-v1";if(!ks.containsAlias(alias)){KeyGenerator gen=KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES,"AndroidKeyStore");gen.init(new KeyGenParameterSpec.Builder(alias,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT).setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());return gen.generateKey();}return ((KeyStore.SecretKeyEntry)ks.getEntry(alias,null)).getSecretKey();}
  public static synchronized JSONObject get(Context c)throws Exception{
    if(data!=null)return data;AtomicFile file=new AtomicFile(new File(c.getFilesDir(),"profiles.enc"));
    if(!file.getBaseFile().exists()){data=obj("nodes",new JSONArray(),"apps",new JSONArray(),"rules",new JSONArray(),"subscriptions",new JSONArray(),"selected","","settings",obj("theme","light","mode","smart"));return data;}
    byte[] raw=file.readFully();if(raw.length<14)throw new Exception("本地资料损坏");int len=raw[0]&255;Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");cipher.init(Cipher.DECRYPT_MODE,key(),new GCMParameterSpec(128,raw,1,len));data=new JSONObject(new String(cipher.doFinal(raw,1+len,raw.length-1-len),StandardCharsets.UTF_8));return data;
  }
  public static synchronized JSONObject snapshot(Context c)throws Exception{return copy(get(c));}
  public static synchronized void save(Context c)throws Exception{
    Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");cipher.init(Cipher.ENCRYPT_MODE,key());byte[] iv=cipher.getIV(),body=cipher.doFinal(get(c).toString().getBytes(StandardCharsets.UTF_8));AtomicFile file=new AtomicFile(new File(c.getFilesDir(),"profiles.enc"));FileOutputStream out=null;
    try{out=file.startWrite();out.write(iv.length);out.write(iv);out.write(body);file.finishWrite(out);}catch(Exception e){if(out!=null)file.failWrite(out);throw e;}
  }
  public static synchronized JSONObject publicState(Context c)throws Exception{
    JSONObject d=get(c),out=obj("selected",d.optString("selected"),"settings",copy(d.getJSONObject("settings")),"apps",new JSONArray(d.getJSONArray("apps").toString()),"rules",new JSONArray(d.getJSONArray("rules").toString()),"version",c.getPackageManager().getPackageInfo(c.getPackageName(),0).versionName,"runtime",TunnelService.status());JSONArray nodes=new JSONArray(),subs=new JSONArray();
    for(int i=0;i<d.getJSONArray("nodes").length();i++){JSONObject n=d.getJSONArray("nodes").getJSONObject(i);nodes.put(obj("id",n.getString("id"),"name",n.getString("name"),"source",n.optString("source"),"lastDelay",n.has("lastDelay")?n.get("lastDelay"):JSONObject.NULL,"lastDelayAt",n.optLong("lastDelayAt"),"lastDelayError",n.optString("lastDelayError"),"bridgeable",NodeBridge.bridgeable(n),"bridgeNodeId",n.optString("bridgeNodeId"),"preference",n.optString("preference","auto"),"type",n.has("mihomo")?n.getJSONObject("mihomo").optString("type"):n.getJSONObject("xray").optString("protocol"),"mihomo",n.has("mihomo"),"singbox",SingBox.supports(n),"xray",Profiles.canXray(n)));}
    JSONArray ss=d.getJSONArray("subscriptions");for(int i=0;i<ss.length();i++){JSONObject s=ss.getJSONObject(i);int count=0;for(int j=0;j<d.getJSONArray("nodes").length();j++)if(d.getJSONArray("nodes").getJSONObject(j).optString("subscriptionId").equals(s.getString("id")))count++;subs.put(obj("id",s.getString("id"),"name",s.getString("name"),"count",count,"updatedAt",s.optLong("updatedAt")));}
    JSONArray groups=Groups.list(d);java.util.Set<String> validGroups=new java.util.HashSet<>();for(int i=0;i<groups.length();i++)validGroups.add(groups.getJSONObject(i).getString("id"));for(int i=0;i<nodes.length();i++){String group=Groups.effective(d.getJSONArray("nodes").getJSONObject(i));nodes.getJSONObject(i).put("groupId",validGroups.contains(group)?group:"");}
    return out.put("nodes",nodes).put("subscriptions",subs).put("groups",groups).put("expandedGroups",d.has("expandedGroups")?d.getJSONArray("expandedGroups"):JSONObject.NULL);
  }
}
