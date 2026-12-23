package org.alltagshub.connect;

import android.app.Activity;
import android.Manifest;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.text.Editable;
import android.text.InputType;
import android.text.TextWatcher;
import android.view.View;
import android.view.WindowInsets;
import android.view.inputmethod.EditorInfo;
import android.widget.Button;
import android.widget.ArrayAdapter;
import android.widget.Spinner;
import androidx.browser.customtabs.CustomTabsClient;
import androidx.browser.customtabs.CustomTabsIntent;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;
import java.net.URI;

/** HA-connected beta launcher. Authentication and full household UI run in a browser-owned Custom Tab. */
public final class MainActivity extends Activity {
    private EditText input;
    private Button open;
    private TextView status;
    private URI checkedOrigin;
    private Spinner module;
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
        text(form,R.string.app_name,26,true);
        text(form,R.string.description,16,false);

        text(form,R.string.step_address,18,true);
        TextView label=text(form,R.string.endpoint_label,14,false);
        input = new EditText(this);
        input.setId(R.id.endpoint_input);
        input.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        input.setSingleLine(true);
        input.setImeOptions(EditorInfo.IME_ACTION_DONE);
        input.setFilters(new android.text.InputFilter[]{new android.text.InputFilter.LengthFilter(2048)});
        input.setSaveEnabled(false);
        input.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO);
        input.setHint("https://home.example.org");
        label.setLabelFor(input.getId());
        form.addView(input);
        Button check=button(form,R.string.check_address,R.id.check_address);
        status=text(form,R.string.address_unchecked,14,false);
        status.setId(R.id.connection_status);
        if (android.os.Build.VERSION.SDK_INT >= 19) status.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);

        text(form,R.string.step_open,18,true);
        text(form,R.string.browser_login,15,false);
        TextView moduleLabel=text(form,R.string.module_label,14,false);
        module=new Spinner(this);
        module.setId(R.id.module_selection);
        module.setSaveEnabled(false);
        module.setMinimumHeight(dp(48));
        String[] labels=getResources().getStringArray(R.array.module_names);
        if(labels.length!=Endpoint.VIEWS.size())throw new IllegalStateException("Module labels mismatch");
        ArrayAdapter<String> adapter=new ArrayAdapter<>(this,android.R.layout.simple_spinner_item,labels);
        adapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        module.setAdapter(adapter);
        moduleLabel.setLabelFor(module.getId());
        form.addView(module);
        Button directory=new com.google.android.material.button.MaterialButton(this);directory.setText(R.string.module_directory);directory.setAllCaps(false);directory.setMinHeight(dp(48));form.addView(directory);
        directory.setOnClickListener(v->chooseModule(labels));
        text(form,R.string.module_availability,14,false);
        Button shortcut=new com.google.android.material.button.MaterialButton(this);shortcut.setText(R.string.shortcut_pin);shortcut.setMinHeight(dp(48));shortcut.setAllCaps(false);form.addView(shortcut);shortcut.setOnClickListener(v->pinShortcut(labels));
        open=button(form,R.string.open_panel,R.id.open_panel);
        open.setEnabled(false);
        Button clear=button(form,R.string.clear_address,R.id.clear_address);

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

        text(form,R.string.step_help,18,true);
        text(form,R.string.help_text,15,false);
        button(form,R.string.diagnostics,R.id.diagnostics).setOnClickListener(v -> showDiagnostics());
        button(form,R.string.feedback,R.id.feedback).setOnClickListener(v -> showFeedback());
        Button reset=new com.google.android.material.button.MaterialButton(this);reset.setText(R.string.local_reset);reset.setAllCaps(false);reset.setMinHeight(dp(48));form.addView(reset);reset.setOnClickListener(v->resetLocal(reset));
        text(form,R.string.prototype_boundary,14,false);
        TextView version=text(form,R.string.version_label,12,false);
        version.setText(getString(R.string.version_label,BuildConfig.VERSION_NAME));

        input.addTextChangedListener(new TextWatcher() {
            @Override public void beforeTextChanged(CharSequence s,int start,int count,int after) {}
            @Override public void onTextChanged(CharSequence s,int start,int before,int count) { invalidateAddress(); }
            @Override public void afterTextChanged(Editable s) {}
        });
        check.setOnClickListener(v -> checkAddress());
        open.setOnClickListener(v -> confirmOpen());
        clear.setOnClickListener(v -> { input.setText(""); invalidateAddress(); input.clearFocus(); });
        input.setOnEditorActionListener((v,action,event)->{
            if(action==EditorInfo.IME_ACTION_DONE){checkAddress();return true;} return false;
        });
        Object retained=getLastNonConfigurationInstance();
        if (retained instanceof Retained) {
            Retained saved=(Retained)retained;
            module.setSelection(saved.moduleIndex);
            reminderDuration.setSelection(saved.reminderIndex);
            if(saved.origin!=null){input.setText(saved.origin.toASCIIString());if(saved.checked)checkAddress();}
        }else applyQuickRoute(getIntent());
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
            new AlertDialog.Builder(this).setMessage(R.string.reminder_blocked).setPositiveButton(android.R.string.ok,null).show();
            return;
        }
        int minutes=ReminderPolicy.MINUTES[reminderDuration.getSelectedItemPosition()];
        if(LocalReminder.remaining(this)>=0){
            new AlertDialog.Builder(this).setMessage(R.string.reminder_replace)
                .setNegativeButton(android.R.string.cancel,null)
                .setPositiveButton(R.string.reminder_start,(d,w)->scheduleReminder(minutes)).show();
        }else scheduleReminder(minutes);
    }
    private void scheduleReminder(int minutes){
        boolean success=LocalReminder.schedule(this,minutes);
        refreshReminder();
        if(!success)new AlertDialog.Builder(this).setMessage(R.string.reminder_failed).setPositiveButton(android.R.string.ok,null).show();
    }
    @Override public void onRequestPermissionsResult(int requestCode,String[] permissions,int[] results){
        super.onRequestPermissionsResult(requestCode,permissions,results);
        if(requestCode==REMINDER_PERMISSION){
            refreshReminder();
            Toast.makeText(this,LocalReminder.canNotify(this)?R.string.reminder_permission_granted:R.string.reminder_blocked,Toast.LENGTH_LONG).show();
        }
    }
    private void invalidateAddress() {
        checkedOrigin=null;
        if(open!=null)open.setEnabled(false);
        if(status!=null)status.setText(R.string.address_unchecked);
        if(input!=null)input.setError(null);
    }
    private void checkAddress() {
        try {
            checkedOrigin=Endpoint.origin(input.getText().toString());
            status.setText(R.string.address_valid);
            input.setError(null);
            open.setEnabled(true);
        } catch (IllegalArgumentException ex) {
            invalidateAddress();
            status.setText(R.string.address_invalid);
            input.setError(getString(R.string.invalid_endpoint));
        }
    }
    /** No private data is persisted across process death. */
    private static final class Retained {
        final URI origin;
        final boolean checked;
        final int moduleIndex,reminderIndex;
        Retained(URI origin,boolean checked,int moduleIndex,int reminderIndex){
            this.origin=origin;this.checked=checked;this.moduleIndex=moduleIndex;this.reminderIndex=reminderIndex;
        }
    }
    @Override public Object onRetainNonConfigurationInstance() {
        URI safe=checkedOrigin;
        if(safe==null){try{safe=Endpoint.origin(input.getText().toString());}catch(IllegalArgumentException ignored){}}
        return new Retained(safe,checkedOrigin!=null,module.getSelectedItemPosition(),reminderDuration.getSelectedItemPosition());
    }
    @Override protected void onNewIntent(Intent intent){
        super.onNewIntent(intent);
        setIntent(intent);
        applyQuickRoute(intent);
    }
    private void applyQuickRoute(Intent intent){
        String route=QuickAccessWidget.selectedRoute(intent);
        if(route!=null&&module!=null)module.setSelection(Endpoint.VIEWS.indexOf(route));
        // A widget preselects only; user must validate the address and confirm opening.
    }
    private void pinShortcut(String[] labels){
        int index=module.getSelectedItemPosition();
        if(index<0||index>=Endpoint.VIEWS.size())return;
        android.content.pm.ShortcutManager manager=getSystemService(android.content.pm.ShortcutManager.class);
        if(manager==null||!manager.isRequestPinShortcutSupported()){Toast.makeText(this,R.string.native_unavailable,Toast.LENGTH_LONG).show();return;}
        new AlertDialog.Builder(this).setMessage(R.string.shortcut_pin_confirm).setNegativeButton(android.R.string.cancel,null)
            .setPositiveButton(android.R.string.ok,(d,w)->{
                try{
                    String route=Endpoint.VIEWS.get(index);
                    Intent intent=new Intent(this,MainActivity.class).setAction(QuickAccessWidget.ACTION).putExtra(QuickAccessWidget.EXTRA,route);
                    android.content.pm.ShortcutInfo info=new android.content.pm.ShortcutInfo.Builder(this,"area-"+route)
                        .setShortLabel(labels[index]).setIcon(android.graphics.drawable.Icon.createWithResource(this,R.drawable.ic_alltagshub)).setIntent(intent).build();
                    if(!manager.requestPinShortcut(info,null))Toast.makeText(this,R.string.native_unavailable,Toast.LENGTH_LONG).show();
                }catch(RuntimeException e){Toast.makeText(this,R.string.native_unavailable,Toast.LENGTH_LONG).show();}
            }).show();
    }
    private void notificationSettings(){
        try{
            LocalReminder.canNotify(this);
            startActivity(new Intent(android.provider.Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS)
                .putExtra(android.provider.Settings.EXTRA_APP_PACKAGE,getPackageName())
                .putExtra(android.provider.Settings.EXTRA_CHANNEL_ID,LocalReminder.CHANNEL));
        }catch(RuntimeException e){Toast.makeText(this,R.string.native_unavailable,Toast.LENGTH_LONG).show();}
    }
    private void chooseModule(String[] labels){
        String[] groups=getResources().getStringArray(R.array.module_groups);
        new AlertDialog.Builder(this).setTitle(R.string.module_directory).setItems(groups,(d,group)->{
            int[] indexes=ModuleDirectory.groups()[group];String[] names=new String[indexes.length];
            for(int i=0;i<indexes.length;i++)names[i]=labels[indexes[i]];
            new AlertDialog.Builder(this).setTitle(groups[group]).setItems(names,(dialog,item)->{
                module.setSelection(indexes[item]);
                if(checkedOrigin!=null)confirmOpen();
            }).setNegativeButton(android.R.string.cancel,null).show();
        }).setNegativeButton(android.R.string.cancel,null).show();
    }
    private void confirmOpen() {
        if(checkedOrigin==null)return;
        final URI origin=checkedOrigin;
        final int selection=module.getSelectedItemPosition();
        final URI endpoint=Endpoint.panel(origin.toASCIIString(),Endpoint.VIEWS.get(selection));
        new AlertDialog.Builder(this).setTitle(R.string.confirm_title)
            .setMessage(getString(R.string.confirm_message,endpoint.toASCIIString()))
            .setNegativeButton(android.R.string.cancel,null)
            .setPositiveButton(R.string.open_panel,(d,w)->{if(origin.equals(checkedOrigin)&&selection==module.getSelectedItemPosition())launchHousehold(endpoint);}).show();
    }
    private void launchHousehold(URI endpoint) {
        try {
            String browser=CustomTabsClient.getPackageName(this,null);
            if(browser!=null) {
                CustomTabsIntent tab=new CustomTabsIntent.Builder()
                    .setShowTitle(true)
                    .setUrlBarHidingEnabled(false)
                    .setShareState(CustomTabsIntent.SHARE_STATE_OFF)
                    .build();
                tab.intent.setPackage(browser);
                tab.launchUrl(this,Uri.parse(endpoint.toASCIIString()));
                return;
            }
        } catch (ActivityNotFoundException | SecurityException ex) {
            // Fall back only to a separately confirmed system chooser.
        }
        new AlertDialog.Builder(this).setTitle(R.string.browser_fallback_title)
            .setMessage(R.string.browser_fallback_message)
            .setNegativeButton(android.R.string.cancel,null)
            .setPositiveButton(R.string.open_panel,(d,w)->launchExternal(endpoint,R.string.open_panel)).show();
    }
    private void launchExternal(URI endpoint,int title) {
        try {
            startActivity(Intent.createChooser(new Intent(Intent.ACTION_VIEW,Uri.parse(endpoint.toASCIIString())),getString(title)));
        } catch (ActivityNotFoundException | SecurityException ex) {
            new AlertDialog.Builder(this).setMessage(R.string.no_browser).setPositiveButton(android.R.string.ok,null).show();
        }
    }
    private void resetLocal(Button control){
        new AlertDialog.Builder(this).setTitle(R.string.local_reset).setMessage(R.string.local_reset_confirm)
            .setNegativeButton(android.R.string.cancel,null).setPositiveButton(android.R.string.ok,(d,w)->{
                control.setEnabled(false);LocalReminder.cancel(this);refreshReminder();
                final android.content.Context context=getApplicationContext();
                new Thread(()->{
                    boolean cleared=true;try{new DraftVault(context).clear();}catch(Exception e){cleared=false;}
                    try{new ShoppingDraftVault(context).clear();}catch(Exception e){cleared=false;}
                    final boolean success=cleared;runOnUiThread(()->{
                        if(isFinishing()||isDestroyed())return;control.setEnabled(true);
                        new AlertDialog.Builder(this).setMessage(success?R.string.local_reset_done:R.string.local_reset_partial).setPositiveButton(android.R.string.ok,null).show();
                    });
                },"alltagshub-local-reset").start();
            }).show();
    }
    private void showDiagnostics() {
        String report=BetaInfo.report(BuildConfig.VERSION_NAME,android.os.Build.VERSION.SDK_INT,checkedOrigin!=null);
        new AlertDialog.Builder(this).setTitle(R.string.diagnostics)
            .setMessage(getString(R.string.diagnostic_privacy)+"\n\n"+report)
            .setNegativeButton(android.R.string.cancel,null)
            .setPositiveButton(R.string.copy_diagnostics,(d,w)->{
                ClipboardManager clipboard=(ClipboardManager)getSystemService(CLIPBOARD_SERVICE);
                if(clipboard!=null){clipboard.setPrimaryClip(ClipData.newPlainText("Alltagshub diagnostics",report));
                    Toast.makeText(this,R.string.diagnostics_copied,Toast.LENGTH_SHORT).show();}
            }).show();
    }
    private void showFeedback() {
        new AlertDialog.Builder(this).setTitle(R.string.feedback)
            .setMessage(R.string.feedback_privacy)
            .setNegativeButton(android.R.string.cancel,null)
            .setPositiveButton(R.string.open_feedback,(d,w)->launchExternal(BetaInfo.feedback(),R.string.feedback)).show();
    }
}
