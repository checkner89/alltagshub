package org.alltagshub.connect;

import org.junit.Test;
import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;
import static org.junit.Assert.*;

public class NativeAuthContractTest {
    private static Map<String,String> params(String s)throws Exception{
        Map<String,String> out=new HashMap<>();
        for(String p:s.split("&")){String[] a=p.split("=",2);out.put(a[0],URLDecoder.decode(a[1],"UTF-8"));}
        return out;
    }
    @Test public void pkceMatchesAndExchangeIsSingleUse()throws Exception{
        OAuthAttempt attempt=new OAuthAttempt("https://ha.example.org","https://app.example.org/","https://app.example.org/callback",1000);
        Map<String,String> auth=params(attempt.authorizeUrl().getRawQuery());
        assertEquals("S256",auth.get("code_challenge_method"));
        URI callback=URI.create("https://app.example.org/callback?code=fixture&state="+auth.get("state"));
        HaTokenRequest post=attempt.exchange(callback,1100);
        Map<String,String> body=params(post.body());
        assertEquals("https://ha.example.org/auth/token",post.endpoint().toString());
        assertEquals(auth.get("code_challenge"),Base64.getUrlEncoder().withoutPadding().encodeToString(MessageDigest.getInstance("SHA-256").digest(body.get("code_verifier").getBytes(StandardCharsets.US_ASCII))));
        assertFalse(post.toString().contains("fixture"));
        assertThrows(IllegalStateException.class,()->attempt.exchange(callback,1200));
    }
    @Test public void refreshAndLogoutRejectStaleCompletion(){
        TokenSession s=new TokenSession();long first=s.replace("https://ha.example.org","one","access","refresh",100,1);
        assertNull(s.access(1100));assertEquals("access",s.access(1099));
        long ticket=s.beginRefresh();assertThrows(IllegalStateException.class,s::beginRefresh);
        assertEquals("https://ha.example.org/auth/token",s.refreshRequest(ticket,URI.create("https://app.example.org/")).endpoint().toString());
        s.replace("https://ha.example.org","two","second","refresh2",1200,2);
        assertFalse(s.finishRefresh(ticket,"late",1300,2));assertFalse(s.current(first,"https://ha.example.org","one"));
        assertEquals("second",s.access(1300));
        long last=s.beginRefresh();HaTokenRequest revoke=s.logout();
        assertEquals("https://ha.example.org/auth/revoke",revoke.endpoint().toString());
        assertFalse(s.finishRefresh(last,"late",1400,1));assertNull(s.access(1400));
    }
}
