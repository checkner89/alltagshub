package org.alltagshub.connect;

import java.io.Closeable;
import java.io.IOException;
import java.net.URI;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import java.util.concurrent.atomic.AtomicInteger;
import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.Response;
import okhttp3.WebSocket;
import okhttp3.WebSocketListener;
import org.json.JSONException;
import org.json.JSONObject;

/** One authenticated connection to Home Assistant. Calls block and belong on a worker thread. */
final class HaSocket extends WebSocketListener implements Closeable {
    interface Events {
        /** The household changed on the server. Content is never pushed, only this hint. */
        void changed();
        void closed();
    }
    static final long TIMEOUT=20_000L;
    private final Map<Integer,CompletableFuture<Object>> waiting=new ConcurrentHashMap<>();
    private final AtomicInteger ids=new AtomicInteger();
    private final CompletableFuture<Boolean> ready=new CompletableFuture<>();
    private final Events events;
    private String token;
    private WebSocket socket;
    private volatile boolean open;
    private volatile boolean ended;
    private HaSocket(String token,Events events){this.token=token;this.events=events;}

    static HaSocket connect(OkHttpClient http,URI server,String token,Events events)throws IOException,HaError{
        HaSocket self=new HaSocket(token,events);
        // OkHttp speaks wss through the https address of the same host.
        String url=Endpoint.webSocket(server.toASCIIString()).toASCIIString();
        self.socket=http.newWebSocket(new Request.Builder().url(url).build(),self);
        try{self.wait(self.ready);self.open=true;return self;}
        catch(IOException|HaError e){self.close();throw e;}
        finally{self.token=null;}
    }
    boolean isOpen(){return open&&!ended;}

    private <T> T wait(CompletableFuture<T> future)throws IOException,HaError{
        try{return future.get(TIMEOUT,TimeUnit.MILLISECONDS);}
        catch(TimeoutException e){throw new IOException("No answer");}
        catch(InterruptedException e){Thread.currentThread().interrupt();throw new IOException("Interrupted");}
        catch(ExecutionException e){
            if(e.getCause() instanceof HaError)throw (HaError)e.getCause();
            throw new IOException("Connection lost");
        }
    }
    /** Sends one command. {@code payload} may be null. */
    Object call(String type,JSONObject payload)throws IOException,HaError{
        if(!isOpen())throw new IOException("Not connected");
        int id=ids.incrementAndGet();
        CompletableFuture<Object> answer=new CompletableFuture<>();
        waiting.put(id,answer);
        try{
            JSONObject message=new JSONObject().put("id",id).put("type",type);
            if(payload!=null)message.put("payload",payload);
            if(ended||!socket.send(message.toString()))throw new IOException("Not connected");
            return wait(answer);
        }catch(JSONException e){throw new IllegalArgumentException(e);}
        finally{waiting.remove(id);}
    }
    JSONObject object(String type,JSONObject payload)throws IOException,HaError{
        Object value=call(type,payload);
        if(value instanceof JSONObject)return (JSONObject)value;
        throw new IOException("Unexpected answer");
    }

    @Override public void onMessage(WebSocket ws,String text){
        try{
            JSONObject message=new JSONObject(text);
            switch(message.optString("type")){
                case "auth_required":
                    String current=token;
                    if(current!=null)ws.send(new JSONObject().put("type","auth").put("access_token",current).toString());
                    break;
                case "auth_ok": ready.complete(true);break;
                case "auth_invalid": ready.completeExceptionally(new HaError("invalid_auth"));break;
                case "event": if(message.optJSONObject("event")!=null&&message.getJSONObject("event").optBoolean("refresh"))events.changed();break;
                case "result":
                    CompletableFuture<Object> answer=waiting.get(message.optInt("id"));
                    if(answer==null)break;
                    if(message.optBoolean("success"))answer.complete(message.opt("result"));
                    else{
                        JSONObject error=message.optJSONObject("error");
                        answer.completeExceptionally(new HaError(error==null?"unknown":error.optString("code","unknown")));
                    }
                    break;
                default: break;
            }
        }catch(JSONException e){end();}
    }
    @Override public void onClosing(WebSocket ws,int code,String reason){ws.close(1000,null);end();}
    @Override public void onClosed(WebSocket ws,int code,String reason){end();}
    @Override public void onFailure(WebSocket ws,Throwable t,Response response){end();}
    private void end(){
        synchronized(this){if(ended)return;ended=true;}
        IOException lost=new IOException("Connection lost");
        ready.completeExceptionally(lost);
        for(CompletableFuture<Object> answer:waiting.values())answer.completeExceptionally(lost);
        if(open)events.closed();
    }
    /** Ends quietly: closing on purpose is not a lost connection. */
    @Override public void close(){
        synchronized(this){if(ended)return;ended=true;}
        IOException lost=new IOException("Closed");
        ready.completeExceptionally(lost);
        for(CompletableFuture<Object> answer:waiting.values())answer.completeExceptionally(lost);
        if(socket!=null&&!socket.close(1000,null))socket.cancel();
    }
}
