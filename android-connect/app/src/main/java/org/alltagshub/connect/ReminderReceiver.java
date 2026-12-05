package org.alltagshub.connect;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Only explicit internal alarms are accepted. */
public final class ReminderReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context context,Intent intent) {
        if(intent!=null)LocalReminder.deliver(context,intent);
    }
}
