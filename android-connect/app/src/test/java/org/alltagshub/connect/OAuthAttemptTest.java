package org.alltagshub.connect;
import java.net.URI;
import org.junit.Test;
import static org.junit.Assert.*;
public class OAuthAttemptTest {
    private OAuthAttempt attempt(){return new OAuthAttempt("https://ha.example.org","https://app.example.org","https://app.example.org/return",1000);}
    private String state(OAuthAttempt a){return a.authorizeUrl().getRawQuery().split("&state=")[1];}
    @Test public void exactCallbackSingleUse() {
        OAuthAttempt a=attempt();String state=state(a);
        assertEquals("https://ha.example.org/auth/token",a.tokenEndpoint().toASCIIString());
        assertEquals("fixture",a.consume(URI.create("https://app.example.org/return?code=fixture&state="+state),1001));
        assertThrows(IllegalStateException.class,()->a.consume(URI.create("https://app.example.org/return?code=fixture&state="+state),1002));
        assertNotEquals(state,state(attempt()));
    }
    @Test public void rejectsWrongOriginPathStateDuplicateAndExpiry(){
        for(String url:new String[]{"https://wrong.example.org/return","https://app.example.org/other","https://app.example.org:8443/return"}){
            OAuthAttempt a=attempt();
            assertThrows(IllegalArgumentException.class,()->a.consume(URI.create(url+"?code=fixture&state="+state(a)),1001));
        }
        OAuthAttempt a=attempt();assertThrows(IllegalArgumentException.class,()->a.consume(URI.create("https://app.example.org/return?code=fixture&state=wrong"),1001));
        OAuthAttempt b=attempt();assertThrows(IllegalArgumentException.class,()->b.consume(URI.create("https://app.example.org/return?code=fixture&state="+state(b)+"&state="+state(b)),1001));
        OAuthAttempt c=attempt();assertThrows(IllegalStateException.class,()->c.consume(URI.create("https://app.example.org/return?code=fixture&state="+state(c)),301000));
        assertThrows(IllegalArgumentException.class,()->new OAuthAttempt("https://ha.example.org","https://app.example.org","https://wrong.example.org/return",0));
    }

    @Test public void cancellationAndClockRollbackAreTerminal(){
        OAuthAttempt a=attempt(); String saved=state(a);
        a.cancel();
        assertThrows(IllegalStateException.class,a::authorizeUrl);
        assertThrows(IllegalStateException.class,()->a.consume(URI.create("https://app.example.org/return?code=fixture&state="+saved),1001));
        OAuthAttempt b=attempt(); String second=state(b);
        URI callback=URI.create("https://app.example.org/return?code=fixture&state="+second);
        assertThrows(IllegalStateException.class,()->b.consume(callback,999));
        assertThrows(IllegalStateException.class,()->b.consume(callback,1001));
    }
    @Test public void invalidControlCharactersAreRejected(){
        OAuthAttempt a=attempt(); String saved=state(a);
        assertThrows(IllegalArgumentException.class,()->a.consume(URI.create("https://app.example.org/return?code=bad%0Acode&state="+saved),1001));
    }
}
