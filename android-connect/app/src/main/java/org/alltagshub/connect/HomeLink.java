package org.alltagshub.connect;

import android.content.Context;
import android.net.ConnectivityManager;
import android.net.Network;
import android.os.Handler;
import android.os.Looper;
import java.util.LinkedHashSet;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.function.Consumer;

/** One household per app process: moves work off the main thread and keeps the screens up to date. */
final class HomeLink implements Household.Watch {
    private static HomeLink instance;
    static synchronized HomeLink get(Context context){
        if(instance==null)instance=new HomeLink(context.getApplicationContext());
        return instance;
    }
    static synchronized void replace(HomeLink link){instance=link;}
    final Household home;
    private final Context context;
    private final Handler main=new Handler(Looper.getMainLooper());
    private final ExecutorService network=Executors.newSingleThreadExecutor(),local=Executors.newSingleThreadExecutor(),tokens=Executors.newSingleThreadExecutor();
    private final Set<Runnable> listeners=new LinkedHashSet<>();
    private final AtomicBoolean refreshing=new AtomicBoolean(),drawing=new AtomicBoolean();
    private final Runnable retry=this::refresh;
    private volatile boolean ready;
    private volatile int visible;
    private int attempt;
    private ConnectivityManager.NetworkCallback connection;

    private HomeLink(Context context){this(context,HaAuth.client(),new LocalFiles(context));}
    /** Tests bring their own server and storage. The app itself always uses the line above. */
    HomeLink(Context context,okhttp3.OkHttpClient http,Household.Store files){
        this.context=context;home=new Household(http,files,this,System::currentTimeMillis);
        network.execute(()->{home.restore();ready=true;changed();});
    }
    /** False for a moment after the start, while the session is being decrypted. */
    boolean ready(){return ready;}
    void listen(Runnable listener){listeners.add(listener);}
    void unlisten(Runnable listener){listeners.remove(listener);}
    void background(Runnable work){network.execute(work);}
    /** For changes that must be on the screen at once, even while a request waits for its answer. */
    void now(Runnable work){local.execute(work);}
    void onMain(Runnable work){main.post(work);}

    void refresh(){
        main.removeCallbacks(retry);
        if(!refreshing.compareAndSet(false,true))return;
        network.execute(()->{
            refreshing.set(false);
            if(!home.signedIn())return;
            Household.Outcome result=home.refresh();
            main.post(()->{
                if(result==Household.Outcome.DONE)attempt=0;
                else if(result==Household.Outcome.OFFLINE&&visible>0)main.postDelayed(retry,Math.min(60_000L,4_000L<<Math.min(attempt++,4)));
            });
        });
    }
    void visible(boolean on){
        visible=Math.max(0,visible+(on?1:-1));
        ConnectivityManager manager=context.getSystemService(ConnectivityManager.class);
        if(on&&visible==1){
            attempt=0;refresh();
            if(manager!=null&&connection==null){
                connection=new ConnectivityManager.NetworkCallback(){@Override public void onAvailable(Network network){main.post(()->{if(home.problem()==Household.Problem.OFFLINE)refresh();});}};
                try{manager.registerDefaultNetworkCallback(connection);}catch(RuntimeException e){connection=null;}
            }
        }else if(visible==0){
            main.removeCallbacks(retry);
            if(manager!=null&&connection!=null){manager.unregisterNetworkCallback(connection);connection=null;}
            // No open connection while nobody looks. The background job takes over what is left.
            network.execute(()->{if(visible==0)home.disconnect();});
            SyncJob.plan(context);
        }
    }
    boolean isVisible(){return visible>0;}
    void token(boolean force,Consumer<Household.Token> done){
        tokens.execute(()->{
            Household.Token token=null;
            try{token=home.token(force);}
            catch(HaError e){refresh();}
            catch(java.io.IOException e){/* The page shows its own connection notice and asks again. */}
            Household.Token result=token;main.post(()->done.accept(result));
        });
    }
    void toggleTask(String id,boolean done,Consumer<Household.Outcome> answer){
        network.execute(()->{Household.Outcome result=home.toggleTask(id,done);main.post(()->answer.accept(result));});
    }
    void addShopping(String name,String quantity,String list,Consumer<Boolean> answer){
        local.execute(()->{
            boolean kept;try{kept=home.addShopping(name,quantity,list);}catch(IllegalArgumentException e){kept=false;}
            boolean result=kept;if(kept)refresh();main.post(()->answer.accept(result));
        });
    }
    void toggleShopping(Snapshot.Item item,boolean done){local.execute(()->{if(home.toggleShopping(item,done))refresh();});}
    void signOut(Consumer<Boolean> answer){
        network.execute(()->{boolean confirmed=home.signOut();main.post(()->answer.accept(confirmed));});
    }

    @Override public void changed(){
        if(!drawing.compareAndSet(false,true))return;
        main.post(()->{
            drawing.set(false);
            for(Runnable listener:new java.util.ArrayList<>(listeners))listener.run();
            DayWidget.update(context);
        });
    }
    @Override public void news(){main.post(()->{main.removeCallbacks(retry);main.postDelayed(retry,350);});}
    @Override public void disconnected(){main.post(()->{if(visible>0){main.removeCallbacks(retry);main.postDelayed(retry,1_500);}});}
}
