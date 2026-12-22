package org.alltagshub.connect;

import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.view.View;
import com.google.android.material.dialog.MaterialAlertDialogBuilder;
import java.util.ArrayList;
import java.util.List;
import java.util.function.IntConsumer;

/** All areas, the few settings of the app, tools of this device and the account. */
final class MoreScreen {
    private static final int[] HOURS={-1,6,7,8,9,10,12,16,18};
    private static final String[] STARTS={AppPrefs.TODAY,AppPrefs.SHOPPING,AppPrefs.PANEL};
    private final MainActivity host;
    private final Ui ui;
    private final RowList list;
    MoreScreen(MainActivity host){this.host=host;ui=new Ui(host);list=new RowList(ui);}
    View view(){return list.view;}
    List<RowList.Row> rows(){return list.rows();}

    private String hour(int hour){
        if(hour<0)return ui.string(R.string.off);
        java.util.Calendar at=java.util.Calendar.getInstance();at.set(java.util.Calendar.HOUR_OF_DAY,hour);at.set(java.util.Calendar.MINUTE,0);
        return android.text.format.DateFormat.getTimeFormat(host).format(at.getTime());
    }
    private String start(String value){return ui.string(AppPrefs.SHOPPING.equals(value)?R.string.nav_shopping:AppPrefs.PANEL.equals(value)?R.string.start_panel:R.string.nav_today);}
    void render(){
        Household home=host.link.home;AppPrefs prefs=new AppPrefs(host);
        String[] areas=host.getResources().getStringArray(R.array.module_names);
        List<RowList.Row> rows=new ArrayList<>();
        rows.add(RowList.head("areas",ui.string(R.string.more_areas),"",null));
        rows.add(RowList.item("all",ui.string(R.string.module_directory),ui.string(R.string.more_areas_text),()->area(areas,index->host.openPanel(Endpoint.VIEWS.get(index)))));
        rows.add(RowList.item("pin",ui.string(R.string.shortcut_pin),ui.string(R.string.shortcut_pin_text),()->area(areas,index->pin(areas,index))));
        rows.add(RowList.head("app",ui.string(R.string.more_app),"",null));
        rows.add(RowList.item("start",ui.string(R.string.start_title),start(prefs.start()),()->{
            String[] names=new String[STARTS.length];int now=0;for(int i=0;i<names.length;i++){names[i]=start(STARTS[i]);if(STARTS[i].equals(prefs.start()))now=i;}
            pick(R.string.start_title,names,now,index->{prefs.start(STARTS[index]);render();});
        }));
        rows.add(RowList.item("overview",ui.string(R.string.overview_title),prefs.overview()<0?ui.string(R.string.overview_off):ui.string(R.string.overview_on,hour(prefs.overview())),()->{
            String[] names=new String[HOURS.length];int now=0;for(int i=0;i<names.length;i++){names[i]=hour(HOURS[i]);if(HOURS[i]==prefs.overview())now=i;}
            pick(R.string.overview_title,names,now,index->host.overview(HOURS[index]));
        }));
        rows.add(RowList.head("device",ui.string(R.string.more_device),"",null));
        rows.add(RowList.item("tools",ui.string(R.string.device_tools),ui.string(R.string.device_tools_help),()->host.startActivity(new Intent(host,DeviceToolsActivity.class))));
        rows.add(RowList.head("account",ui.string(R.string.more_account),"",null));
        rows.add(RowList.item("who",home.name().isEmpty()?ui.string(R.string.signed_in):ui.string(R.string.signed_in_as,home.name()),
            home.server()==null?"":home.server().getHost()+(home.loadedAt()>0?" · "+ui.string(R.string.loaded_at,TodayScreen.when(home.loadedAt())):""),null));
        rows.add(RowList.item("browser",ui.string(R.string.open_in_browser),ui.string(R.string.open_in_browser_text),()->{if(home.server()!=null)BrowserLink.tab(host,Endpoint.panel(home.server().toASCIIString()));}));
        rows.add(RowList.item("signout",ui.string(R.string.sign_out),ui.string(R.string.sign_out_text),this::signOut));
        rows.add(RowList.head("help",ui.string(R.string.more_help),"",null));
        rows.add(RowList.item("diagnostics",ui.string(R.string.diagnostics),ui.string(R.string.diagnostics_text),this::diagnostics));
        rows.add(RowList.item("feedback",ui.string(R.string.feedback),"",()->new MaterialAlertDialogBuilder(host).setTitle(R.string.feedback).setMessage(R.string.feedback_privacy)
            .setNegativeButton(android.R.string.cancel,null).setPositiveButton(R.string.open_feedback,(d,w)->BrowserLink.open(host,Uri.parse(BetaInfo.feedback().toASCIIString()))).show()));
        rows.add(RowList.item("version",ui.string(R.string.version_label,BuildConfig.VERSION_NAME),"",null));
        list.show(rows);
    }
    private void pick(int title,String[] names,int now,IntConsumer chosen){
        new MaterialAlertDialogBuilder(host).setTitle(title).setSingleChoiceItems(names,now,(d,index)->{d.dismiss();chosen.accept(index);}).setNegativeButton(android.R.string.cancel,null).show();
    }
    private void area(String[] labels,IntConsumer chosen){
        String[] groups=host.getResources().getStringArray(R.array.module_groups);
        new MaterialAlertDialogBuilder(host).setTitle(R.string.module_directory).setItems(groups,(d,group)->{
            int[] indexes=ModuleDirectory.groups()[group];String[] names=new String[indexes.length];
            for(int i=0;i<indexes.length;i++)names[i]=labels[indexes[i]];
            new MaterialAlertDialogBuilder(host).setTitle(groups[group]).setItems(names,(dialog,item)->chosen.accept(indexes[item])).setNegativeButton(android.R.string.cancel,null).show();
        }).setNegativeButton(android.R.string.cancel,null).show();
    }
    private void pin(String[] labels,int index){
        android.content.pm.ShortcutManager manager=host.getSystemService(android.content.pm.ShortcutManager.class);
        try{
            String route=Endpoint.VIEWS.get(index);
            Intent intent=new Intent(host,MainActivity.class).setAction(QuickAccessWidget.ACTION).putExtra(QuickAccessWidget.EXTRA,route);
            if(manager!=null&&manager.isRequestPinShortcutSupported()&&manager.requestPinShortcut(new android.content.pm.ShortcutInfo.Builder(host,"area-"+route)
                .setShortLabel(labels[index]).setIcon(android.graphics.drawable.Icon.createWithResource(host,R.mipmap.ic_launcher)).setIntent(intent).build(),null))return;
        }catch(RuntimeException e){/* Same message as an unsupported launcher. */}
        host.say(ui.string(R.string.native_unavailable),0,null);
    }
    private void signOut(){
        int waiting=host.link.home.outbox.waiting();
        String text=ui.string(R.string.sign_out_confirm)+(waiting>0?"\n\n"+host.getResources().getQuantityString(R.plurals.sign_out_waiting,waiting,waiting):"");
        new MaterialAlertDialogBuilder(host).setTitle(R.string.sign_out).setMessage(text).setNegativeButton(android.R.string.cancel,null)
            .setPositiveButton(R.string.sign_out,(d,w)->host.signOut()).show();
    }
    private void diagnostics(){
        android.content.pm.PackageInfo web=androidx.webkit.WebViewCompat.getCurrentWebViewPackage(host);
        String report=BetaInfo.report(BuildConfig.VERSION_NAME,Build.VERSION.SDK_INT,web==null?"":web.versionName,PanelScreen.supported(),host.link.home.signedIn(),host.link.home.problem());
        new MaterialAlertDialogBuilder(host).setTitle(R.string.diagnostics).setMessage(ui.string(R.string.diagnostic_privacy)+"\n\n"+report)
            .setNegativeButton(android.R.string.cancel,null).setPositiveButton(R.string.copy_diagnostics,(d,w)->{
                ClipboardManager clipboard=(ClipboardManager)host.getSystemService(Context.CLIPBOARD_SERVICE);
                if(clipboard!=null){clipboard.setPrimaryClip(ClipData.newPlainText("Alltagshub diagnostics",report));host.say(ui.string(R.string.diagnostics_copied),0,null);}
            }).show();
    }
}
