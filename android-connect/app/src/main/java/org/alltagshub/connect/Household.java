package org.alltagshub.connect;

import java.io.IOException;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.List;
import java.util.Locale;
import java.util.function.LongSupplier;
import okhttp3.OkHttpClient;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * The signed-in household: session, last known state and changes on their way. No Android classes, so it runs
 * against a real Home Assistant in plain tests. Everything here blocks and belongs on a worker thread.
 */
final class Household {
    /** Encrypted files of this app. A missing or unreadable file is null. */
    interface Store {
        byte[] read(String name);
        void write(String name,byte[] data)throws Exception;
        void delete(String name);
        /** Also destroys the key, so nothing left behind can be opened. */
        void clear();
    }
    interface Watch {
        /** Something visible changed. May arrive on any thread. */
        void changed();
        /** The server reports news. Answer with {@link #refresh()}. */
        void news();
        void disconnected();
    }
    enum Problem { NONE, OFFLINE, EXPIRED, LOCKED, MISSING, STARTING, BLOCKED, FAILED }
    enum Outcome { DONE, OFFLINE, REFUSED, LOCKED }
    static final class Token {
        final String value;final long seconds;
        Token(String value,long seconds){this.value=value;this.seconds=seconds;}
    }
    private static final String SESSION="session",HOME="home",OUTBOX="outbox";
    private final OkHttpClient http;
    private final HaAuth auth;
    private final Store store;
    private final Watch watch;
    private final LongSupplier clock;
    private final TokenSession session=new TokenSession();
    private final Object tokenLock=new Object();
    final Outbox outbox=new Outbox();
    private HaSocket socket;
    private volatile URI server;
    private volatile String account="",name="",lastServer="";
    private volatile Snapshot snapshot;
    private volatile long loadedAt;
    private volatile Problem problem=Problem.NONE;

    Household(OkHttpClient http,Store store,Watch watch,LongSupplier clock){
        this.http=http;auth=new HaAuth(http);this.store=store;this.watch=watch;this.clock=clock;
    }
    boolean signedIn(){return server!=null;}
    URI server(){return server;}
    /** Address of the last session, offered again after it ended on the server. */
    String lastServer(){return lastServer;}
    String name(){return name;}
    Snapshot snapshot(){return snapshot;}
    long loadedAt(){return loadedAt;}
    Problem problem(){return problem;}
    HaAuth.Check check(URI candidate){return auth.check(candidate);}
    List<Snapshot.Item> shopping(){Snapshot now=snapshot;return now==null?java.util.Collections.emptyList():outbox.project(now.shopping);}

    private String scope(){return server+"\n"+account;}
    private static byte[] bytes(JSONObject value){return value.toString().getBytes(StandardCharsets.UTF_8);}
    private JSONObject read(String file){
        byte[] data=store.read(file);
        if(data==null)return null;
        try{return new JSONObject(new String(data,StandardCharsets.UTF_8));}catch(JSONException e){return null;}
    }

    /** Opens what the device remembers. Makes no request. */
    synchronized void restore(){
        if(signedIn())return;
        JSONObject saved=read(SESSION);
        if(saved==null)return;
        lastServer=saved.optString("server");
        try{
            URI origin=Endpoint.origin(lastServer);
            if(!saved.has("refresh"))return;
            session.restore(lastServer,saved.optString("account"),saved.optString("refresh"));
            account=saved.optString("account");name=saved.optString("name");server=origin;
        }catch(IllegalArgumentException e){session.clear();return;}
        restoreOutbox();
        JSONObject home=read(HOME);
        if(home!=null&&scope().equals(home.optString("scope")))try{
            snapshot=new Snapshot(home.getJSONObject("data"));loadedAt=home.optLong("at");
        }catch(JSONException|IllegalArgumentException e){store.delete(HOME);}
    }
    private void restoreOutbox(){
        JSONObject rows=read(OUTBOX);
        // Changes belong to one account. Another account must never send them.
        if(rows!=null&&scope().equals(rows.optString("scope")))outbox.restore(rows.optJSONArray("rows"));
        else{outbox.clear();store.delete(OUTBOX);}
    }
    private void saveOutbox(){
        synchronized(outbox){
            try{store.write(OUTBOX,bytes(new JSONObject().put("scope",scope()).put("rows",outbox.store())));}
            catch(Exception e){/* Stays in memory and is sent from there. */}
        }
    }

    /** Turns the one-time code into a session. Throws if anything about it is wrong. */
    synchronized void signIn(OAuthAttempt attempt,URI origin,URI callback)throws IOException,HaError{
        HaAuth.Grant grant=auth.grant(attempt.exchange(callback,clock.getAsLong()));
        if(grant.refresh.isEmpty())throw new IOException("Unexpected answer");
        HaSocket fresh=null;
        try{
            fresh=HaSocket.connect(http,origin,grant.access,events());
            JSONObject user=fresh.object("auth/current_user",null);
            String id=user.optString("id");
            if(id.isEmpty())throw new IOException("Unexpected answer");
            store.write(SESSION,bytes(new JSONObject().put("server",origin.toASCIIString()).put("account",id)
                .put("name",user.optString("name")).put("refresh",grant.refresh)));
            disconnect();
            session.replace(origin.toASCIIString(),id,grant.access,grant.refresh,clock.getAsLong(),grant.seconds);
            snapshot=null;loadedAt=0;account=id;name=user.optString("name");lastServer=origin.toASCIIString();server=origin;
            store.delete(HOME);restoreOutbox();
            socket=fresh;subscribe(fresh);
        }catch(IOException|HaError e){
            if(fresh!=null)fresh.close();
            // Never leave a session behind on the server that this device cannot use.
            try{auth.revoke(HaTokenRequest.revoke(origin,grant.refresh));}catch(IOException ignored){}
            throw e;
        }catch(Exception e){
            if(fresh!=null)fresh.close();
            try{auth.revoke(HaTokenRequest.revoke(origin,grant.refresh));}catch(IOException ignored){}
            throw new IOException("Session could not be stored safely");
        }
        refresh();
    }
    /** Ends the session here and on the server. True if the server confirmed it. */
    synchronized boolean signOut(){
        disconnect();
        HaTokenRequest revoke=session.logout();
        server=null;account="";name="";lastServer="";snapshot=null;loadedAt=0;problem=Problem.NONE;outbox.clear();store.clear();
        watch.changed();
        if(revoke==null)return true;
        try{auth.revoke(revoke);return true;}catch(IOException e){return false;}
    }
    /** The server ended the session. Only the address stays, and unsent changes for the same account. */
    private void expired(){
        HaSocket old=socket;socket=null;if(old!=null)old.close();
        String address=String.valueOf(server);
        session.clear();server=null;snapshot=null;loadedAt=0;problem=Problem.EXPIRED;
        store.delete(HOME);
        try{store.write(SESSION,bytes(new JSONObject().put("server",address)));}catch(Exception e){store.delete(SESSION);}
        watch.changed();
    }

    /** A valid access token. {@code force} asks for a new one even if the old one looks fine. */
    Token token(boolean force)throws IOException,HaError{
        synchronized(tokenLock){
            URI origin=server;
            if(origin==null)throw new HaError("invalid_grant");
            long now=clock.getAsLong();
            if(!force&&session.remaining(now)>=60)return new Token(session.access(now),session.remaining(now));
            long ticket;
            try{ticket=session.beginRefresh();}catch(IllegalStateException e){throw new HaError("invalid_grant");}
            try{
                HaAuth.Grant grant=auth.grant(session.refreshRequest(ticket,Endpoint.client(origin)));
                if(!session.finishRefresh(ticket,grant.access,clock.getAsLong(),grant.seconds))throw new IOException("Session changed");
                return new Token(grant.access,grant.seconds);
            }catch(HaError e){session.refreshRejected(ticket);throw e;}
            catch(IOException|RuntimeException e){session.refreshUnavailable(ticket);throw new IOException("Token refresh failed");}
        }
    }
    private HaSocket.Events events(){
        return new HaSocket.Events(){
            @Override public void changed(){watch.news();}
            @Override public void closed(){watch.disconnected();}
        };
    }
    private void subscribe(HaSocket target)throws IOException{
        try{target.call("haushalt_planer/platform",json("action","subscribe"));}
        catch(HaError e){/* Without live updates the state is still loaded on every open. */}
    }
    private static JSONObject json(Object... pairs){
        try{JSONObject out=new JSONObject();for(int i=0;i<pairs.length;i+=2)out.put((String)pairs[i],pairs[i+1]);return out;}
        catch(JSONException e){throw new IllegalArgumentException(e);}
    }
    private HaSocket socket()throws IOException,HaError{
        if(socket!=null&&socket.isOpen())return socket;
        disconnect();
        HaSocket next;
        try{next=HaSocket.connect(http,server,token(false).value,events());}
        catch(HaError e){
            if(!"invalid_auth".equals(e.code))throw e;
            next=HaSocket.connect(http,server,token(true).value,events());
        }
        socket=next;subscribe(next);return next;
    }
    synchronized void disconnect(){HaSocket old=socket;socket=null;if(old!=null)old.close();}

    private void take(JSONObject data)throws IOException{
        Snapshot next;
        try{next=new Snapshot(data);}catch(IllegalArgumentException e){throw new IOException("Unexpected answer");}
        snapshot=next;loadedAt=clock.getAsLong();problem=Problem.NONE;
        try{store.write(HOME,bytes(new JSONObject().put("scope",scope()).put("at",loadedAt).put("data",next.store())));}
        catch(Exception e){store.delete(HOME);}
    }
    private Outcome failed(Exception error){
        if(error instanceof HaError){
            switch(((HaError)error).code){
                case "invalid_grant": case "invalid_auth": expired();return Outcome.REFUSED;
                case "session_required": problem=Problem.LOCKED;return Outcome.LOCKED;
                case "unknown_command": problem=Problem.MISSING;return Outcome.REFUSED;
                case "not_ready": problem=Problem.STARTING;return Outcome.OFFLINE;
                case "unauthorized": problem=Problem.BLOCKED;return Outcome.REFUSED;
                default: problem=Problem.FAILED;return Outcome.REFUSED;
            }
        }
        disconnect();problem=Problem.OFFLINE;return Outcome.OFFLINE;
    }
    /** Sends what is waiting and loads the current state. */
    synchronized Outcome refresh(){
        if(!signedIn())return Outcome.REFUSED;
        try{
            HaSocket line=socket();
            deliver(line);
            take(line.object("haushalt_planer/get",null));
            return Outcome.DONE;
        }catch(IOException|HaError e){return failed(e);}
        finally{watch.changed();}
    }
    private void deliver(HaSocket line)throws IOException,HaError{
        Outbox.Row row;
        while((row=outbox.next())!=null){
            try{
                // The answer already holds the change, so the list never jumps back in between.
                take(line.object("haushalt_planer/change",row.payload));outbox.sent(row);
            }
            catch(HaError e){
                // These answers are final for this change. Everything else may be tried again.
                if("conflict".equals(e.code)||"invalid_input".equals(e.code)||"unauthorized".equals(e.code))outbox.refused(row);
                else{outbox.later(row);throw e;}
            }catch(IOException|RuntimeException e){outbox.later(row);throw e;}
            finally{saveOutbox();}
        }
    }
    static String requestId(){
        byte[] random=new byte[16];new SecureRandom().nextBytes(random);
        StringBuilder out=new StringBuilder(32);for(byte b:random)out.append(String.format(Locale.ROOT,"%02x",b));return out.toString();
    }
    /** Ticks a task. Needs a connection: points, photo proof and reviews are decided on the server. */
    synchronized Outcome toggleTask(String id,boolean done){
        if(!signedIn())return Outcome.REFUSED;
        try{
            take(socket().object("haushalt_planer/change",json("action","toggle","id",id,"done",done,"request_id",requestId())));
            return Outcome.DONE;
        }catch(IOException e){return failed(e);}
        catch(HaError e){
            // A refused tick says nothing about the connection. The list on screen stays valid.
            if("invalid_input".equals(e.code)||"unauthorized".equals(e.code)||"conflict".equals(e.code))return Outcome.REFUSED;
            return failed(e);
        }finally{watch.changed();}
    }
    /** Puts an item on the list at once, with or without a connection. False if it cannot be kept. */
    boolean addShopping(String item,String quantity,String list){
        Snapshot now=snapshot;
        if(now==null||!now.can("shopping_add"))return false;
        boolean kept=outbox.add(item,quantity,"guest".equals(now.role)?now.guestList:list);
        if(kept){saveOutbox();watch.changed();}
        return kept;
    }
    boolean toggleShopping(Snapshot.Item shown,boolean done){
        Snapshot now=snapshot;
        if(now==null||!now.can("shopping_toggle"))return false;
        boolean kept=outbox.toggle(shown,done,!now.restricted);
        if(kept){saveOutbox();watch.changed();}
        return kept;
    }
    void dismissRejected(){outbox.dismissRejected();saveOutbox();watch.changed();}
    /** Asks the household's server for a product name. Only after the person agreed to that lookup. */
    synchronized String product(String barcode,boolean german)throws IOException,HaError{
        JSONObject found=socket().object("haushalt_planer/product_lookup",json("barcode",barcode,"language",german?"de":"en","consent",true));
        return found.optBoolean("found")&&!found.isNull("name")?found.optString("name",""):"";
    }
}
