package app.ziyouxing.blueglass;
import java.net.*;import java.nio.charset.StandardCharsets;import java.util.*;import java.util.regex.*;
public final class SubscriptionName {
  public static String clean(String text){String value=text==null?"":text.replaceAll("[\\r\\n\\x00-\\x1f]"," ").replaceAll("(?i)\\.(yaml|yml|json|txt)$","").trim();return value.substring(0,Math.min(80,value.length()));}
  public static String decode(String text){try{return URLDecoder.decode(text,"UTF-8");}catch(Exception e){return text;}}
  public static String[] from(String title,String disposition,String url)throws Exception{
    if(title==null)title="";if(title.regionMatches(true,0,"base64:",0,7)){try{title=new String(Base64.getDecoder().decode(title.substring(7)),StandardCharsets.UTF_8);}catch(Exception e){title="";}}if(title.contains("%"))title=decode(title);title=clean(title);if(!title.isEmpty())return new String[]{title,"true"};
    if(disposition!=null){String[] patterns={"(?i)filename\\*\\s*=\\s*UTF-8''([^;]+)","(?i)filename\\s*=\\s*\"([^\"]+)\"","(?i)filename\\s*=\\s*([^;]+)"};for(String pattern:patterns){Matcher m=Pattern.compile(pattern).matcher(disposition);if(m.find()){String name=clean(decode(m.group(1)));if(!name.isEmpty()&&!name.matches("(?i)(config|clash|subscription|sub|download|profile)"))return new String[]{name,"true"};}}}
    URI u=new URI(url);Map<String,String> q=Profiles.query(u);String name=clean(q.getOrDefault("name",q.getOrDefault("remarks","")));return new String[]{name.isEmpty()?u.getHost():name,name.isEmpty()?"false":"true"};
  }
}
