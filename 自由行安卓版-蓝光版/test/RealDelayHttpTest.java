package app.ziyouxing.blueglass;
import java.io.*;import java.net.*;import java.nio.charset.StandardCharsets;import java.util.concurrent.*;import java.util.concurrent.atomic.*;
public final class RealDelayHttpTest {
 public static void main(String[] args)throws Exception{
  ServerSocket server=new ServerSocket(0,8,InetAddress.getByName("127.0.0.1"));AtomicInteger connects=new AtomicInteger(),requests=new AtomicInteger();java.util.Set<Socket> sockets=ConcurrentHashMap.newKeySet();
  Thread accept=new Thread(()->{try{while(!server.isClosed()){Socket socket=server.accept();sockets.add(socket);connects.incrementAndGet();Thread handler=new Thread(()->{try{socket.setSoTimeout(4000);InputStream in=socket.getInputStream();OutputStream out=socket.getOutputStream();if(in.read()!=5)throw new IOException("SOCKS version");in.readNBytes(in.read());out.write(new byte[]{5,0});out.flush();byte[] head=in.readNBytes(4);int type=head[3]&255;in.readNBytes(type==1?4:type==4?16:in.read());in.readNBytes(2);out.write(new byte[]{5,0,0,1,127,0,0,1,0,0});out.flush();BufferedReader reader=new BufferedReader(new InputStreamReader(in,StandardCharsets.US_ASCII));for(String line;(line=reader.readLine())!=null;){if(!line.startsWith("GET "))throw new IOException("Request method");while(!(line=reader.readLine()).isEmpty()){}requests.incrementAndGet();out.write("HTTP/1.1 204 No Content\r\nConnection: keep-alive\r\n\r\n".getBytes(StandardCharsets.US_ASCII));out.flush();}}catch(Exception ignored){}finally{try{socket.close();}catch(Exception ignored){}sockets.remove(socket);}});handler.setDaemon(true);handler.start();}}catch(IOException ignored){}});accept.setDaemon(true);accept.start();
  try{
   long result=DelaySampling.bestOfTwo(()->RealDelayHttp.measure(server.getLocalPort(),"http://127.0.0.1:12345/204"));
   if(result<1||requests.get()!=2||connects.get()!=1)throw new AssertionError("Two samples must reuse one proxy connection: "+requests+" requests, "+connects+" connections");
   System.out.println("Android delay HTTP samples reuse one SOCKS connection; full response consumption passed");
  }finally{server.close();for(Socket s:sockets)s.close();}
 }
}
