package org.alltagshub.connect;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.ColorStateList;
import android.content.res.Configuration;
import android.os.Build;
import android.os.Bundle;
import android.view.Menu;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import androidx.activity.ComponentActivity;
import androidx.activity.OnBackPressedCallback;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.google.android.material.bottomnavigation.BottomNavigationView;
import com.google.android.material.button.MaterialButton;
import com.google.android.material.navigation.NavigationBarView;
import com.google.android.material.snackbar.Snackbar;

/**
 * The app is Alltagshub: its complete interface fills the screen. Only while the household cannot be reached,
 * today's tasks and the shopping list take its place, and they step aside again as soon as Alltagshub is back.
 */
public final class MainActivity extends ComponentActivity {
    static final String PANEL="panel",TODAY="today",SHOPPING="shopping",MORE="more";
    private static final int SCAN=420,NOTIFY=421;
    private static final long PAUSE=15_000;
    private static final String[] SCREENS={PANEL,TODAY,SHOPPING,MORE};
    HomeLink link;
    private Ui ui;
    private FrameLayout body;
    private LinearLayout root;
    private TextView title;
    private View header;
    private MaterialButton back,settings;
    private BottomNavigationView nav;
    TodayScreen today;
    ShoppingScreen shopping;
    MoreScreen more;
    PanelScreen panel;
    private String screen="",area;
    private boolean leaving,watching,started;
    private long tried;
    private int built;
    private final Runnable draw=this::render;

    /** Only the fixed names of areas, so another app can at most choose which one opens. */
    static Intent open(Context context,String view){
        return new Intent(context,MainActivity.class).setAction(QuickAccessWidget.ACTION).putExtra(QuickAccessWidget.EXTRA,view)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);
    }
    @Override protected void onCreate(Bundle state){
        super.onCreate(state);
        link=HomeLink.get(this);panel=new PanelScreen(this);build();
        getOnBackPressedDispatcher().addCallback(this,new OnBackPressedCallback(true){
            @Override public void handleOnBackPressed(){
                if(MORE.equals(screen))show(panel.fault()==null?PANEL:TODAY);
                else if(SHOPPING.equals(screen))show(TODAY);
                else if(!PANEL.equals(screen)||!panel.back())leave();
            }
        });
        if(state==null)area=QuickAccessWidget.selectedRoute(getIntent());
        show(PANEL);shortcuts();
    }
    /** Everything except Alltagshub itself, which keeps running when the device changes to its dark colours. */
    private void build(){
        ui=new Ui(this);built=ui.color(R.color.ground);
        if(panel.view().getParent()!=null)((ViewGroup)panel.view().getParent()).removeView(panel.view());
        root=ui.column();root.setBackgroundColor(ui.color(R.color.ground));Ui.insets(root);
        LinearLayout top=ui.line();top.setPadding(ui.dp(20),ui.dp(8),ui.dp(20),ui.dp(4));top.setMinimumHeight(ui.dp(60));header=top;
        top.addView(back=ui.icon(R.drawable.ic_back,R.string.back,()->getOnBackPressedDispatcher().onBackPressed()));
        // The arrow lines up with the cards below, not its larger tap area.
        ((LinearLayout.LayoutParams)back.getLayoutParams()).setMarginStart(ui.dp(-12));
        title=ui.heading("",Ui.TITLE);top.addView(title,Ui.grow());
        top.addView(settings=ui.icon(R.drawable.ic_settings,R.string.app_settings,()->show(MORE)));
        root.addView(top,Ui.wide());
        today=new TodayScreen(this);shopping=new ShoppingScreen(this);more=new MoreScreen(this);
        body=ui.frame();for(View view:views())body.addView(view,new FrameLayout.LayoutParams(-1,-1));
        root.addView(body,new LinearLayout.LayoutParams(-1,0,1));root.addView(nav=nav(),Ui.wide());setContentView(root);
        ui.limitWidth(top,20);ui.limitWidth(today.view(),16);ui.limitWidth(shopping.view(),0);ui.limitWidth(more.view(),16);
    }
    @Override public void onConfigurationChanged(Configuration config){
        super.onConfigurationChanged(config);
        if(ui.color(R.color.ground)==built)return;
        getTheme().applyStyle(R.style.AlltagshubTheme,true);
        String now=screen;screen="";build();show(now);
    }
    /** Long press on the app icon. Set by the app because the package name differs in test builds. */
    private void shortcuts(){
        android.content.pm.ShortcutManager manager=getSystemService(android.content.pm.ShortcutManager.class);
        if(manager==null)return;
        java.util.List<android.content.pm.ShortcutInfo> all=new java.util.ArrayList<>();
        int[] labels={R.string.nav_tasks,R.string.nav_shopping},icons={R.drawable.ic_today,R.drawable.ic_shopping};String[] areas={"my-tasks","shopping"};
        for(int i=0;i<labels.length;i++)all.add(new android.content.pm.ShortcutInfo.Builder(this,"quick-"+areas[i]).setShortLabel(getString(labels[i])).setRank(i)
            .setIcon(android.graphics.drawable.Icon.createWithResource(this,icons[i])).setIntent(open(this,areas[i])).build());
        try{manager.setDynamicShortcuts(all);}catch(RuntimeException e){/* The launcher allows no more changes right now. */}
    }
    private View[] views(){return new View[]{panel.view(),today.view(),shopping.view(),more.view()};}
    private BottomNavigationView nav(){
        BottomNavigationView bar=new BottomNavigationView(this);bar.setId(R.id.navigation);
        bar.getMenu().add(Menu.NONE,R.id.nav_today,0,R.string.nav_today).setIcon(R.drawable.ic_today);
        bar.getMenu().add(Menu.NONE,R.id.nav_shopping,1,R.string.nav_shopping).setIcon(R.drawable.ic_shopping);
        bar.setLabelVisibilityMode(NavigationBarView.LABEL_VISIBILITY_LABELED);bar.setBackgroundColor(ui.color(R.color.surface));
        ColorStateList colors=new ColorStateList(new int[][]{{android.R.attr.state_checked},{}},new int[]{ui.color(R.color.accent),ui.color(R.color.muted)});
        bar.setItemIconTintList(colors);bar.setItemTextColor(colors);bar.setItemActiveIndicatorColor(ColorStateList.valueOf(ui.color(R.color.accent_soft)));
        // The window already keeps its content clear of the system bars.
        androidx.core.view.ViewCompat.setOnApplyWindowInsetsListener(bar,(v,insets)->insets);
        bar.setOnItemSelectedListener(item->{show(item.getItemId()==R.id.nav_shopping?SHOPPING:TODAY);return true;});
        return bar;
    }
    String screen(){return screen;}
    void openPanel(String view){area=view;show(PANEL);}
    void show(String next){
        int index=java.util.Arrays.asList(SCREENS).indexOf(next);if(index<0)return;
        boolean moved=!next.equals(screen);screen=next;
        View[] views=views();for(int i=0;i<views.length;i++)views[i].setVisibility(i==index?View.VISIBLE:View.GONE);
        boolean whole=PANEL.equals(next),app=MORE.equals(next);
        // Alltagshub brings its own header and navigation.
        header.setVisibility(whole?View.GONE:View.VISIBLE);nav.setVisibility(whole||app?View.GONE:View.VISIBLE);
        back.setVisibility(app?View.VISIBLE:View.GONE);settings.setVisibility(app?View.GONE:View.VISIBLE);
        // Marks the screen without reporting it as a new tap.
        if(!whole&&!app)nav.getMenu().findItem(SHOPPING.equals(next)?R.id.nav_shopping:R.id.nav_today).setChecked(true);
        if(moved){
            panel.visible(whole&&started);
            if(getCurrentFocus()!=null&&!whole){
                android.view.inputmethod.InputMethodManager keys=getSystemService(android.view.inputmethod.InputMethodManager.class);
                if(keys!=null)keys.hideSoftInputFromWindow(root.getWindowToken(),0);
            }
        }
        colours();render();
    }
    /** The bars of the device take the colour of Alltagshub, so nothing around it looks like another app. */
    void colours(){
        int own=PANEL.equals(screen)?panel.colour():0,colour=own==0?ui.color(R.color.ground):own;
        root.setBackgroundColor(colour);
        WindowInsetsControllerCompat bars=WindowCompat.getInsetsController(getWindow(),getWindow().getDecorView());
        bars.setAppearanceLightStatusBars(PanelBridge.light(colour));bars.setAppearanceLightNavigationBars(PanelBridge.light(colour));
    }
    private void render(){
        if(!link.ready()||leaving)return;
        if(!link.home.signedIn()){leaving=true;panel.forget();startActivity(new Intent(this,SignInActivity.class));finish();return;}
        if(PANEL.equals(screen)){String wanted=area;area=null;if(wanted!=null||!panel.ready())open(wanted);return;}
        // The household answers again: load Alltagshub behind the saved screens.
        if(started&&panel.fault()!=null&&panel.fault()!=PanelScreen.Fault.WEB_VIEW&&link.home.problem()==Household.Problem.NONE
            &&android.os.SystemClock.elapsedRealtime()-tried>PAUSE)open(null);
        if(TODAY.equals(screen)){title.setText(day());today.render();}
        else if(SHOPPING.equals(screen)){title.setText(R.string.nav_shopping);shopping.render();}
        else{title.setText(R.string.app_settings);more.render();}
    }
    private void open(String view){if(!panel.loading()||view!=null){tried=android.os.SystemClock.elapsedRealtime();panel.open(view);}}
    /** For the button on the saved screens. */
    void again(){link.refresh();open(null);render();}
    void panelReady(){
        // Its own connection does the rest. A second one next to it would only cost battery.
        watch(false);
        if(PANEL.equals(screen)){colours();return;}
        if(MORE.equals(screen))return;
        if(shopping.typing()||!hasWindowFocus())say(getString(R.string.panel_back),R.string.open_panel,()->show(PANEL));
        else show(PANEL);
    }
    void panelFailed(){
        watch(started);
        if(PANEL.equals(screen))show(TODAY);else render();
        body.removeCallbacks(draw);body.postDelayed(draw,PAUSE+500);
    }
    /** Android ended the page to free memory. Load it again where it is needed. */
    void panelStopped(){watch(started);if(PANEL.equals(screen)&&started)open(null);}
    /** Like the home button: Alltagshub stays loaded and is there again at once. */
    void leave(){moveTaskToBack(true);}
    private void watch(boolean on){if(on!=watching){watching=on;link.visible(on);}}
    /** One look at the household, so that widget and saved screens know what is new. */
    private void glance(){watch(true);watch(false);}

    private String day(){
        String pattern=android.text.format.DateFormat.getBestDateTimePattern(java.util.Locale.getDefault(),"EEEE d MMMM");
        return new java.text.SimpleDateFormat(pattern,java.util.Locale.getDefault()).format(new java.util.Date());
    }
    void say(String text,int action,Runnable run){
        Snackbar bar=Snackbar.make(body,text,action==0?Snackbar.LENGTH_LONG:6_000);
        if(action!=0)bar.setAction(action,v->run.run());
        bar.setTextMaxLines(4);bar.show();
    }
    void scan(){startActivityForResult(new Intent(this,LiveScanActivity.class),SCAN);}
    void signOut(){
        panel.forget();SyncJob.clear(this);new AppPrefs(this).forgetAccount();
        Context app=getApplicationContext();
        link.signOut(confirmed->{
            SyncJob.plan(app);DayWidget.update(app);
            if(!confirmed)android.widget.Toast.makeText(app,R.string.sign_out_unconfirmed,android.widget.Toast.LENGTH_LONG).show();
        });
    }
    /** Asks for the notification permission first if Android wants that. */
    void overview(int hour){
        new AppPrefs(this).overview(hour);
        if(hour>=0&&Build.VERSION.SDK_INT>=33&&checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED)
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},NOTIFY);
        else if(hour>=0&&!SyncJob.canNotify(this))say(getString(R.string.reminder_blocked),0,null);
        // Today's overview has passed or was never wanted. The next one is the chosen hour.
        SyncJob.plan(this);render();
    }
    @Override protected void onNewIntent(Intent intent){
        super.onNewIntent(intent);setIntent(intent);
        String wanted=QuickAccessWidget.selectedRoute(intent);if(wanted!=null)openPanel(wanted);
    }
    @Override protected void onStart(){
        super.onStart();started=true;link.listen(draw);
        if(panel.ready())glance();else watch(true);
        if(PANEL.equals(screen))panel.visible(true);
        render();
    }
    @Override protected void onStop(){
        started=false;panel.visible(false);
        if(panel.ready())glance();
        watch(false);link.unlisten(draw);super.onStop();
    }
    @Override protected void onDestroy(){panel.close();super.onDestroy();}
    @Override protected void onActivityResult(int code,int result,Intent data){
        super.onActivityResult(code,result,data);
        if(code==SCAN){
            String text=result==RESULT_OK&&data!=null?data.getStringExtra(LiveScanActivity.RESULT):null;
            if(text!=null&&!text.trim().isEmpty())shopping.scanned(text.trim());
        }else panel.result(code,result,data);
    }
    @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] results){
        super.onRequestPermissionsResult(code,permissions,results);
        boolean granted=results.length>0&&results[0]==PackageManager.PERMISSION_GRANTED;
        if(code==NOTIFY){if(!granted){new AppPrefs(this).overview(-1);SyncJob.plan(this);say(getString(R.string.reminder_blocked),0,null);}render();}
        else panel.permission(code,granted);
    }
}
