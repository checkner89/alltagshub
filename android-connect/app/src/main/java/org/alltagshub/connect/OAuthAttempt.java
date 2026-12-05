package org.alltagshub.connect;

import java.net.URI;
import java.net.URLEncoder;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;

/** Pure protocol prototype; no network, callback handler or credential exchange. */
public final class OAuthAttempt {
    private final URI server, client, callback;
    private final String state, verifier, challenge;
    private final long started, expires;
    private boolean consumed;
    public OAuthAttempt(String server, String clientId, String redirect, long nowMillis) {
        this.server = Endpoint.origin(server);
        client = URI.create(clientId);
        callback = URI.create(redirect);
        if (!https(client) || !https(callback) || !sameOrigin(client,callback)
            || client.getRawQuery()!=null || callback.getRawQuery()!=null)
            throw new IllegalArgumentException("Unverified redirect");
        byte[] random=new byte[32]; new SecureRandom().nextBytes(random);
        state=Base64.getUrlEncoder().withoutPadding().encodeToString(random);
        new SecureRandom().nextBytes(random);
        verifier=Base64.getUrlEncoder().withoutPadding().encodeToString(random);
        try{challenge=Base64.getUrlEncoder().withoutPadding().encodeToString(MessageDigest.getInstance("SHA-256").digest(verifier.getBytes(StandardCharsets.US_ASCII)));}
        catch(java.security.NoSuchAlgorithmException e){throw new AssertionError(e);}
        java.util.Arrays.fill(random,(byte)0);
        if(nowMillis<0)throw new IllegalArgumentException("Invalid clock");
        started=nowMillis;
        expires=Math.addExact(nowMillis, 300000L);
    }
    private static boolean https(URI x){
        return "https".equalsIgnoreCase(x.getScheme()) && x.getHost()!=null && x.getRawUserInfo()==null
            && x.getRawFragment()==null && (x.getPort()==-1 || x.getPort()>0 && x.getPort()<=65535);
    }
    private static int port(URI x){return x.getPort()==-1?443:x.getPort();}
    private static boolean sameOrigin(URI a,URI b){
        return a.getScheme().equalsIgnoreCase(b.getScheme()) && a.getHost().equalsIgnoreCase(b.getHost()) && port(a)==port(b);
    }
    private static String enc(String x){try{return URLEncoder.encode(x,"UTF-8");}catch(java.io.UnsupportedEncodingException e){throw new AssertionError(e);}}
    private static String dec(String x){try{return URLDecoder.decode(x,"UTF-8");}catch(java.io.UnsupportedEncodingException e){throw new AssertionError(e);}}
    public synchronized URI authorizeUrl(){
        if(consumed)throw new IllegalStateException("Attempt consumed");
        return URI.create(server.resolve("/auth/authorize")+"?response_type=code&client_id="+enc(client.toASCIIString())
            +"&redirect_uri="+enc(callback.toASCIIString())+"&state="+enc(state)
            +"&code_challenge="+enc(challenge)+"&code_challenge_method=S256");
    }
    /** Internal request description; never sent until verified App Link and live HA acceptance. */
    public synchronized HaTokenRequest exchange(URI result,long nowMillis){
        return HaTokenRequest.exchange(server,client,consume(result,nowMillis),verifier);
    }
    public URI tokenEndpoint(){return server.resolve("/auth/token");}
    /** Cancel on account/server change or explicit logout; no later callback can succeed. */
    public synchronized void cancel(){consumed=true;}
    /** Consume exactly once. Never log the callback URI or returned code. */
    public synchronized String consume(URI result,long nowMillis){
        if(consumed)throw new IllegalStateException("Attempt consumed");
        if(nowMillis<started||nowMillis>=expires){consumed=true;throw new IllegalStateException("Attempt expired or invalid clock");}
        consumed=true;
        if(!https(result)||!sameOrigin(callback,result)||!java.util.Objects.equals(callback.getRawPath(),result.getRawPath())
            || result.getRawQuery()==null || result.getRawQuery().length()>8192)throw new IllegalArgumentException("Invalid callback");
        Map<String,String> values=new HashMap<>();
        for(String part:result.getRawQuery().split("&")){
            String[] pair=part.split("=",2);
            if(pair.length!=2 || pair[0].isEmpty())throw new IllegalArgumentException("Invalid query");
            String key=dec(pair[0]),value=dec(pair[1]);
            if(values.putIfAbsent(key,value)!=null)throw new IllegalArgumentException("Duplicate callback field");
        }
        String supplied=values.get("state"),code=values.get("code");
        if(supplied==null||!MessageDigest.isEqual(state.getBytes(StandardCharsets.UTF_8),supplied.getBytes(StandardCharsets.UTF_8))
            || values.containsKey("error")||code==null||code.trim().isEmpty()||code.length()>4096
            ||code.codePoints().anyMatch(Character::isISOControl))
            throw new IllegalArgumentException("Invalid authorization response");
        return code;
    }
}
