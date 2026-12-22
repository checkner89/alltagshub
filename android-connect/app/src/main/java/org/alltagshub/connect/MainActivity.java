package org.alltagshub.connect;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.ColorStateList;
import android.os.Build;
import android.os.Bundle;
import android.view.Menu;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import androidx.activity.ComponentActivity;
import androidx.activity.OnBackPressedCallback;
import com.google.android.material.bottomnavigation.BottomNavigationView;
import com.google.android.material.dialog.MaterialAlertDialogBuilder;
import com.google.android.material.navigation.NavigationBarView;
import com.google.android.material.snackbar.Snackbar;
import java.util.List;

/** The app: today and shopping as native screens, the complete Alltagshub, and everything else under More. */
public final class MainActivity extends ComponentActivity {
    static final String MORE="more";
    private static final String TAB_ACTION="org.alltagshub.connect.OPEN_TAB",TAB="tab";
    private static final int SCAN=420,NOTIFY=421;
    private static final String[] TABS={AppPrefs.TODAY,AppPrefs.SHOPPING,AppPrefs.PANEL,MORE};
    private static final int[] IDS={R.id.nav_today,R.id.nav_shopping,R.id.nav_panel,R.id.nav_more};
    HomeLink link;
    private Ui ui;
    private FrameLayout body;
    private LinearLayout root;
    private TextView title;
    private View header;
    private BottomNavigationView nav;
    TodayScreen today;
    ShoppingScreen shopping;
    MoreScreen more;
    PanelScreen panel;
    private String tab="",view;
    private boolean leaving;
    private final Runnable draw=this::render;

    /** Only fixed names, so another app can at most choose a tab. */
    static Intent open(Context context,String tab){
        return new Intent(context,MainActivity.class).setAction(TAB_ACTION).putExtra(TAB,tab)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);
    }
    @Override protected void onCreate(Bundle state){
        super.onCreate(state);
        link=HomeLink.get(this);ui=new Ui(this);
        root=ui.column();root.setBackgroundColor(ui.color(R.color.ground));Ui.insets(root);
        title=ui.heading("",Ui.TITLE);LinearLayout top=ui.line();top.setPadding(ui.dp(20),ui.dp(12),ui.dp(20),ui.dp(4));top.addView(title,Ui.grow());header=top;
        root.addView(top,Ui.wide());
        today=new TodayScreen(this);shopping=new ShoppingScreen(this);more=new MoreScreen(this);panel=new PanelScreen(this);
        body=ui.frame();for(View screen:screens()){screen.setVisibility(View.GONE);body.addView(screen,new FrameLayout.LayoutParams(-1,-1));}
        root.addView(body,new LinearLayout.LayoutParams(-1,0,1));root.addView(nav=nav(),Ui.wide());setContentView(root);
        for(View wide:new View[]{today.view(),shopping.view(),more.view()})ui.limitWidth(wide,0);
        getOnBackPressedDispatcher().addCallback(this,new OnBackPressedCallback(true){
            @Override public void handleOnBackPressed(){
                if(AppPrefs.PANEL.equals(tab)&&panel.back())return;
                if(!AppPrefs.TODAY.equals(tab))show(AppPrefs.TODAY);else finish();
            }
        });
        String chosen=state==null?null:state.getString(TAB);
        if(chosen!=null)show(chosen);else{show(new AppPrefs(this).start());route(getIntent());shortcuts();}
    }
    /** Long press on the app icon. Set by the app because the package name differs in test builds. */
    private void shortcuts(){
        android.content.pm.ShortcutManager manager=getSystemService(android.content.pm.ShortcutManager.class);
        if(manager==null)return;
        java.util.List<android.content.pm.ShortcutInfo> all=new java.util.ArrayList<>();
        int[] labels={R.string.nav_today,R.string.nav_shopping},icons={R.drawable.ic_today,R.drawable.ic_shopping};
        for(int i=0;i<labels.length;i++)all.add(new android.content.pm.ShortcutInfo.Builder(this,"tab-"+TABS[i]).setShortLabel(getString(labels[i])).setRank(i)
            .setIcon(android.graphics.drawable.Icon.createWithResource(this,icons[i]).setTint(ui.color(R.color.brand))).setIntent(open(this,TABS[i])).build());
        try{manager.setDynamicShortcuts(all);}catch(RuntimeException e){/* The launcher allows no more changes right now. */}
    }
    private View[] screens(){return new View[]{today.view(),shopping.view(),panel.view(),more.view()};}
    private BottomNavigationView nav(){
        BottomNavigationView bar=new BottomNavigationView(this);bar.setId(R.id.navigation);
        int[] labels={R.string.nav_today,R.string.nav_shopping,R.string.nav_panel,R.string.nav_more},icons={R.drawable.ic_today,R.drawable.ic_shopping,R.drawable.ic_home,R.drawable.ic_more};
        for(int i=0;i<TABS.length;i++)bar.getMenu().add(Menu.NONE,IDS[i],i,labels[i]).setIcon(icons[i]);
        bar.setLabelVisibilityMode(NavigationBarView.LABEL_VISIBILITY_LABELED);bar.setBackgroundColor(ui.color(R.color.surface));
        ColorStateList colors=new ColorStateList(new int[][]{{android.R.attr.state_checked},{}},new int[]{ui.color(R.color.accent),ui.color(R.color.muted)});
        bar.setItemIconTintList(colors);bar.setItemTextColor(colors);bar.setItemActiveIndicatorColor(ColorStateList.valueOf(ui.color(R.color.accent_soft)));
        // The window already keeps its content clear of the system bars.
        androidx.core.view.ViewCompat.setOnApplyWindowInsetsListener(bar,(v,insets)->insets);
        bar.setOnItemSelectedListener(item->{for(int i=0;i<IDS.length;i++)if(IDS[i]==item.getItemId())show(TABS[i]);return true;});
        return bar;
    }
    String tab(){return tab;}
    void openPanel(String area){view=area;show(AppPrefs.PANEL);}
    void show(String next){
        int index=java.util.Arrays.asList(TABS).indexOf(next);if(index<0)return;
        boolean moved=!next.equals(tab);tab=next;
        View[] screens=screens();for(int i=0;i<screens.length;i++)screens[i].setVisibility(i==index?View.VISIBLE:View.GONE);
        boolean whole=AppPrefs.PANEL.equals(next);
        // Alltagshub brings its own navigation. Two bars on top of each other would only take away space.
        header.setVisibility(whole?View.GONE:View.VISIBLE);nav.setVisibility(whole?View.GONE:View.VISIBLE);
        // Marks the tab without reporting it as a new tap.
        nav.getMenu().findItem(IDS[index]).setChecked(true);
        if(moved)panel.visible(whole);
        if(moved&&getCurrentFocus()!=null){
            android.view.inputmethod.InputMethodManager keys=getSystemService(android.view.inputmethod.InputMethodManager.class);
            if(keys!=null)keys.hideSoftInputFromWindow(root.getWindowToken(),0);
        }
        render();
    }
    private void render(){
        if(!link.ready()||leaving)return;
        if(!link.home.signedIn()){leaving=true;panel.forget();startActivity(new Intent(this,SignInActivity.class));finish();return;}
        if(AppPrefs.PANEL.equals(tab)){
            if(view!=null||!panel.started()){
                String area=view;view=null;panel.open(area);
                AppPrefs prefs=new AppPrefs(this);
                if(!prefs.panelHint()){prefs.panelHintShown();say(getString(R.string.panel_hint),0,null);}
            }
            return;
        }
        if(AppPrefs.TODAY.equals(tab)){title.setText(day());today.render();}
        else if(AppPrefs.SHOPPING.equals(tab)){title.setText(R.string.nav_shopping);shopping.render();}
        else{title.setText(R.string.nav_more);more.render();}
    }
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
    private void route(Intent intent){
        if(intent==null)return;
        String area=QuickAccessWidget.selectedRoute(intent),wanted=null;
        try{if(TAB_ACTION.equals(intent.getAction()))wanted=intent.getStringExtra(TAB);}catch(RuntimeException malformed){return;}
        if("my-tasks".equals(area))show(AppPrefs.TODAY);
        else if("shopping".equals(area))show(AppPrefs.SHOPPING);
        else if(area!=null)openPanel(area);
        else if(wanted!=null)show(wanted);
    }
    @Override protected void onNewIntent(Intent intent){super.onNewIntent(intent);setIntent(intent);route(intent);}
    @Override protected void onSaveInstanceState(Bundle out){super.onSaveInstanceState(out);out.putString(TAB,tab);}
    @Override protected void onStart(){super.onStart();link.listen(draw);link.visible(true);if(AppPrefs.PANEL.equals(tab))panel.visible(true);render();}
    @Override protected void onStop(){panel.visible(false);link.visible(false);link.unlisten(draw);super.onStop();}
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
