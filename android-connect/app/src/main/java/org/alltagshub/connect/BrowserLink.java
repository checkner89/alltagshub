package org.alltagshub.connect;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import com.google.android.material.dialog.MaterialAlertDialogBuilder;

/** Links to other websites. Alltagshub itself never leaves the app, and the browser never receives its session. */
final class BrowserLink {
    private BrowserLink(){}
    static void open(Activity activity,Uri address){
        String scheme=address.getScheme()==null?"":address.getScheme().toLowerCase(java.util.Locale.ROOT);
        // Pages must not start arbitrary apps through intent: or file: links.
        if(!java.util.Arrays.asList("https","http","mailto","tel").contains(scheme))return;
        try{activity.startActivity(new Intent(Intent.ACTION_VIEW,address).addCategory(Intent.CATEGORY_BROWSABLE));}
        catch(ActivityNotFoundException|SecurityException e){
            new MaterialAlertDialogBuilder(activity).setMessage(R.string.no_browser).setPositiveButton(android.R.string.ok,null).show();
        }
    }
}
