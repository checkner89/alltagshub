package org.alltagshub.connect;

import java.net.InetAddress;
import java.net.URI;
import java.net.URLDecoder;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicInteger;
import okhttp3.OkHttpClient;
import okhttp3.Response;
import okhttp3.WebSocket;
import okhttp3.WebSocketListener;
import okhttp3.mockwebserver.Dispatcher;
import okhttp3.mockwebserver.MockResponse;
import okhttp3.mockwebserver.MockWebServer;
import okhttp3.mockwebserver.RecordedRequest;
import okhttp3.tls.HandshakeCertificates;
import okhttp3.tls.HeldCertificate;
import org.json.JSONArray;
import org.json.JSONObject;
import static org.junit.Assert.*;

/** A made-up Home Assistant with Alltagshub, reachable over TLS and a real WebSocket. All names are fictional. */
final class FakeHome {
    static final String HOST="home.example.org";
    final Map<String,JSONObject> shopping=Collections.synchronizedMap(new LinkedHashMap<>());
    final Map<String,JSONObject> receipts=new HashMap<>();
    final List<JSONObject> rows=new CopyOnWriteArrayList<>(),overdue=new CopyOnWriteArrayList<>();
    final AtomicInteger changes=new AtomicInteger(),grants=new AtomicInteger();
    final MockWebServer server=new MockWebServer();
    final OkHttpClient http;
    final URI address;
    final String today;
    volatile String refusal="",socketRefusal="",validAccess="",verifier="",account="user-1";
    volatile boolean revoked,down;
    private final List<WebSocket> lines=new CopyOnWriteArrayList<>();

    FakeHome(String today)throws Exception{
        this.today=today;
        HeldCertificate held=new HeldCertificate.Builder().commonName(HOST).addSubjectAlternativeName(HOST).build();
        HandshakeCertificates serverSide=new HandshakeCertificates.Builder().heldCertificate(held).build(),clientSide=new HandshakeCertificates.Builder().addTrustedCertificate(held.certificate()).build();
        http=HaAuth.client().newBuilder().proxy(java.net.Proxy.NO_PROXY).dns(name->Collections.singletonList(InetAddress.getByName("127.0.0.1")))
            .sslSocketFactory(clientSide.sslSocketFactory(),clientSide.trustManager()).build();
        server.useHttps(serverSide.sslSocketFactory(),false);server.setDispatcher(dispatcher());server.start(InetAddress.getByName("127.0.0.1"),0);
        address=URI.create("https://"+HOST+":"+server.getPort());
        shop("milk","Milch","1 l","dairy",false);
        rows.add(task("bath:1","Bad putzen","alex","Alex Beispiel",today).put("task","bath").put("room_name","Badezimmer").put("minutes",30));
    }
    void shop(String id,String name,String quantity,String category,boolean done)throws Exception{
        shopping.put(id,new JSONObject().put("id",id).put("name",name).put("quantity",quantity).put("done",done).put("list_id","").put("category",category));
    }
    static JSONObject task(String id,String name,String person,String personName,String date)throws Exception{
        return new JSONObject().put("id",id).put("name",name).put("person",person).put("person_name",personName).put("date",date).put("done",false);
    }
    void stop()throws Exception{
        for(WebSocket line:lines)line.close(1001,null);
        http.dispatcher().cancelAll();server.shutdown();http.dispatcher().executorService().shutdown();
    }
    /** The way back from Home Assistant's sign-in page. */
    URI callback(OAuthAttempt attempt)throws Exception{
        return URI.create(Endpoint.callback(address)+"?code=once&state="+form(attempt.authorizeUrl().getRawQuery()).get("state")+"&storeToken=true");
    }
    OAuthAttempt attempt(long now){return new OAuthAttempt(address.toString(),Endpoint.client(address).toString(),Endpoint.callback(address).toString(),now);}
    void signIn(Household home,long now)throws Exception{OAuthAttempt attempt=attempt(now);home.signIn(attempt,address,callback(attempt));}

    static Map<String,String> form(String text)throws Exception{
        Map<String,String> out=new HashMap<>();for(String pair:text.split("&")){String[] p=pair.split("=",2);out.put(p[0],URLDecoder.decode(p[1],"UTF-8"));}return out;
    }
    private Dispatcher dispatcher(){
        return new Dispatcher(){
            @Override public MockResponse dispatch(RecordedRequest request){
                try{
                    if(down)return new MockResponse().setResponseCode(502);
                    String path=request.getPath();
                    if(path.startsWith("/auth/providers"))return new MockResponse().setBody("{\"providers\":[{\"type\":\"homeassistant\"}]}");
                    if(path.equals("/auth/revoke")){revoked=form(request.getBody().readUtf8()).get("token").equals("refresh-1");return new MockResponse();}
                    if(path.equals("/auth/token")){
                        Map<String,String> body=form(request.getBody().readUtf8());
                        assertEquals(address+"/",body.get("client_id"));
                        if(!refusal.isEmpty())return new MockResponse().setResponseCode(400).setBody("{\"error\":\""+refusal+"\"}");
                        if("authorization_code".equals(body.get("grant_type")))verifier=body.get("code_verifier");
                        validAccess="access-"+grants.incrementAndGet();
                        JSONObject answer=new JSONObject().put("access_token",validAccess).put("expires_in",1800).put("token_type","Bearer");
                        if("authorization_code".equals(body.get("grant_type")))answer.put("refresh_token","refresh-1");
                        return new MockResponse().setBody(answer.toString());
                    }
                    if(path.equals("/api/websocket"))return new MockResponse().withWebSocketUpgrade(new Home());
                    return new MockResponse().setResponseCode(404);
                }catch(Exception e){return new MockResponse().setResponseCode(500);}
            }
        };
    }
    JSONObject household()throws Exception{
        return new JSONObject().put("today",today).put("revision",3)
            .put("access",new JSONObject().put("role","member").put("restricted",false).put("person_id","alex").put("actions",new JSONArray().put("toggle").put("shopping_add").put("shopping_toggle")))
            .put("preferences",new JSONObject().put("shopping_enabled",true).put("meals_enabled",true).put("private_note","must not be stored"))
            .put("tasks",new JSONArray().put(new JSONObject().put("id","bath").put("name","Bad putzen")))
            .put("rows",new JSONArray(rows)).put("overdue",new JSONArray(overdue))
            .put("today_meals",new JSONObject().put("items",new JSONArray().put(new JSONObject().put("title","Pfannkuchen").put("slot","dinner"))))
            .put("shopping",new JSONArray(shopping.values())).put("shopping_lists",new JSONArray());
    }
    private final class Home extends WebSocketListener {
        private void error(WebSocket ws,int id,String code)throws Exception{ws.send(new JSONObject().put("id",id).put("type","result").put("success",false).put("error",new JSONObject().put("code",code)).toString());}
        @Override public void onClosing(WebSocket ws,int code,String reason){ws.close(code,null);}
        @Override public void onOpen(WebSocket ws,Response response){lines.add(ws);ws.send("{\"type\":\"auth_required\"}");}
        @Override public void onMessage(WebSocket ws,String text){
            try{
                JSONObject message=new JSONObject(text);int id=message.optInt("id");String type=message.getString("type");
                if("auth".equals(type)){ws.send(message.getString("access_token").equals(validAccess)?"{\"type\":\"auth_ok\"}":"{\"type\":\"auth_invalid\"}");return;}
                if(!socketRefusal.isEmpty()&&!type.startsWith("auth/")){error(ws,id,socketRefusal);return;}
                Object result=new JSONObject();JSONObject p=message.optJSONObject("payload");
                switch(type){
                    case "auth/current_user": result=new JSONObject().put("id",account).put("name","Alex Beispiel");break;
                    case "haushalt_planer/platform": break;
                    case "haushalt_planer/get": assertFalse(message.has("payload"));result=household();break;
                    case "haushalt_planer/change":
                        assertTrue(p.getString("request_id").matches("[a-f0-9]{32}"));
                        if(receipts.putIfAbsent(p.getString("request_id"),p)==null){
                            if("toggle".equals(p.getString("action"))){JSONObject row=null;for(JSONObject r:rows)if(r.getString("id").equals(p.getString("id")))row=r;if(row==null){error(ws,id,"invalid_input");return;}row.put("done",p.getBoolean("done"));}
                            else if("shopping_add".equals(p.getString("action"))){String key="new-"+shopping.size();shopping.put(key,new JSONObject().put("id",key).put("name",p.getString("name")).put("quantity",p.getString("quantity")).put("done",false).put("list_id","").put("category","other"));}
                            else{JSONObject row=shopping.get(p.getString("id"));if(row==null||!row.getString("name").equals(p.getJSONObject("offline_base").getString("name"))){error(ws,id,"conflict");return;}row.put("done",p.getBoolean("done"));}
                            changes.incrementAndGet();ws.send(new JSONObject().put("id",1).put("type","event").put("event",new JSONObject().put("refresh",true)).toString());
                        }
                        result=household();break;
                    default: error(ws,id,"unknown_command");return;
                }
                ws.send(new JSONObject().put("id",id).put("type","result").put("success",true).put("result",result).toString());
            }catch(Exception|AssertionError e){ws.close(1011,null);}
        }
    }
}
