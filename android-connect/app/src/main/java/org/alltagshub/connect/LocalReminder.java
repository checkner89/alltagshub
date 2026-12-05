package org.alltagshub.connect;

import android.Manifest;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.SystemClock;
import java.util.UUID;

/** One device-local generic reminder. No HA/account identifiers, network or exact alarm permission. */
final class LocalReminder {
    static final String CHANNEL="local_reminder";
    static final String ACTION="org.alltagshub.connect.LOCAL_REMINDER";
    static final int NOTICE=2600;
    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("local_reminder",Context.MODE_PRIVATE);
    }
    private static Intent alarmIntent(Context c,String token) {
        return new Intent(c,ReminderReceiver.class).setAction(ACTION)
            .setData(android.net.Uri.parse("alltagshub-reminder:"+token));
    }
    private static PendingIntent existing(Context c,String token) {
        return PendingIntent.getBroadcast(c,0,alarmIntent(c,token),
            PendingIntent.FLAG_NO_CREATE|PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_ONE_SHOT);
    }
    static boolean canNotify(Context c) {
        NotificationManager nm=c.getSystemService(NotificationManager.class);
        if(nm==null)return false;
        nm.createNotificationChannel(new NotificationChannel(CHANNEL,c.getString(R.string.reminder_channel),NotificationManager.IMPORTANCE_DEFAULT));
        return (Build.VERSION.SDK_INT<33||c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)==PackageManager.PERMISSION_GRANTED)
            && nm.areNotificationsEnabled() && nm.getNotificationChannel(CHANNEL)!=null
            && nm.getNotificationChannel(CHANNEL).getImportance()!=NotificationManager.IMPORTANCE_NONE;
    }
    static long remaining(Context c) {
        SharedPreferences p=prefs(c);
        String token=p.getString("token","");
        if(token.isEmpty())return -1;
        if(existing(c,token)==null){p.edit().clear().commit();return -1;}
        return ReminderPolicy.remainingMinutes(SystemClock.elapsedRealtime(),p.getLong("deadline",0));
    }
    static boolean schedule(Context c,int minutes) {
        if(!canNotify(c))return false;
        long deadline=ReminderPolicy.deadline(SystemClock.elapsedRealtime(),minutes);
        AlarmManager alarms=c.getSystemService(AlarmManager.class);
        if(alarms==null)return false;
        SharedPreferences p=prefs(c);
        String previous=p.getString("token","");
        long previousDeadline=p.getLong("deadline",0);
        String token=UUID.randomUUID().toString();
        PendingIntent pi=PendingIntent.getBroadcast(c,0,alarmIntent(c,token),
            PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_ONE_SHOT);
        try {
            // Keep the existing reminder until the replacement is registered and persisted.
            alarms.setAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP,deadline,pi);
        }catch(RuntimeException ex){pi.cancel();return false;}
        if(!p.edit().putString("token",token).putLong("deadline",deadline).commit()){
            // A failed commit may still have changed SharedPreferences in memory.
            alarms.cancel(pi);pi.cancel();
            SharedPreferences.Editor restore=p.edit().clear();
            if(!previous.isEmpty())restore.putString("token",previous).putLong("deadline",previousDeadline);
            restore.commit();
            return false;
        }
        cancelAlarm(c,previous);
        clearNotice(c);
        return true;
    }
    private static void cancelAlarm(Context c,String token){
        if(token.isEmpty())return;
        PendingIntent pi=existing(c,token);
        if(pi!=null){
            AlarmManager alarms=c.getSystemService(AlarmManager.class);
            if(alarms!=null)alarms.cancel(pi);
            pi.cancel();
        }
    }
    private static void clearNotice(Context c){
        NotificationManager nm=c.getSystemService(NotificationManager.class);
        if(nm!=null)nm.cancel(NOTICE);
    }
    static void cancel(Context c) {
        String token=prefs(c).getString("token","");
        prefs(c).edit().clear().commit();
        cancelAlarm(c,token);
        clearNotice(c);
    }
    static void deliver(Context c,Intent intent) {
        String token=prefs(c).getString("token","");
        if(token.isEmpty()||!ACTION.equals(intent.getAction())||
           !alarmIntent(c,token).getData().equals(intent.getData()))return;
        if(!prefs(c).edit().clear().commit())return;
        if(!canNotify(c))return;
        PendingIntent launch=PendingIntent.getActivity(c,0,new Intent(c,MainActivity.class),
            PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
        Notification notification=new Notification.Builder(c,CHANNEL)
            .setSmallIcon(R.drawable.ic_reminder)
            .setContentTitle(c.getString(R.string.reminder_notice_title))
            .setContentText(c.getString(R.string.reminder_notice_body))
            .setVisibility(Notification.VISIBILITY_PRIVATE)
            .setContentIntent(launch).setAutoCancel(true).build();
        try { c.getSystemService(NotificationManager.class).notify(NOTICE,notification); }
        catch(SecurityException ignored) { /* Permission changed before delivery. */ }
    }
}
