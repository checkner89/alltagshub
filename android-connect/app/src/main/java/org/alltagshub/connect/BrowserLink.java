package org.alltagshub.connect;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import androidx.browser.customtabs.CustomTabsClient;
import androidx.browser.customtabs.CustomTabsIntent;
import com.google.android.material.dialog.MaterialAlertDialogBuilder;
import java.net.URI;

/** Everything that leaves the app for a browser. The browser never receives the session of this app. */
final class BrowserLink {
    private BrowserLink(){}
    /** Alltagshub in a browser tab, for people who prefer to sign in there. */
    static void tab(Activity activity,URI address){
        try{
            String browser=CustomTabsClient.getPackageName(activity,null);
            if(browser!=null){
                CustomTabsIntent tab=new CustomTabsIntent.Builder().setShowTitle(true).setUrlBarHidingEnabled(false)
                    .setShareState(CustomTabsIntent.SHARE_STATE_OFF).build();
                tab.intent.setPackage(browser);
                tab.launchUrl(activity,Uri.parse(address.toASCIIString()));
                return;
            }
        }catch(ActivityNotFoundException|SecurityException e){/* Any other browser will do. */}
        open(activity,Uri.parse(address.toASCIIString()));
    }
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
