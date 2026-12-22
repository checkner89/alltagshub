package org.alltagshub.connect;

import java.net.URI;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicLong;
import okhttp3.OkHttpClient;
import okhttp3.mockwebserver.Dispatcher;
import okhttp3.mockwebserver.MockResponse;
import okhttp3.mockwebserver.RecordedRequest;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;
import static org.junit.Assert.*;

/** The whole way from signing in to signing out, over TLS and a real WebSocket, against a made-up household. */
public class HouseholdTest {
    private final Map<String,byte[]> files=new HashMap<>();
    private final AtomicLong clock=new AtomicLong(1_000_000);
    private final AtomicInteger news=new AtomicInteger();
    private FakeHome fake;

    @Before public void start()throws Exception{fake=new FakeHome("2026-01-05");}
    @After public void stop()throws Exception{fake.stop();}

    private Household household(Map<String,byte[]> store){
        return new Household(fake.http,new Household.Store(){
            @Override public byte[] read(String name){return store.get(name);}
            @Override public void write(String name,byte[] data){store.put(name,data);}
            @Override public void delete(String name){store.remove(name);}
            @Override public void clear(){store.clear();}
        },new Household.Watch(){
            @Override public void changed(){}
            @Override public void news(){news.incrementAndGet();}
            @Override public void disconnected(){}
        },clock::get);
    }
    private Household signedIn()throws Exception{
        Household home=household(files);
        fake.signIn(home,clock.get());
        return home;
    }
    private static Snapshot.Item item(Household home,String name){for(Snapshot.Item item:home.shopping())if(item.name.equals(name))return item;return null;}

    @Test public void signInLoadsTheHouseholdAndSurvivesARestartWithoutNetwork()throws Exception{
        assertEquals(HaAuth.Check.READY,household(files).check(fake.address));
        Household home=signedIn();
        assertTrue(fake.verifier.length()>=43);
        assertEquals("Alex Beispiel",home.name());assertEquals(1,home.snapshot().mine().size());assertEquals("Pfannkuchen",home.snapshot().meals.get(0).title);
        assertFalse(new String(files.get("session"),"UTF-8").contains(fake.validAccess));
        assertFalse(new String(files.get("home"),"UTF-8").contains("must not be stored"));
        home.disconnect();fake.down=true;
        Household again=household(files);again.restore();
        assertTrue(again.signedIn());assertEquals("Milch",again.shopping().get(0).name);
        assertEquals(Household.Outcome.OFFLINE,again.refresh());
        assertTrue("An outage must never sign anybody out",again.signedIn());assertEquals(Household.Problem.OFFLINE,again.problem());
    }
    @Test public void offlineShoppingIsSentOnceAfterARestart()throws Exception{
        Household home=signedIn();home.disconnect();fake.down=true;
        assertTrue(home.addShopping("Hafer","500 g",""));assertTrue(home.toggleShopping(item(home,"Milch"),true));
        assertTrue(item(home,"Hafer").pending);assertTrue(item(home,"Milch").done);
        Household again=household(files);again.restore();assertEquals(2,again.outbox.waiting());
        fake.down=false;assertEquals(Household.Outcome.DONE,again.refresh());
        assertEquals(2,fake.changes.get());assertEquals(0,again.outbox.waiting());assertFalse(item(again,"Hafer").pending);assertTrue(item(again,"Milch").done);
        assertEquals(Household.Outcome.DONE,again.refresh());assertEquals(2,fake.changes.get());
    }
    @Test public void conflictIsReportedAndDoesNotBlockTheRest()throws Exception{
        Household home=signedIn();home.disconnect();
        assertTrue(home.toggleShopping(item(home,"Milch"),true));assertTrue(home.addShopping("Brot","",""));
        fake.shopping.remove("milk");
        assertEquals(Household.Outcome.DONE,home.refresh());
        assertEquals(1,home.outbox.rejected());assertEquals(0,home.outbox.waiting());assertNotNull(item(home,"Brot"));assertNull(item(home,"Milch"));
        home.dismissRejected();assertEquals(0,home.outbox.rejected());
    }
    @Test public void tasksAreTickedOnTheServerOnly()throws Exception{
        Household home=signedIn();
        assertEquals(Household.Outcome.DONE,home.toggleTask("bath:1",true));assertTrue(home.snapshot().tasks.get(0).done);
        assertEquals(Household.Outcome.REFUSED,home.toggleTask("other",true));assertEquals(Household.Problem.NONE,home.problem());
        home.disconnect();fake.down=true;
        assertEquals(Household.Outcome.OFFLINE,home.toggleTask("bath:1",false));assertTrue(home.snapshot().tasks.get(0).done);
        for(int i=0;i<40&&news.get()==0;i++)Thread.sleep(25);
        assertTrue(news.get()>0);
    }
    @Test public void accessTokenIsRenewedInTimeAndRefusalEndsTheSession()throws Exception{
        Household home=signedIn();String first=home.token(false).value;
        assertEquals(first,home.token(false).value);assertNotEquals(first,home.token(true).value);
        clock.addAndGet(1_760_000);String renewed=home.token(false).value;assertNotEquals(first,renewed);
        home.disconnect();home.addShopping("Brot","","");
        fake.refusal="invalid_request";clock.addAndGet(1_800_000);
        assertThrows(java.io.IOException.class,()->home.token(false));assertTrue(home.signedIn());
        fake.refusal="invalid_grant";home.refresh();
        assertFalse(home.signedIn());assertEquals(Household.Problem.EXPIRED,home.problem());assertNull(home.snapshot());
        assertEquals(fake.address.toString(),home.lastServer());assertFalse(files.containsKey("home"));assertFalse(new String(files.get("session"),"UTF-8").contains("refresh-1"));
        fake.refusal="";Household same=signedIn();
        assertNotNull("Waiting fake.changes stay with their account",item(same,"Brot"));
    }
    @Test public void waitingChangesNeverMoveToAnotherAccount()throws Exception{
        Household home=signedIn();home.disconnect();home.addShopping("Geschenk","","");
        fake.account="user-2";Household other=signedIn();
        assertEquals(0,other.outbox.waiting());assertNull(item(other,"Geschenk"));assertEquals(0,fake.changes.get());
    }
    @Test public void signOutRevokesAndForgetsEverything()throws Exception{
        Household home=signedIn();assertTrue(home.signOut());
        assertTrue(fake.revoked);assertTrue(files.isEmpty());assertFalse(home.signedIn());assertNull(home.snapshot());assertEquals("",home.lastServer());
        Household offline=signedIn();offline.disconnect();fake.down=true;
        assertFalse(offline.signOut());assertTrue(files.isEmpty());assertFalse(offline.signedIn());
    }
    @Test public void answersOfAlltagshubBecomeClearStates()throws Exception{
        Household home=signedIn();
        Map<String,Household.Problem> states=new LinkedHashMap<>();
        states.put("session_required",Household.Problem.LOCKED);states.put("unknown_command",Household.Problem.MISSING);
        states.put("not_ready",Household.Problem.STARTING);states.put("unauthorized",Household.Problem.BLOCKED);
        for(Map.Entry<String,Household.Problem> state:states.entrySet()){fake.socketRefusal=state.getKey();home.refresh();assertEquals(state.getValue(),home.problem());assertTrue(home.signedIn());}
        fake.socketRefusal="";assertEquals(Household.Outcome.DONE,home.refresh());assertEquals(Household.Problem.NONE,home.problem());
    }
    @Test public void unknownServersAreNeverOfferedForSignIn()throws Exception{
        assertEquals(HaAuth.Check.UNREACHABLE,household(files).check(URI.create("https://localhost:1")));
        OkHttpClient strict=HaAuth.client().newBuilder().proxy(java.net.Proxy.NO_PROXY).dns(fake.http.dns()).build();
        assertEquals(HaAuth.Check.CERTIFICATE,new HaAuth(strict).check(fake.address));
        fake.server.setDispatcher(new Dispatcher(){@Override public MockResponse dispatch(RecordedRequest r){return new MockResponse().setResponseCode(302).setHeader("Location","https://elsewhere.example/");}});
        assertEquals(HaAuth.Check.MOVED,household(files).check(fake.address));
        fake.server.setDispatcher(new Dispatcher(){@Override public MockResponse dispatch(RecordedRequest r){return new MockResponse().setBody("<html>Router</html>");}});
        assertEquals(HaAuth.Check.NOT_HOME_ASSISTANT,household(files).check(fake.address));
    }
}
