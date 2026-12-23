package org.alltagshub.connect;

import java.io.IOException;
import java.net.URI;
import java.util.concurrent.TimeUnit;
import okhttp3.MediaType;
import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.RequestBody;
import okhttp3.Response;
import okhttp3.ResponseBody;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Token requests to the household's own server. TLS only, no cookies, no cache, no redirects. */
final class HaAuth {
    static final int LIMIT=1<<20;
    static final class Grant {
        final String access,refresh;final long seconds;
        Grant(String access,String refresh,long seconds){this.access=access;this.refresh=refresh;this.seconds=seconds;}
    }
    private static final MediaType FORM=MediaType.get("application/x-www-form-urlencoded");
    private final OkHttpClient http;
    HaAuth(OkHttpClient http){this.http=http;}
    static OkHttpClient client(){
        return new OkHttpClient.Builder().followRedirects(false).followSslRedirects(false).retryOnConnectionFailure(true)
            .connectTimeout(12,TimeUnit.SECONDS).readTimeout(20,TimeUnit.SECONDS).writeTimeout(20,TimeUnit.SECONDS)
            .pingInterval(30,TimeUnit.SECONDS).build();
    }
    private static String text(Response response)throws IOException{
        ResponseBody body=response.body();
        if(body==null)return "";
        // Bounded: a wrong server must not fill the memory.
        try(java.io.InputStream in=body.byteStream()){return new String(DraftContent.read(in,LIMIT),java.nio.charset.StandardCharsets.UTF_8);}
    }
    private static JSONObject json(String text)throws IOException{
        try{return new JSONObject(text);}catch(JSONException e){throw new IOException("Unexpected answer");}
    }
    private Response send(HaTokenRequest request)throws IOException{
        return http.newCall(new Request.Builder().url(request.endpoint().toASCIIString()).header("Cache-Control","no-store")
            .post(RequestBody.create(request.body().getBytes(java.nio.charset.StandardCharsets.US_ASCII),FORM)).build()).execute();
    }
    Grant grant(HaTokenRequest request)throws IOException,HaError{
        try(Response response=send(request)){
            String text=text(response);
            if(response.code()==400||response.code()==403){
                // Only an answer that names the reason ends the session. Anything else may be a proxy.
                String code=json(text).optString("error");
                if("invalid_grant".equals(code)||"access_denied".equals(code))throw new HaError("invalid_grant");
                throw new IOException("Token request refused");
            }
            if(!response.isSuccessful())throw new IOException("Token request failed");
            JSONObject value=json(text);
            String access=value.optString("access_token");
            long seconds=value.optLong("expires_in",0);
            if(access.isEmpty()||seconds<1||seconds>86400)throw new IOException("Unexpected answer");
            return new Grant(access,value.optString("refresh_token"),seconds);
        }
    }
    void revoke(HaTokenRequest request)throws IOException{
        try(Response response=send(request)){if(!response.isSuccessful())throw new IOException("Revoke failed");}
    }
    /** Result of looking at an address before anybody types a password into it. */
    enum Check { READY, NOT_HOME_ASSISTANT, MOVED, CERTIFICATE, UNREACHABLE }
    Check check(URI server){
        String url=Endpoint.origin(server.toASCIIString()).resolve("/auth/providers").toASCIIString()
            +"?client_id="+enc(Endpoint.client(server))+"&redirect_uri="+enc(Endpoint.callback(server));
        try(Response response=http.newCall(new Request.Builder().url(url).build()).execute()){
            if(response.isRedirect())return Check.MOVED;
            if(!response.isSuccessful())return Check.NOT_HOME_ASSISTANT;
            String text=text(response);
            try{
                // Older servers answer with the bare list.
                JSONArray providers=text.trim().startsWith("[")?new JSONArray(text):new JSONObject(text).getJSONArray("providers");
                return providers.length()>0?Check.READY:Check.NOT_HOME_ASSISTANT;
            }catch(JSONException e){return Check.NOT_HOME_ASSISTANT;}
        }catch(javax.net.ssl.SSLException e){return Check.CERTIFICATE;
        }catch(IOException|RuntimeException e){return Check.UNREACHABLE;}
    }
    private static String enc(URI value){
        try{return java.net.URLEncoder.encode(value.toASCIIString(),"UTF-8");}
        catch(java.io.UnsupportedEncodingException e){throw new AssertionError(e);}
    }
}
