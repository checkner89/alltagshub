package org.alltagshub.connect;

import android.app.Instrumentation;
import android.content.Context;
import android.graphics.Bitmap;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.EditText;
import android.widget.TextView;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import androidx.test.runner.lifecycle.ActivityLifecycleMonitorRegistry;
import androidx.test.runner.lifecycle.Stage;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

/** The app as people use it, against a made-up household on the device itself. */
@RunWith(AndroidJUnit4.class)
public class HouseholdScreensTest {
    private final Instrumentation device=InstrumentationRegistry.getInstrumentation();
    private final Context context=device.getTargetContext();
    private FakeHome fake;
    private HomeLink link;

    @Before public void start()throws Exception{
        String today=LocalDate.now().toString();
        fake=new FakeHome(today);
        fake.rows.add(FakeHome.task("dishes:1","Spülmaschine ausräumen","alex","Alex Beispiel",today).put("minutes",10).put("room_name","Küche"));
        fake.rows.add(FakeHome.task("plants:1","Pflanzen gießen","mia","Mia Beispiel",today).put("minutes",5).put("room_name","Wohnzimmer"));
        fake.rows.add(FakeHome.task("bin:1","Papier rausbringen","alex","Alex Beispiel",today).put("minutes",5).put("done",true));
        fake.overdue.add(FakeHome.task("window:0","Fenster putzen","alex","Alex Beispiel",LocalDate.now().minusDays(9).toString()).put("minutes",45));
        fake.shop("bread","Vollkornbrot","1 Stück","bakery",false);fake.shop("apple","Äpfel","1 kg","produce",false);fake.shop("soap","Spülmittel","","household",true);
        new LocalFiles(context).clear();new AppPrefs(context).forgetAccount();
        link=new HomeLink(context,fake.http,new LocalFiles(context));HomeLink.replace(link);
    }
    @After public void stop()throws Exception{
        CountDownLatch done=new CountDownLatch(1);link.background(()->{link.home.signOut();done.countDown();});done.await(25,TimeUnit.SECONDS);
        fake.stop();HomeLink.replace(null);
    }
    private void signIn()throws Exception{
        AtomicReference<Exception> problem=new AtomicReference<>();CountDownLatch done=new CountDownLatch(1);
        link.background(()->{try{fake.signIn(link.home,System.currentTimeMillis());}catch(Exception e){problem.set(e);}done.countDown();});
        assertTrue(done.await(25,TimeUnit.SECONDS));if(problem.get()!=null)throw problem.get();
    }
    private <T> T main(Callable<T> work)throws Exception{
        AtomicReference<T> out=new AtomicReference<>();AtomicReference<Exception> problem=new AtomicReference<>();
        device.runOnMainSync(()->{try{out.set(work.call());}catch(Exception e){problem.set(e);}});
        if(problem.get()!=null)throw problem.get();
        return out.get();
    }
    private void until(String what,Callable<Boolean> ready)throws Exception{
        for(int i=0;i<150;i++){if(Boolean.TRUE.equals(main(ready)))return;Thread.sleep(100);}
        fail("Never happened: "+what);
    }
    private static android.app.Activity top(){
        Collection<android.app.Activity> all=ActivityLifecycleMonitorRegistry.getInstance().getActivitiesInStage(Stage.RESUMED);
        return all.isEmpty()?null:all.iterator().next();
    }
    private static boolean shows(List<RowList.Row> rows,String text){for(RowList.Row row:rows)if(row.toString().contains(text))return true;return false;}
    private void picture(String name)throws Exception{
        String folder=InstrumentationRegistry.getArguments().getString("additionalTestOutputDir");
        if(folder==null)return;
        device.waitForIdleSync();Thread.sleep(600);
        Bitmap shot=device.getUiAutomation().takeScreenshot();if(shot==null)return;
        new File(folder).mkdirs();try(FileOutputStream out=new FileOutputStream(new File(folder,name+".png"))){shot.compress(Bitmap.CompressFormat.PNG,100,out);}
    }
    private static View named(View root,String text){
        if(text.contentEquals(root.getContentDescription()==null?"":root.getContentDescription())||root instanceof TextView&&text.contentEquals(((TextView)root).getText()))return root;
        if(root instanceof ViewGroup)for(int i=0;i<((ViewGroup)root).getChildCount();i++){View found=named(((ViewGroup)root).getChildAt(i),text);if(found!=null)return found;}
        return null;
    }

    @Test public void todayShowsTicksAndTakesBack()throws Exception{
        signIn();
        try(ActivityScenario<MainActivity> app=ActivityScenario.launch(MainActivity.class)){
            AtomicReference<MainActivity> ref=new AtomicReference<>();app.onActivity(ref::set);MainActivity host=ref.get();
            // The made-up household has no interface, so the saved screens take its place.
            until("tasks",()->MainActivity.TODAY.equals(host.screen())&&shows(host.today.rows(),"Bad putzen"));
            assertFalse("Tasks of others only on request",main(()->shows(host.today.rows(),"Pflanzen gießen")));
            assertTrue(main(()->shows(host.today.rows(),"Fenster putzen")));assertTrue(main(()->shows(host.today.rows(),"Pfannkuchen")));
            picture("today");
            String label="Bad putzen, Badezimmer · "+context.getString(R.string.minutes_short,30);
            until("drawn",()->named(host.today.view(),label)!=null&&named(host.today.view(),label).getHeight()>0);
            View row=main(()->named(host.today.view(),label));
            assertTrue(row.isClickable());assertTrue(row.getHeight()>=Math.round(48*context.getResources().getDisplayMetrics().density));
            main(row::performClick);
            until("ticked",()->shows(host.today.rows(),"bath:1|Bad putzen|Badezimmer · "+context.getString(R.string.minutes_short,30)+"|true"));
            assertTrue(fake.rows.get(0).getBoolean("done"));
            until("undo",()->named(host.getWindow().getDecorView(),context.getString(R.string.undo))!=null);
            main(()->named(host.getWindow().getDecorView(),context.getString(R.string.undo)).performClick());
            until("taken back",()->!fake.rows.get(0).getBoolean("done"));
        }
    }
    @Test public void shoppingWorksWithoutConnection()throws Exception{
        signIn();
        try(ActivityScenario<MainActivity> app=ActivityScenario.launch(MainActivity.class)){
            AtomicReference<MainActivity> ref=new AtomicReference<>();app.onActivity(ref::set);MainActivity host=ref.get();
            until("saved screens",()->host.panel.fault()!=null);main(()->{host.show(MainActivity.SHOPPING);return null;});
            until("list",()->shows(host.shopping.rows(),"Vollkornbrot"));picture("shopping");
            fake.down=true;CountDownLatch cut=new CountDownLatch(1);link.background(()->{link.home.disconnect();cut.countDown();});assertTrue(cut.await(25,TimeUnit.SECONDS));
            main(()->{((EditText)host.findViewById(R.id.shopping_name)).setText("Haferflocken");((EditText)host.findViewById(R.id.shopping_quantity)).setText("500 g");return host.findViewById(R.id.shopping_add).performClick();});
            until("added offline",()->shows(host.shopping.rows(),"Haferflocken")&&link.home.problem()==Household.Problem.OFFLINE);
            assertEquals("",main(()->((EditText)host.findViewById(R.id.shopping_name)).getText().toString()));
            until("offline note",()->shows(host.shopping.rows(),context.getString(R.string.state_offline)));picture("shopping-offline");
            assertEquals(0,fake.changes.get());
            fake.down=false;main(()->{link.refresh();return null;});
            until("sent",()->fake.changes.get()==1&&link.home.outbox.waiting()==0&&!shows(host.shopping.rows(),context.getString(R.string.shopping_pending)));
        }
    }
    @Test public void signInPageHandsOverOnlyTheCode()throws Exception{
        try(ActivityScenario<MainActivity> app=ActivityScenario.launch(MainActivity.class)){
            until("sign-in",()->top() instanceof SignInActivity);SignInActivity sign=(SignInActivity)main(HouseholdScreensTest::top);
            picture("sign-in");
            EditText field=sign.findViewById(R.id.endpoint_input);TextView status=sign.findViewById(R.id.connection_status);
            main(()->{field.setText("http://home.example.org");return sign.findViewById(R.id.check_address).performClick();});
            assertEquals(context.getString(R.string.sign_in_http),main(()->status.getText().toString()));
            main(()->{field.setText(fake.address+"/lovelace/0");return sign.findViewById(R.id.check_address).performClick();});
            AtomicReference<String> seen=new AtomicReference<>();
            until("page",()->{
                WebView web=web(sign.getWindow().getDecorView());if(web==null)return false;
                WebViewClient own=web.getWebViewClient();
                web.setWebViewClient(new WebViewClient(){
                    @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest request){
                        seen.set(request.getUrl().toString());
                        return page("<title>Home Assistant</title><script>const q=new URLSearchParams(location.search);document.title=String(!!window.alltagshubApp);"
                            +"if(q.get('state'))location.assign(q.get('redirect_uri')+'?code=once&state='+q.get('state')+'&storeToken=true')</script>");
                    }
                    @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest request){return own.shouldOverrideUrlLoading(v,request);}
                    @Override public void onPageStarted(WebView v,String url,Bitmap icon){own.onPageStarted(v,url,icon);}
                });
                web.reload();return true;
            });
            until("signed in",()->top() instanceof MainActivity&&link.home.signedIn()&&link.home.snapshot()!=null);
            assertTrue(seen.get().contains("code_challenge_method=S256"));assertEquals("Alex Beispiel",link.home.name());
        }
    }
    @Test public void theWholeAppIsAlltagshub()throws Exception{
        signIn();
        try(ActivityScenario<MainActivity> app=ActivityScenario.launch(MainActivity.class)){
            AtomicReference<MainActivity> ref=new AtomicReference<>();app.onActivity(ref::set);MainActivity host=ref.get();
            assertTrue("The test device needs a current web view",PanelScreen.supported());
            until("saved screens without an interface",()->MainActivity.TODAY.equals(host.screen())&&host.panel.fault()!=null);
            AtomicReference<String> seen=new AtomicReference<>();
            WebView web=main(()->{
                WebView shown=web(host.panel.view());WebViewClient own=shown.getWebViewClient();
                shown.setWebViewClient(new WebViewClient(){
                    @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest request){
                        if(request.isForMainFrame())seen.set(request.getUrl().toString());
                        return page("<script>const post=m=>alltagshubApp.postMessage(JSON.stringify(m));window.heard=[];"
                            +"alltagshubApp.onmessage=e=>{const m=JSON.parse(e.data);heard.push(m.view||m.type);if(m.type==='token'){window.got=m.value;post({type:'colour',rgb:[17,94,85]});post({type:'ready'})}};"
                            +"post({type:'token'});navigator.wakeLock.request('screen')</script><h1>Alltagshub</h1>");
                    }
                    @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest request){return own.shouldOverrideUrlLoading(v,request);}
                    @Override public void onPageStarted(WebView v,String url,Bitmap icon){own.onPageStarted(v,url,icon);}
                });
                host.openPanel("recipes");
                return shown;
            });
            until("Alltagshub",()->host.panel.ready()&&MainActivity.PANEL.equals(host.screen()));
            assertEquals(Endpoint.app(fake.address,"recipes").toString(),seen.get());
            assertEquals("\""+fake.validAccess+"\"",script(web,"window.got"));
            assertEquals("No second navigation",View.GONE,main(()->host.findViewById(R.id.navigation).getVisibility()).intValue());
            until("colour",()->host.panel.colour()==0xff115e55);
            until("awake",()->(host.getWindow().getAttributes().flags&android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)!=0);
            // Neither another website nor Home Assistant's own pages open inside the app.
            for(String away:new String[]{"https://elsewhere.example/steal","/lovelace","/haushalt_planer","/config/dashboard"}){
                script(web,"location.href='"+away+"'");Thread.sleep(500);
                assertTrue(away,main(()->Endpoint.isApp(fake.address,web.getUrl())));
            }
            main(()->{host.openPanel("week");host.getOnBackPressedDispatcher().onBackPressed();return null;});
            assertEquals("true",script(web,"heard.includes('week')&&heard.includes('back')||null"));
            script(web,"post({type:'settings'})");until("app settings",()->MainActivity.MORE.equals(host.screen()));
            assertEquals(0,main(()->host.getWindow().getAttributes().flags&android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON).intValue());
            main(()->{host.getOnBackPressedDispatcher().onBackPressed();return null;});
            until("back in Alltagshub",()->MainActivity.PANEL.equals(host.screen())&&host.panel.ready());
        }
    }
    @Test public void signingOutRemovesTheHousehold()throws Exception{
        signIn();
        try(ActivityScenario<MainActivity> app=ActivityScenario.launch(MainActivity.class)){
            AtomicReference<MainActivity> ref=new AtomicReference<>();app.onActivity(ref::set);MainActivity host=ref.get();
            main(()->{host.show(MainActivity.MORE);return null;});
            until("more",()->shows(host.more.rows(),FakeHome.HOST));picture("more");
            main(()->{host.signOut();return null;});
            until("sign-in",()->top() instanceof SignInActivity);
            assertTrue(fake.revoked);assertFalse(link.home.signedIn());assertNull(new LocalFiles(context).read("session"));
        }
    }
    @Test public void widgetShowsTheDay()throws Exception{
        signIn();
        View view=main(()->DayWidget.view(context,link.home).apply(context,new android.widget.FrameLayout(context)));
        assertEquals(context.getResources().getQuantityString(R.plurals.tasks_open,3,3),((TextView)view.findViewById(R.id.day_tasks_head)).getText().toString());
        assertEquals("Bad putzen",((TextView)view.findViewById(R.id.day_task_1)).getText().toString());
        assertEquals("Milch · 1 l",((TextView)view.findViewById(R.id.day_item_1)).getText().toString());
    }

    private static WebResourceResponse page(String html){return new WebResourceResponse("text/html","utf-8",new ByteArrayInputStream(("<!doctype html>"+html).getBytes(StandardCharsets.UTF_8)));}
    private static WebView web(View root){
        if(root instanceof WebView)return (WebView)root;
        if(root instanceof ViewGroup)for(int i=0;i<((ViewGroup)root).getChildCount();i++){WebView found=web(((ViewGroup)root).getChildAt(i));if(found!=null)return found;}
        return null;
    }
    /** Waits for a value, because the page and the app talk to each other in the background. */
    private String script(WebView web,String code)throws Exception{
        String value="null";
        for(int i=0;i<40&&"null".equals(value);i++){
            CountDownLatch done=new CountDownLatch(1);AtomicReference<String> out=new AtomicReference<>("null");
            device.runOnMainSync(()->web.evaluateJavascript(code,answer->{out.set(answer);done.countDown();}));
            assertTrue(done.await(10,TimeUnit.SECONDS));value=out.get();
            if(code.contains("location")||code.startsWith("post("))break;
            Thread.sleep(100);
        }
        return value;
    }
}
