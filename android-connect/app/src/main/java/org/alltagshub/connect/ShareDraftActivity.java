package org.alltagshub.connect;

import android.app.Activity;
import androidx.appcompat.app.AlertDialog;
import android.content.Intent;
import android.os.Bundle;
import android.view.WindowManager;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.Toast;
import java.util.List;

/** Public share entry point. Shows what arrived and does nothing until the person chooses. */
public final class ShareDraftActivity extends Activity {
    private AlertDialog dialog;
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        String incoming=SharedText.from(getIntent());
        setIntent(new Intent());
        if(incoming==null){
            dialog=new com.google.android.material.dialog.MaterialAlertDialogBuilder(this).setMessage(R.string.native_invalid_text)
                .setPositiveButton(android.R.string.ok,(d,w)->finish()).setOnCancelListener(d->finish()).show();
            return;
        }
        HomeLink link=HomeLink.get(this);
        // The session is decrypted in the background right after a cold start.
        if(link.ready())choose(link,incoming);
        else link.background(()->link.onMain(()->{if(!isFinishing()&&!isDestroyed())choose(link,incoming);}));
    }
    private void choose(HomeLink link,String incoming){
        // Preview before the user elects to import. No file, network or clipboard access here.
        String preview=incoming.length()>1000?incoming.substring(0,1000)+"…":incoming;
        Ui ui=new Ui(this);LinearLayout box=ui.column();box.setPadding(ui.dp(24),ui.dp(12),ui.dp(24),ui.dp(8));
        box.addView(ui.text(preview,Ui.BODY,R.color.ink),Ui.wide());
        box.addView(ui.text(getString(R.string.native_share_receive_help),Ui.SECOND,R.color.muted),ui.wide(12));
        Snapshot now=link.home.snapshot();
        List<String> lines=SharedLines.parse(incoming);
        if(link.home.signedIn()&&now!=null&&now.shoppingEnabled&&now.can("shopping_add")&&!lines.isEmpty())
            box.addView(ui.button(R.string.share_shopping,true,()->shopping(link,lines)),ui.wide(12));
        box.addView(ui.button(R.string.native_share_recipe,false,()->recipe(incoming)),ui.wide(4));
        box.addView(ui.button(R.string.share_draft,false,()->{
            startActivity(new Intent(this,NativeToolsActivity.class).putExtra(NativeToolsActivity.DRAFT_EXTRA,incoming));
            finish();
        }),ui.wide(4));
        ScrollView scroll=new ScrollView(this);scroll.addView(box);
        dialog=new com.google.android.material.dialog.MaterialAlertDialogBuilder(this).setTitle(R.string.native_share_receive).setView(scroll)
            .setNegativeButton(android.R.string.cancel,(d,w)->finish()).setOnCancelListener(d->finish()).show();
    }
    private void shopping(HomeLink link,List<String> lines){
        dialog.setOnCancelListener(null);dialog.dismiss();
        boolean[] chosen=new boolean[lines.size()];java.util.Arrays.fill(chosen,true);
        dialog=new com.google.android.material.dialog.MaterialAlertDialogBuilder(this).setTitle(R.string.share_shopping)
            .setMultiChoiceItems(lines.toArray(new String[0]),chosen,(d,index,on)->chosen[index]=on)
            .setNegativeButton(android.R.string.cancel,(d,w)->finish()).setOnCancelListener(d->finish())
            .setPositiveButton(R.string.shopping_add,(d,w)->{
                int[] open={0},kept={0};
                for(int i=0;i<chosen.length;i++)if(chosen[i])open[0]++;
                if(open[0]==0){finish();return;}
                for(int i=0;i<chosen.length;i++)if(chosen[i])link.addShopping(lines.get(i),"","",ok->{
                    if(ok)kept[0]++;
                    if(--open[0]>0)return;
                    Toast.makeText(getApplicationContext(),getResources().getQuantityString(R.plurals.share_added,kept[0],kept[0]),Toast.LENGTH_LONG).show();
                    SyncJob.plan(getApplicationContext());finish();
                });
            }).show();
    }
    private void recipe(String incoming){
        android.content.ClipboardManager clipboard=(android.content.ClipboardManager)getSystemService(CLIPBOARD_SERVICE);
        if(clipboard==null){finish();return;}
        android.content.ClipData clip=android.content.ClipData.newPlainText("Alltagshub recipe",incoming);
        android.os.PersistableBundle extras=new android.os.PersistableBundle();
        extras.putBoolean("android.content.extra.IS_SENSITIVE",true);
        clip.getDescription().setExtras(extras);
        clipboard.setPrimaryClip(clip);
        startActivity(new Intent(this,MainActivity.class).setAction(QuickAccessWidget.ACTION).putExtra(QuickAccessWidget.EXTRA,"recipes"));
        finish();
    }
    @Override protected void onDestroy(){if(dialog!=null)dialog.dismiss();super.onDestroy();}
}
