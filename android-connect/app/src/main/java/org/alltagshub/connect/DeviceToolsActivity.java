package org.alltagshub.connect;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.view.WindowInsets;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.Spinner;
import android.widget.TextView;
import android.widget.Toast;

/** Everything that works on this device alone, also without signing in. Makes no request. */
public final class DeviceToolsActivity extends Activity {
    private Spinner reminderDuration;
    private TextView reminderStatus;
    private final Handler reminderHandler=new Handler(Looper.getMainLooper());
    private final Runnable reminderTick=new Runnable(){@Override public void run(){refreshReminder();reminderHandler.postDelayed(this,30_000L);}};
    private static final int REMINDER_PERMISSION=260;

    private int dp(float v) { return Math.round(v * getResources().getDisplayMetrics().density); }
    private TextView text(LinearLayout parent, int resource, int size, boolean heading) {
        TextView view = new TextView(this);
        view.setText(resource);
        view.setTextSize(size);
        view.setPadding(0, dp(heading ? 20 : 6), 0, dp(heading ? 6 : 8));
        if (heading) {
            view.setTypeface(null, android.graphics.Typeface.BOLD);
            if (android.os.Build.VERSION.SDK_INT >= 28) view.setAccessibilityHeading(true);
        }
        parent.addView(view);
        return view;
    }
    private Button button(LinearLayout parent, int resource, int id) {
        Button view = new com.google.android.material.button.MaterialButton(this);
        view.setId(id);
        view.setText(resource);
        view.setMinHeight(dp(48));
        view.setAllCaps(false);
        parent.addView(view);
        return view;
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        ScrollView scroll = new ScrollView(this);
        LinearLayout form = new LinearLayout(this);
        form.setOrientation(LinearLayout.VERTICAL);
        form.setPadding(dp(24), dp(12), dp(24), dp(24));
        form.setFocusableInTouchMode(true);
        scroll.setFillViewport(true);
        scroll.setOnApplyWindowInsetsListener((view, insets) -> {
            int left, top, right, bottom;
            if (android.os.Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                left=bars.left; top=bars.top; right=bars.right; bottom=bars.bottom;
            } else {
                left=insets.getSystemWindowInsetLeft(); top=insets.getSystemWindowInsetTop();
                right=insets.getSystemWindowInsetRight(); bottom=insets.getSystemWindowInsetBottom();
            }
            view.setPadding(left,top,right,bottom);
            return insets;
        });
        text(form,R.string.device_tools,26,true);
        text(form,R.string.device_tools_help,16,false);
        text(form,R.string.reminder_heading,18,true);
        text(form,R.string.reminder_help,15,false);
        TextView durationLabel=text(form,R.string.reminder_duration,14,false);
        reminderDuration=new Spinner(this);
        reminderDuration.setId(R.id.reminder_duration);
        reminderDuration.setMinimumHeight(dp(48));
        String[] durations=new String[ReminderPolicy.MINUTES.length];
        for(int i=0;i<durations.length;i++)durations[i]=getString(R.string.reminder_minutes,ReminderPolicy.MINUTES[i]);
        ArrayAdapter<String> durationAdapter=new ArrayAdapter<>(this,android.R.layout.simple_spinner_item,durations);
        durationAdapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        reminderDuration.setAdapter(durationAdapter);
        durationLabel.setLabelFor(reminderDuration.getId());
        form.addView(reminderDuration);
        button(form,R.string.reminder_start,R.id.reminder_start).setOnClickListener(v->startReminder());
        button(form,R.string.reminder_cancel,R.id.reminder_cancel).setOnClickListener(v->{LocalReminder.cancel(this);refreshReminder();});
        reminderStatus=text(form,R.string.reminder_inactive,14,false);
        reminderStatus.setId(R.id.reminder_status);
        reminderStatus.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        refreshReminder();
        Button notificationSettings=new com.google.android.material.button.MaterialButton(this);notificationSettings.setText(R.string.notification_settings);notificationSettings.setMinHeight(dp(48));notificationSettings.setAllCaps(false);form.addView(notificationSettings);notificationSettings.setOnClickListener(v->notificationSettings());

        text(form,R.string.shopping_local_title,18,true);
        text(form,R.string.shopping_local_help,14,false);
        Button local=new com.google.android.material.button.MaterialButton(this);local.setText(R.string.shopping_local_open);local.setMinHeight(dp(48));local.setAllCaps(false);form.addView(local);local.setOnClickListener(v->startActivity(new Intent(this,ShoppingDraftActivity.class)));
        Button calendarDraft=new com.google.android.material.button.MaterialButton(this);calendarDraft.setText(R.string.calendar_draft_title);calendarDraft.setMinHeight(dp(48));calendarDraft.setAllCaps(false);form.addView(calendarDraft);calendarDraft.setOnClickListener(v->startActivity(new Intent(this,CalendarDraftActivity.class)));
        text(form,R.string.native_heading,18,true);
        text(form,R.string.native_launcher_help,15,false);
        button(form,R.string.native_open,R.id.native_open).setOnClickListener(v->startActivity(new Intent(this,NativeToolsActivity.class)));

        text(form,R.string.device_data_heading,18,true);
        Button reset=new com.google.android.material.button.MaterialButton(this);reset.setText(R.string.local_reset);reset.setAllCaps(false);reset.setMinHeight(dp(48));form.addView(reset);reset.setOnClickListener(v->resetLocal(reset));
        AdaptiveForm.attach(scroll,form); setContentView(scroll); form.requestFocus(); scroll.requestApplyInsets();
    }

    @Override protected void onResume(){
        super.onResume();
        reminderHandler.removeCallbacks(reminderTick);
        reminderHandler.post(reminderTick);
    }
    @Override protected void onPause(){
        reminderHandler.removeCallbacks(reminderTick);
        super.onPause();
    }
    private void refreshReminder(){
        if(reminderStatus==null)return;
        long remaining=LocalReminder.remaining(this);
        String message=remaining<0?getString(R.string.reminder_inactive):
            remaining==0?getString(R.string.reminder_due):getString(R.string.reminder_active,remaining);
        if(remaining>=0&&!LocalReminder.canNotify(this))message+="\n"+getString(R.string.reminder_blocked);
        if(!message.contentEquals(reminderStatus.getText()))reminderStatus.setText(message);
    }
    private void startReminder(){
        if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED){
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},REMINDER_PERMISSION);
            return;
        }
        if(!LocalReminder.canNotify(this)){
            new com.google.android.material.dialog.MaterialAlertDialogBuilder(this).setMessage(R.string.reminder_blocked).setPositiveButton(android.R.string.ok,null).show();
            return;
        }
        int minutes=ReminderPolicy.MINUTES[reminderDuration.getSelectedItemPosition()];
        if(LocalReminder.remaining(this)>=0){
            new com.google.android.material.dialog.MaterialAlertDialogBuilder(this).setMessage(R.string.reminder_replace)
                .setNegativeButton(android.R.string.cancel,null)
                .setPositiveButton(R.string.reminder_start,(d,w)->scheduleReminder(minutes)).show();
        }else scheduleReminder(minutes);
    }
    private void scheduleReminder(int minutes){
        boolean success=LocalReminder.schedule(this,minutes);
        refreshReminder();
        if(!success)new com.google.android.material.dialog.MaterialAlertDialogBuilder(this).setMessage(R.string.reminder_failed).setPositiveButton(android.R.string.ok,null).show();
    }
    @Override public void onRequestPermissionsResult(int requestCode,String[] permissions,int[] results){
        super.onRequestPermissionsResult(requestCode,permissions,results);
        if(requestCode==REMINDER_PERMISSION){
            refreshReminder();
            Toast.makeText(this,LocalReminder.canNotify(this)?R.string.reminder_permission_granted:R.string.reminder_blocked,Toast.LENGTH_LONG).show();
        }
    }
    private void notificationSettings(){
        try{
            LocalReminder.canNotify(this);
            startActivity(new Intent(android.provider.Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS)
                .putExtra(android.provider.Settings.EXTRA_APP_PACKAGE,getPackageName())
                .putExtra(android.provider.Settings.EXTRA_CHANNEL_ID,LocalReminder.CHANNEL));
        }catch(RuntimeException e){Toast.makeText(this,R.string.native_unavailable,Toast.LENGTH_LONG).show();}
    }
    private void resetLocal(Button control){
        new com.google.android.material.dialog.MaterialAlertDialogBuilder(this).setTitle(R.string.local_reset).setMessage(R.string.local_reset_confirm)
            .setNegativeButton(android.R.string.cancel,null).setPositiveButton(android.R.string.ok,(d,w)->{
                control.setEnabled(false);LocalReminder.cancel(this);refreshReminder();
                final android.content.Context context=getApplicationContext();
                new Thread(()->{
                    boolean cleared=true;try{new DraftVault(context).clear();}catch(Exception e){cleared=false;}
                    try{new ShoppingDraftVault(context).clear();}catch(Exception e){cleared=false;}
                    final boolean success=cleared;runOnUiThread(()->{
                        if(isFinishing()||isDestroyed())return;control.setEnabled(true);
                        new com.google.android.material.dialog.MaterialAlertDialogBuilder(this).setMessage(success?R.string.local_reset_done:R.string.local_reset_partial).setPositiveButton(android.R.string.ok,null).show();
                    });
                },"alltagshub-local-reset").start();
            }).show();
    }
}
