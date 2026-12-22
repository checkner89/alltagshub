package org.alltagshub.connect;

import android.app.Activity;
import androidx.appcompat.app.AlertDialog;
import android.app.KeyguardManager;
import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.widget.*;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Independent device-local shopping scratchpad. No synchronization or HA calls. */
public final class ShoppingDraftActivity extends Activity {
    private static final int SAVE=280,LOAD=281,EXPORT_BACKUP=282,IMPORT_BACKUP=283;
    private ShoppingDrafts drafts=new ShoppingDrafts();
    private LinearLayout rows,form;
    private EditText name,quantity;
    private TextView status;
    private int pending;
    private boolean busy,destroyed,dirty;
    private final ExecutorService io=Executors.newSingleThreadExecutor();
    private int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
    private static final class State{
        final String data,name,quantity;final int pending;final boolean dirty;
        State(String data,String name,String quantity,int pending,boolean dirty){this.data=data;this.name=name;this.quantity=quantity;this.pending=pending;this.dirty=dirty;}
    }
    @Override public Object onRetainNonConfigurationInstance(){return new State(drafts.encode(),name.getText().toString(),quantity.getText().toString(),pending,dirty);}
    @Override public void onCreate(Bundle state){
        super.onCreate(state);getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        ScrollView scroll=new ScrollView(this);scroll.setFillViewport(true);form=new LinearLayout(this);form.setOrientation(LinearLayout.VERTICAL);form.setPadding(dp(20),dp(12),dp(20),dp(24));
        scroll.setOnApplyWindowInsetsListener((v,insets)->{if(android.os.Build.VERSION.SDK_INT>=30){android.graphics.Insets a=insets.getInsets(android.view.WindowInsets.Type.systemBars()|android.view.WindowInsets.Type.displayCutout()|android.view.WindowInsets.Type.ime());v.setPadding(a.left,a.top,a.right,a.bottom);}else v.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());return insets;});
        TextView heading=text(R.string.shopping_local_title,24);heading.setTypeface(null,android.graphics.Typeface.BOLD);
        text(R.string.shopping_local_help,15);
        name=field(R.string.shopping_local_name,120);name.setId(R.id.local_shopping_name);quantity=field(R.string.shopping_local_quantity,60);quantity.setId(R.id.local_shopping_quantity);
        button(R.string.shopping_local_add,()->{try{drafts.add(name.getText().toString(),quantity.getText().toString());name.setText("");quantity.setText("");dirty=true;renderRows();}catch(RuntimeException e){status.setText(R.string.shopping_local_invalid);}});
        rows=new LinearLayout(this);rows.setId(R.id.local_shopping_rows);rows.setOrientation(LinearLayout.VERTICAL);form.addView(rows);
        status=text(R.string.shopping_local_unsaved,14);status.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        button(R.string.native_save,()->confirm(R.string.shopping_local_save_confirm,()->authenticate(SAVE)));
        button(R.string.native_load,()->confirm(R.string.shopping_local_load_confirm,()->authenticate(LOAD)));
        button(R.string.native_share,this::share);
        button(R.string.shopping_backup_export,()->chooseBackup(true));
        button(R.string.shopping_backup_import,()->chooseBackup(false));
        button(R.string.native_delete,()->confirm(R.string.shopping_local_delete_confirm,()->work(()->{new ShoppingDraftVault(this).clear();return null;},result->status.setText(R.string.native_deleted))));
        button(R.string.native_back,this::leave);
        Object retained=getLastNonConfigurationInstance();
        if(retained instanceof State){State r=(State)retained;drafts=ShoppingDrafts.decode(r.data);name.setText(r.name);quantity.setText(r.quantity);pending=r.pending;dirty=r.dirty;}
        renderRows();AdaptiveForm.attach(scroll,form);setContentView(scroll);scroll.requestApplyInsets();if(pending!=0)setControls(false);
    }
    private TextView text(int resource,int size){TextView v=new TextView(this);v.setText(resource);v.setTextSize(size);v.setPadding(0,dp(8),0,dp(8));form.addView(v);return v;}
    private EditText field(int label,int max){EditText e=new EditText(this);e.setSaveEnabled(false);e.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO);e.setSingleLine();e.setHint(label);e.setContentDescription(getString(label));e.setFilters(new android.text.InputFilter[]{new android.text.InputFilter.LengthFilter(max)});form.addView(e);return e;}
    private void button(int label,Runnable action){Button b=new com.google.android.material.button.MaterialButton(this);b.setText(label);if(label==R.string.shopping_local_add)b.setId(R.id.local_shopping_add);b.setAllCaps(false);b.setMinHeight(dp(48));b.setOnClickListener(v->{if(!busy&&pending==0)action.run();});form.addView(b);}
    private void renderRows(){
        rows.removeAllViews();int i=0;
        for(ShoppingDrafts.Item item:drafts.items()){
            final int index=i++;
            LinearLayout row=new LinearLayout(this);row.setGravity(android.view.Gravity.CENTER_VERTICAL);
            CheckBox check=new CheckBox(this);check.setText(item.name+(item.quantity.isEmpty()?"":" · "+item.quantity));check.setMinHeight(dp(48));check.setChecked(item.done);
            check.setOnCheckedChangeListener((b,v)->{if(!busy&&pending==0){drafts.toggle(index);dirty=true;status.setText(R.string.shopping_local_unsaved);}});
            row.addView(check,new LinearLayout.LayoutParams(0,-2,1));
            Button remove=new com.google.android.material.button.MaterialButton(this);remove.setText(R.string.shopping_local_remove);remove.setAllCaps(false);remove.setMinHeight(dp(48));remove.setContentDescription(getString(R.string.shopping_local_remove)+" "+item.name);remove.setOnClickListener(v->{if(!busy&&pending==0){drafts.remove(index);dirty=true;renderRows();}});row.addView(remove);rows.addView(row);
        }
        status.setText(dirty?R.string.shopping_local_unsaved:R.string.shopping_local_ready);
    }
    private void confirm(int label,Runnable action){new com.google.android.material.dialog.MaterialAlertDialogBuilder(this).setMessage(label).setNegativeButton(android.R.string.cancel,null).setPositiveButton(android.R.string.ok,(d,w)->{if(!busy&&pending==0)action.run();}).show();}
    private void setControls(boolean enable){setTree(form,enable);}
    private void setTree(View v,boolean enabled){v.setEnabled(enabled);if(v instanceof android.view.ViewGroup){android.view.ViewGroup g=(android.view.ViewGroup)v;for(int i=0;i<g.getChildCount();i++)setTree(g.getChildAt(i),enabled);}}
    private void authenticate(int code){KeyguardManager k=getSystemService(KeyguardManager.class);if(k==null||!k.isDeviceSecure()){status.setText(R.string.native_lock_required);return;}Intent i=k.createConfirmDeviceCredentialIntent(getString(R.string.shopping_local_title),getString(R.string.native_security_help));if(i==null){status.setText(R.string.native_unavailable);return;}pending=code;setControls(false);try{startActivityForResult(i,code);}catch(RuntimeException e){pending=0;setControls(true);status.setText(R.string.native_unavailable);}}
    @Override protected void onActivityResult(int request,int result,Intent data){super.onActivityResult(request,result,data);if(request!=pending)return;pending=0;setControls(true);if(result!=RESULT_OK)return;
        if(request==EXPORT_BACKUP||request==IMPORT_BACKUP){android.net.Uri uri=data==null?null:data.getData();if(uri==null||!"content".equals(uri.getScheme())){status.setText(R.string.native_failed);return;}passwordDialog(uri,request==EXPORT_BACKUP);return;}
        if(request!=SAVE&&request!=LOAD)return;
        if(request==SAVE){String value=drafts.encode();work(()->{new ShoppingDraftVault(this).save(value);return null;},v->{dirty=false;status.setText(R.string.native_saved);});}
        else work(()->new ShoppingDraftVault(this).load(),v->{if(v==null){status.setText(R.string.native_no_saved);return;}try{drafts=ShoppingDrafts.decode(v);dirty=false;renderRows();status.setText(R.string.shopping_local_ready);}catch(RuntimeException e){status.setText(R.string.native_failed);}});
    }
    private interface Job{String call()throws Exception;}private interface Result{void accept(String v);}
    private void work(Job job,Result result){busy=true;setControls(false);status.setText(R.string.native_processing);io.execute(()->{String value=null;boolean success=false;try{value=job.call();success=true;}catch(Exception ignored){}final String output=value;final boolean ok=success;runOnUiThread(()->{if(destroyed)return;busy=false;setControls(true);if(ok)result.accept(output);else status.setText(R.string.native_failed);});});}
    private void chooseBackup(boolean export){
        Intent i=new Intent(export?Intent.ACTION_CREATE_DOCUMENT:Intent.ACTION_OPEN_DOCUMENT).setType("application/octet-stream").addCategory(Intent.CATEGORY_OPENABLE);
        if(export)i.putExtra(Intent.EXTRA_TITLE,"alltagshub-shopping.ahsb");
        pending=export?EXPORT_BACKUP:IMPORT_BACKUP;setControls(false);
        try{startActivityForResult(i,pending);}catch(RuntimeException e){pending=0;setControls(true);status.setText(R.string.native_unavailable);}
    }
    private void passwordDialog(android.net.Uri uri,boolean export){
        LinearLayout content=new LinearLayout(this);content.setOrientation(LinearLayout.VERTICAL);content.setPadding(dp(20),dp(8),dp(20),dp(8));
        EditText first=passwordField(R.string.shopping_backup_password);content.addView(first);
        EditText second=passwordField(R.string.shopping_backup_repeat);if(export)content.addView(second);
        AlertDialog dialog=new com.google.android.material.dialog.MaterialAlertDialogBuilder(this).setTitle(export?R.string.shopping_backup_export:R.string.shopping_backup_import)
            .setMessage(export?R.string.shopping_backup_help:R.string.shopping_backup_restore_help).setView(content)
            .setNegativeButton(android.R.string.cancel,null).setPositiveButton(android.R.string.ok,null).create();
        dialog.setOnDismissListener(d->{first.setText("");second.setText("");});
        dialog.setOnShowListener(d->dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v->{
            android.text.Editable input=first.getText();char[] password=new char[input.length()];input.getChars(0,input.length(),password,0);
            boolean valid=password.length>=12&&password.length<=128;
            if(export){android.text.Editable confirmation=second.getText();char[] repeat=new char[confirmation.length()];confirmation.getChars(0,confirmation.length(),repeat,0);valid&=java.util.Arrays.equals(password,repeat);java.util.Arrays.fill(repeat,'\0');}
            if(!valid){java.util.Arrays.fill(password,'\0');first.setError(getString(R.string.shopping_backup_invalid));return;}
            dialog.dismiss();
            if(export){String encoded=drafts.encode();work(()->{try{
                byte[] encrypted=PortableShoppingBackup.seal(ShoppingDrafts.decode(encoded),password);
                try(java.io.OutputStream out=getContentResolver().openOutputStream(uri,"wt")){if(out==null)throw new java.io.IOException();out.write(encrypted);}
                return null;
            }finally{java.util.Arrays.fill(password,'\0');}},x->status.setText(R.string.shopping_backup_saved));}
            else work(()->{try(java.io.InputStream in=getContentResolver().openInputStream(uri)){
                return PortableShoppingBackup.open(DraftContent.read(in,PortableShoppingBackup.MAX_BYTES),password).encode();
            }finally{java.util.Arrays.fill(password,'\0');}},encoded->confirm(R.string.shopping_local_load_confirm,()->{drafts=ShoppingDrafts.decode(encoded);dirty=true;renderRows();}));
        }));dialog.show();
    }
    private EditText passwordField(int label){EditText e=new EditText(this);e.setSaveEnabled(false);e.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO);e.setSingleLine(true);e.setHint(label);e.setContentDescription(getString(label));e.setInputType(android.text.InputType.TYPE_CLASS_TEXT|android.text.InputType.TYPE_TEXT_VARIATION_PASSWORD);e.setFilters(new android.text.InputFilter[]{new android.text.InputFilter.LengthFilter(128)});return e;}
    private void share(){String value=drafts.shareText();if(value.isEmpty())return;confirm(R.string.native_share_warning,()->{try{startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,value),getString(R.string.native_share)));}catch(RuntimeException e){status.setText(R.string.native_unavailable);}});}
    private void leave(){if(busy||pending!=0)return;if(dirty||name.length()>0||quantity.length()>0)confirm(R.string.native_exit_confirm,this::finish);else finish();}
    @Override public void onBackPressed(){leave();}
    @Override protected void onDestroy(){destroyed=true;io.shutdown();super.onDestroy();}
}
