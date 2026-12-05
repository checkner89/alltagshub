package org.alltagshub.connect;

import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Objects;

/** HA OAuth request description. Transport is intentionally not enabled here. */
public final class HaTokenRequest {
    private final URI endpoint;
    private final String form;
    private HaTokenRequest(URI endpoint,String form){this.endpoint=endpoint;this.form=form;}
    public URI endpoint(){return endpoint;}
    // Only the future TLS POST transport may consume this body. Never log it.
    String body(){return form;}
    @Override public String toString(){return "HA OAuth request [redacted]";}
    private static String enc(String s){
        Objects.requireNonNull(s);
        if(s.isEmpty()||s.length()>16384||s.codePoints().anyMatch(Character::isISOControl))
            throw new IllegalArgumentException("Invalid OAuth field");
        try{return URLEncoder.encode(s,"UTF-8");}
        catch(java.io.UnsupportedEncodingException e){throw new AssertionError(e);}
    }
    private static URI server(URI s){return Endpoint.origin(s.toASCIIString());}
    private static String client(URI id){
        if(!"https".equalsIgnoreCase(id.getScheme())||id.getHost()==null||id.getRawUserInfo()!=null||
            id.getRawQuery()!=null||id.getRawFragment()!=null)throw new IllegalArgumentException("Invalid client");
        return enc(id.toASCIIString());
    }
    static HaTokenRequest exchange(URI origin,URI id,String code,String verifier){
        if(verifier==null||!verifier.matches("[A-Za-z0-9._~-]{43,128}"))throw new IllegalArgumentException("PKCE required");
        return new HaTokenRequest(server(origin).resolve("/auth/token"),"grant_type=authorization_code&client_id="+client(id)+"&code="+enc(code)+"&code_verifier="+enc(verifier));
    }
    static HaTokenRequest refresh(URI origin,URI id,String refresh){
        return new HaTokenRequest(server(origin).resolve("/auth/token"),"grant_type=refresh_token&client_id="+client(id)+"&refresh_token="+enc(refresh));
    }
    static HaTokenRequest revoke(URI origin,String refresh){
        return new HaTokenRequest(server(origin).resolve("/auth/revoke"),"token="+enc(refresh));
    }
}
