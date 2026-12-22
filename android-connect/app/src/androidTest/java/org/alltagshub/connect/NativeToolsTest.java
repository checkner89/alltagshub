package org.alltagshub.connect;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.widget.Spinner;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

@RunWith(AndroidJUnit4.class)
public class NativeToolsTest {
    @Test public void scheduleReplaceCancelAndIgnoreStaleReminder() {
        var instrumentation=InstrumentationRegistry.getInstrumentation();
        Context c=instrumentation.getTargetContext();
        if(Build.VERSION.SDK_INT>=33&&c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED)
            instrumentation.getUiAutomation().grantRuntimePermission(c.getPackageName(),Manifest.permission.POST_NOTIFICATIONS);
        instrumentation.runOnMainSync(()->{
            LocalReminder.cancel(c);
            try {
                assertTrue(LocalReminder.canNotify(c));
                assertTrue(LocalReminder.schedule(c,5));
                assertTrue(LocalReminder.remaining(c)>0&&LocalReminder.remaining(c)<=5);
                LocalReminder.deliver(c,new Intent(c,ReminderReceiver.class)
                    .setAction(LocalReminder.ACTION).setData(android.net.Uri.parse("alltagshub-reminder:stale")));
                assertTrue(LocalReminder.remaining(c)>0);
                assertTrue(LocalReminder.schedule(c,30));
                assertTrue(LocalReminder.remaining(c)>0&&LocalReminder.remaining(c)<=30);
                LocalReminder.cancel(c);
                assertEquals(-1L,LocalReminder.remaining(c));
            } finally { LocalReminder.cancel(c); }
        });
    }
    @Test public void widgetOnlySelectsModuleAndNeverOpensUncheckedAddress() {
        Context c=InstrumentationRegistry.getInstrumentation().getTargetContext();
        Intent intent=new Intent(c,MainActivity.class).setAction(QuickAccessWidget.ACTION)
            .putExtra(QuickAccessWidget.EXTRA,"recipes");
        try(ActivityScenario<MainActivity> scenario=ActivityScenario.launch(intent)) {
            scenario.onActivity(activity->{
                Spinner selector=activity.findViewById(R.id.module_selection);
                assertEquals("recipes",Endpoint.VIEWS.get(selector.getSelectedItemPosition()));
                assertFalse(activity.findViewById(R.id.open_panel).isEnabled());
                assertNull(QuickAccessWidget.selectedRoute(new Intent().setAction(QuickAccessWidget.ACTION).putExtra(QuickAccessWidget.EXTRA,"https://bad.example")));
                assertNull(QuickAccessWidget.selectedRoute(new Intent().putExtra(QuickAccessWidget.EXTRA,"recipes")));
            });
            scenario.recreate();
            scenario.onActivity(activity->{
                Spinner selector=activity.findViewById(R.id.module_selection);
                assertEquals("recipes",Endpoint.VIEWS.get(selector.getSelectedItemPosition()));
                assertFalse(activity.findViewById(R.id.open_panel).isEnabled());
            });
        }
    }
}
