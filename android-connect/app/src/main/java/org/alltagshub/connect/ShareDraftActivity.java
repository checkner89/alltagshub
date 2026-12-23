package org.alltagshub.connect;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.os.Bundle;
import android.view.WindowManager;

/** Public share entry point separated from private tools and connection activity. */
public final class ShareDraftActivity extends Activity {
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        String incoming=SharedText.from(getIntent());
        setIntent(new Intent());
        if(incoming==null){
            new AlertDialog.Builder(this).setMessage(R.string.native_invalid_text)
                .setPositiveButton(android.R.string.ok,(d,w)->finish()).setOnCancelListener(d->finish()).show();
            return;
        }
        // Preview before the user elects to import. No file, network or clipboard access here.
        String preview=incoming.length()>1000?incoming.substring(0,1000)+"…":incoming;
        new AlertDialog.Builder(this).setTitle(R.string.native_share_receive)
            .setMessage(getString(R.string.native_share_receive_help)+"\n\n"+preview)
            .setNegativeButton(android.R.string.cancel,(d,w)->finish())
            .setNeutralButton(R.string.native_share_recipe,(d,w)->{
                android.content.ClipboardManager clipboard=(android.content.ClipboardManager)getSystemService(CLIPBOARD_SERVICE);
                if(clipboard==null){finish();return;}
                android.content.ClipData clip=android.content.ClipData.newPlainText("Alltagshub recipe",incoming);
                android.os.PersistableBundle extras=new android.os.PersistableBundle();
                extras.putBoolean("android.content.extra.IS_SENSITIVE",true);
                clip.getDescription().setExtras(extras);
                clipboard.setPrimaryClip(clip);
                startActivity(new Intent(this,MainActivity.class).setAction(QuickAccessWidget.ACTION).putExtra(QuickAccessWidget.EXTRA,"recipes"));
                finish();
            })
            .setPositiveButton(R.string.native_accept,(d,w)->{
                startActivity(new Intent(this,NativeToolsActivity.class).putExtra(NativeToolsActivity.DRAFT_EXTRA,incoming));
                finish();
            }).setOnCancelListener(d->finish()).show();
    }
}
