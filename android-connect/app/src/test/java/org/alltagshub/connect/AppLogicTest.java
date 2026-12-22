package org.alltagshub.connect;

import java.net.URI;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.Collections;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;
import static org.junit.Assert.*;

public class AppLogicTest {
    private static JSONObject access(String role,boolean restricted)throws Exception{
        return new JSONObject().put("role",role).put("restricted",restricted).put("person_id","mia").put("guest_list_id","party").put("actions",new JSONArray().put("toggle").put("shopping_add").put("shopping_toggle"));
    }
    private static JSONObject row(String id,String person,String date)throws Exception{return new JSONObject().put("id",id).put("task",id).put("name",id).put("person",person).put("date",date).put("done",false);}

    @Test public void typedAddressesAreCleanedButNeverWeakened(){
        assertEquals(URI.create("https://home.example.org"),Endpoint.typed(" Home.example.org/lovelace/0?x=1 "));
        assertEquals(URI.create("https://home.example.org:8123"),Endpoint.typed("home.example.org:8123"));
        assertEquals(URI.create("https://home.example.org"),Endpoint.typed("https://home.example.org:443/#top"));
        for(String bad:new String[]{"","http://home.example.org","ftp://home.example.org","https://user:pass@home.example.org","javascript:alert(1)","https://"})
            assertThrows(bad,IllegalArgumentException.class,()->Endpoint.typed(bad));
    }
    @Test public void onlyTheExactServerCounts(){
        URI server=URI.create("https://home.example.org:8443");
        assertTrue(Endpoint.same(server,"https://HOME.example.org:8443/haushalt_planer?a=1#b"));
        for(String other:new String[]{null,"","about:blank","http://home.example.org:8443/","https://home.example.org/","https://home.example.org.evil.example:8443/","https://home.example.org:8443@evil.example/","https://x@home.example.org:8443/","javascript:1","file:///etc/hosts"})
            assertFalse(String.valueOf(other),Endpoint.same(server,other));
        assertTrue(Endpoint.same(URI.create("https://home.example.org"),"https://home.example.org:443/"));
    }
    @Test public void onlyAlltagshubItselfTalksToTheAppAndHomeAssistantNeverOpens(){
        URI server=URI.create("https://home.example.org:8443");
        assertEquals("https://home.example.org:8443/api/haushalt_planer/app?alltagshub_view=week",Endpoint.app(server,"week").toString());
        assertTrue(Endpoint.isApp(server,Endpoint.app(server,"week").toString()));assertTrue(Endpoint.isApp(server,"https://home.example.org:8443/api/haushalt_planer/app"));
        for(String other:new String[]{null,"https://home.example.org:8443/","https://home.example.org:8443/haushalt_planer","https://home.example.org:8443/lovelace","https://home.example.org:8443/api/haushalt_planer/app/x","https://home.example.org:8443/api/haushalt_planer/%61pp","https://evil.example/api/haushalt_planer/app","http://home.example.org:8443/api/haushalt_planer/app"})
            assertFalse(String.valueOf(other),Endpoint.isApp(server,other));
        for(String inside:new String[]{"/","/lovelace/0","/config/dashboard","/haushalt_planer?x=1","/auth/authorize","/api/haushalt_planer/app"})assertFalse(inside,Endpoint.outside(server,"https://home.example.org:8443"+inside));
        assertTrue(Endpoint.outside(server,"https://github.com/checkner89/alltagshub"));assertTrue(Endpoint.outside(server,"https://home.example.org:8443/local/manual.pdf"));
    }
    @Test public void tasksOfTodayAndLeftOversWithoutDoubles()throws Exception{
        JSONObject data=new JSONObject().put("today","2026-01-07").put("access",access("member",false))
            .put("tasks",new JSONArray().put(new JSONObject().put("id","photo").put("photo_proof",true)))
            .put("overdue",new JSONArray().put(row("old","mia","2026-01-01")))
            .put("rows",new JSONArray().put(row("old","mia","2026-01-01")).put(row("photo","mia","2026-01-07")).put(row("monday","leo","2026-01-05")).put(row("later","mia","2026-01-08")).put(row("gone","mia","2026-01-07").put("skipped",true)).put(row("free","","2026-01-07")));
        Snapshot now=new Snapshot(data);
        assertEquals(4,now.tasks.size());assertTrue(now.tasks.get(0).overdue);assertTrue(now.tasks.get(1).photo);assertEquals(3,now.mine().size());
        Snapshot copy=new Snapshot(new JSONObject(now.store().toString()));
        assertEquals(4,copy.tasks.size());assertTrue(copy.tasks.get(1).photo);assertEquals("mia",copy.person);
        assertThrows(IllegalArgumentException.class,()->new Snapshot(new JSONObject()));
    }
    @Test public void restrictedAccountsOnlyUseWhatTheServerSends()throws Exception{
        Snapshot child=new Snapshot(new JSONObject().put("today","2026-01-07").put("access",access("child",true)).put("tasks",new JSONArray().put(new JSONObject().put("id","a").put("name","Tisch decken").put("date","2026-01-07").put("done",false)))
            .put("shopping",new JSONArray().put(new JSONObject().put("id","m").put("name","Milch").put("quantity",JSONObject.NULL).put("done",false))));
        assertEquals(1,child.mine().size());assertEquals("",child.shopping.get(0).quantity);assertEquals("other",child.shopping.get(0).category);
    }
    @Test public void outboxCancelsOutAndIsBounded()throws Exception{
        Outbox box=new Outbox();Snapshot.Item milk=new Snapshot.Item("m","Milch","","","dairy","","",false,false);
        assertTrue(box.toggle(milk,true,true));Snapshot.Item shown=box.project(Collections.singletonList(milk)).get(0);assertTrue(shown.done&&shown.pending);
        assertTrue(box.toggle(shown,false,true));assertEquals(0,box.waiting());
        assertTrue(box.add("Brot","",""));Snapshot.Item bread=box.project(Collections.emptyList()).get(0);
        assertTrue(box.toggle(bread,true,true));assertEquals(0,box.waiting());
        assertTrue(box.add("Brot","",""));assertNotNull(box.next());assertFalse("Already on its way",box.toggle(box.project(Collections.emptyList()).get(0),true,true));
        for(int i=1;i<Outbox.LIMIT;i++)assertTrue(box.add("x"+i,"",""));
        assertFalse(box.add("too much","",""));assertThrows(IllegalArgumentException.class,()->new Outbox().add("  ","",""));
        Outbox copy=new Outbox();copy.restore(box.store());assertEquals(Outbox.LIMIT,copy.waiting());
        copy.restore(new JSONArray().put(new JSONObject().put("payload",new JSONObject().put("action","shopping_clear").put("request_id","0123456789abcdef0123456789abcdef"))));assertEquals(0,copy.waiting());
    }
    @Test public void pageMessagesAreOnlyAcceptedInTheirKnownForm()throws Exception{
        assertEquals(PanelBridge.Kind.TOKEN,PanelBridge.read("{\"type\":\"token\",\"force\":true}").kind);
        for(String known:new String[]{"ready","settings","back","awake","too_big"})assertNotEquals(known,PanelBridge.Kind.NONE,PanelBridge.read("{\"type\":\""+known+"\"}").kind);
        assertEquals(PanelBridge.Kind.OPEN,PanelBridge.read("{\"type\":\"open\",\"url\":\"https://bank.example/\"}").kind);
        for(String bad:new String[]{null,"","[]","{}","{\"type\":\"getExternalAuth\"}","{\"type\":\"open\"}","{\"type\":\"open\",\"url\":\"intent://x\"}","{\"type\":\"open\",\"url\":\"javascript:1\"}","{\"type\":\"colour\",\"rgb\":[1,2]}","{\"type\":\"colour\",\"rgb\":[1,2,300]}","{\"type\":\"colour\",\"rgb\":[1,2,\"x\"]}"})
            assertEquals(String.valueOf(bad),PanelBridge.Kind.NONE,PanelBridge.read(bad).kind);
        PanelBridge.Message colour=PanelBridge.read("{\"type\":\"colour\",\"rgb\":[238,235,227]}");
        assertEquals(0xffeeebe3,PanelBridge.colour(colour.data));assertTrue(PanelBridge.light(0xffeeebe3));assertFalse(PanelBridge.light(0xff171412));
        assertEquals("a\"</script>",new JSONObject(PanelBridge.token(new Household.Token("a\"</script>",60))).getString("value"));
        assertTrue(new JSONObject(PanelBridge.token(null)).isNull("value"));
        assertEquals("week",new JSONObject(PanelBridge.view("week")).getString("view"));assertEquals("back",new JSONObject(PanelBridge.back()).getString("type"));
        assertEquals("a b.json",PanelBridge.fileName("..a/b.json"));assertEquals("alltagshub",PanelBridge.fileName("..."));
        assertEquals("application/octet-stream",PanelBridge.mime("text/html\nx"));assertEquals("text/calendar",PanelBridge.mime("text/calendar;charset=utf-8"));
    }
    @Test public void sharedNotesBecomeSingleItems(){
        assertEquals(Arrays.asList("Milch","2 Brote","Eier","3 Äpfel"),SharedLines.parse("- Milch\n* 2 Brote\r\n[ ] Eier\n1. 3 Äpfel\n\nhttps://example.org/x\n- Milch"));
        assertTrue(SharedLines.parse(null).isEmpty());StringBuilder many=new StringBuilder();for(int i=0;i<90;i++)many.append("x").append(i).append('\n');
        assertEquals(SharedLines.MAX,SharedLines.parse(many.toString()).size());
    }
    @Test public void overviewComesOncePerDayAndNeverShowsAnOldPlan()throws Exception{
        LocalDateTime six=LocalDateTime.of(2026,1,7,6,0);
        assertEquals(3_600_000L,SyncTimes.untilOverview(six,7,""));assertEquals(0L,SyncTimes.untilOverview(six.plusHours(2),7,""));
        assertEquals(23*3_600_000L,SyncTimes.untilOverview(six.plusHours(2),7,"2026-01-07"));assertEquals(19*3_600_000L,SyncTimes.untilOverview(six.plusHours(6),7,""));
        assertEquals("Never in a loop while offline",SyncTimes.PAUSE,SyncTimes.afterAttempt(six.plusHours(2),7,""));assertEquals(23*3_600_000L,SyncTimes.afterAttempt(six.plusHours(2),7,"2026-01-07"));
        Digest.Words words=new Digest.Words(){
            @Override public String title(int n){return n+" tasks";}@Override public String nothingOpen(){return "none";}@Override public String meal(String t){return "dinner "+t;}@Override public String shopping(int n){return n+" items";}};
        JSONObject data=new JSONObject().put("today","2026-01-07").put("access",access("member",false)).put("rows",new JSONArray().put(row("Bad","mia","2026-01-07")).put(row("Leos","leo","2026-01-07")))
            .put("today_meals",new JSONObject().put("items",new JSONArray().put(new JSONObject().put("title","Suppe").put("slot","dinner")))).put("shopping",new JSONArray().put(new JSONObject().put("id","m").put("name","Milch").put("done",false)));
        Digest digest=Digest.of(new Snapshot(data),"2026-01-07",words);
        assertEquals("1 tasks",digest.title);assertEquals("Bad\ndinner Suppe\n1 items",digest.text);
        assertNull(Digest.of(new Snapshot(data),"2026-01-08",words));assertNull(Digest.of(null,"2026-01-07",words));
        assertNull(Digest.of(new Snapshot(new JSONObject().put("today","2026-01-07").put("access",access("member",false))),"2026-01-07",words));
    }
}
