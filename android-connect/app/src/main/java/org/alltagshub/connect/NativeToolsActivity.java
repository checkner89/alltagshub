package org.alltagshub.connect;

import android.app.Activity;
import android.Manifest;
import android.content.pm.PackageManager;
import android.app.KeyguardManager;
import android.content.ClipData;
import android.content.ClipDescription;
import android.content.ClipboardManager;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.PersistableBundle;
import android.provider.MediaStore;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import androidx.core.content.FileProvider;
import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Native device-local scratchpad. Never makes a Home Assistant or internet request. */
public final class NativeToolsActivity extends Activity {
    static final String DRAFT_EXTRA="local_draft";
    private static final int PICK_TEXT=261,EXPORT_TEXT=262,PICK_IMAGE=263,CAPTURE=264,
        AUTH_SAVE=265,AUTH_LOAD=266,REMIND_PERMISSION=267,LIVE_SCAN=268,CAMERA_PERMISSION=269;
    private final ExecutorService io=Executors.newSingleThreadExecutor();
    private LinearLayout form;
    private EditText draft;
    private TextView status;
    private boolean busy, destroyed;
    private int pending;
    private String pendingText;
    private File cameraFile;
    private interface Job { String run() throws Exception; }
    private interface Result { void accept(String value); }
    private int dp(int value){return Math.round(value*getResources().getDisplayMetrics().density);}
    private static final class Retained {
        final String text,pendingText;final int pending;final File camera;
        Retained(String text,String pendingText,int pending,File camera){this.text=text;this.pendingText=pendingText;this.pending=pending;this.camera=camera;}
    }
    @Override public Object onRetainNonConfigurationInstance(){
        return new Retained(draft.getText().toString(),pendingText,pending,cameraFile);
    }
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        ScrollView scroll=new ScrollView(this);
        form=new LinearLayout(this);form.setOrientation(LinearLayout.VERTICAL);
        form.setPadding(dp(20),dp(12),dp(20),dp(24));form.setFocusableInTouchMode(true);
        scroll.setFillViewport(true);
        scroll.setOnApplyWindowInsetsListener((v,insets)->{
            if(Build.VERSION.SDK_INT>=30){
                android.graphics.Insets bars=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
                v.setPadding(bars.left,bars.top,bars.right,bars.bottom);
            }else v.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),
                insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());
            return insets;
        });
        text(R.string.native_heading,24,true);text(R.string.native_help,15,false);
        TextView label=text(R.string.native_draft,16,true);
        draft=new EditText(this);draft.setId(R.id.native_draft);draft.setSaveEnabled(false);
        draft.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO);
        draft.setInputType(android.text.InputType.TYPE_CLASS_TEXT|android.text.InputType.TYPE_TEXT_FLAG_MULTI_LINE);
        draft.setMinLines(5);draft.setGravity(android.view.Gravity.TOP|android.view.Gravity.START);
        draft.setFilters(new android.text.InputFilter[]{new android.text.InputFilter.LengthFilter(DraftContent.MAX_BYTES)});
        label.setLabelFor(draft.getId());form.addView(draft);
        status=text(R.string.native_ready,14,false);status.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        text(R.string.native_scan_heading,18,true);text(R.string.native_scan_help,14,false);
        button(R.string.live_scan_open,()->startExternal(new Intent(this,LiveScanActivity.class),LIVE_SCAN));
        button(R.string.native_capture,()->capture());
        button(R.string.native_pick_image,()->pick(PICK_IMAGE,"image/*"));
        text(R.string.native_file_heading,18,true);
        button(R.string.native_import,()->pick(PICK_TEXT,"text/plain"));
        button(R.string.native_export,()->exportDraft());
        button(R.string.native_share,()->shareDraft());
        button(R.string.native_copy,()->copyDraft());
        text(R.string.native_security_heading,18,true);text(R.string.native_security_help,14,false);
        button(R.string.native_save,()->authenticate(AUTH_SAVE));
        button(R.string.native_load,()->authenticate(AUTH_LOAD));
        button(R.string.native_remind,this::remind);
        button(R.string.native_delete,()->confirm(R.string.native_delete_confirm,()->runIO(()->{new DraftVault(this).clear();return "";},v->status.setText(R.string.native_deleted))));
        button(R.string.native_clear,()->confirm(R.string.native_clear_confirm,()->draft.setText("")));
        button(R.string.native_back,this::leaveDraft);
        Object saved=getLastNonConfigurationInstance();
        if(saved instanceof Retained){
            Retained r=(Retained)saved;draft.setText(r.text);pending=r.pending;pendingText=r.pendingText;cameraFile=r.camera;
        }else if(state==null){
            try{
                String incoming=getIntent().getStringExtra(DRAFT_EXTRA);
                if(incoming!=null){DraftContent.encode(incoming);draft.setText(incoming);}
            }catch(RuntimeException malformed){status.setText(R.string.native_invalid_text);}
        }
        // Retain the component for lifecycle recreation; never retain the inbound draft extra.
        setIntent(new Intent(this,NativeToolsActivity.class));
        AdaptiveForm.attach(scroll,form);setContentView(scroll);form.requestFocus();scroll.requestApplyInsets();
        File dir=new File(getCacheDir(),"barcode_capture");
        File[] old=dir.listFiles();
        if(old!=null)for(File file:old)if(!file.equals(cameraFile)&&System.currentTimeMillis()-file.lastModified()>86_400_000L)file.delete();
        if(pending!=0)setControls(false);
    }
    private TextView text(int resource,int size,boolean heading){
        TextView v=new TextView(this);v.setText(resource);v.setTextSize(size);v.setPadding(0,dp(heading?16:6),0,dp(6));
        if(heading){v.setTypeface(null,android.graphics.Typeface.BOLD);if(Build.VERSION.SDK_INT>=28)v.setAccessibilityHeading(true);}
        form.addView(v);return v;
    }
    private void button(int resource,Runnable action){
        Button b=new com.google.android.material.button.MaterialButton(this);b.setText(resource);b.setAllCaps(false);b.setMinHeight(dp(48));
        b.setOnClickListener(v->{if(!busy&&pending==0)action.run();});form.addView(b);
    }
    private void setControls(boolean enabled){
        draft.setEnabled(enabled);
        for(int i=0;i<form.getChildCount();i++)if(form.getChildAt(i) instanceof Button)form.getChildAt(i).setEnabled(enabled);
    }
    private void confirm(int message,Runnable action){
        new com.google.android.material.dialog.MaterialAlertDialogBuilder(this).setMessage(message).setNegativeButton(android.R.string.cancel,null)
            .setPositiveButton(android.R.string.ok,(d,w)->{if(!busy&&pending==0)action.run();}).show();
    }
    private void leaveDraft(){
        if(busy||pending!=0)return;
        if(draft.getText().length()==0){finish();return;}
        new com.google.android.material.dialog.MaterialAlertDialogBuilder(this).setMessage(R.string.native_exit_confirm)
            .setNegativeButton(android.R.string.cancel,null)
            .setPositiveButton(android.R.string.ok,(d,w)->finish()).show();
    }
    @Override public void onBackPressed(){leaveDraft();}
    private String checkedText(){
        String value=draft.getText().toString();
        try{DraftContent.encode(value);if(value.trim().isEmpty())throw new IllegalArgumentException();return value;}
        catch(IllegalArgumentException ex){status.setText(R.string.native_invalid_text);return null;}
    }
    private void startExternal(Intent intent,int code){
        pending=code;setControls(false);
        try{startActivityForResult(intent,code);}
        catch(RuntimeException e){pending=0;pendingText=null;setControls(true);removeCamera();status.setText(R.string.native_unavailable);}
    }
    private void pick(int code,String mime){
        Intent intent=new Intent(Intent.ACTION_OPEN_DOCUMENT).setType(mime).addCategory(Intent.CATEGORY_OPENABLE);
        if(code==PICK_TEXT)intent.setType("*/*").putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"text/plain","text/markdown","application/json"});
        startExternal(intent,code);
    }
    private void capture(){
        if(checkSelfPermission(Manifest.permission.CAMERA)!=PackageManager.PERMISSION_GRANTED){requestPermissions(new String[]{Manifest.permission.CAMERA},CAMERA_PERMISSION);return;}
        try{
            File dir=new File(getCacheDir(),"barcode_capture");
            if(!dir.isDirectory()&&!dir.mkdirs())throw new java.io.IOException();
            cameraFile=new File(dir,UUID.randomUUID()+".jpg");
            if(!cameraFile.createNewFile())throw new java.io.IOException();
            Uri uri=FileProvider.getUriForFile(this,getPackageName()+".capture",cameraFile);
            Intent intent=new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT,uri)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
            intent.setClipData(ClipData.newRawUri("capture",uri));
            startExternal(intent,CAPTURE);
        }catch(Exception e){removeCamera();status.setText(R.string.native_unavailable);}
    }
    private void removeCamera(){
        File file=cameraFile;cameraFile=null;
        if(file!=null){
            try{revokeUriPermission(FileProvider.getUriForFile(this,getPackageName()+".capture",file),
                Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION);}catch(RuntimeException ignored){}
            file.delete();
        }
    }
    private void exportDraft(){
        String value=checkedText();if(value==null)return;
        confirm(R.string.native_export_warning,()->{
            pendingText=value;
            startExternal(new Intent(Intent.ACTION_CREATE_DOCUMENT).setType("text/plain")
                .addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_TITLE,"alltagshub-draft.txt"),EXPORT_TEXT);
        });
    }
    private void shareDraft(){
        String value=checkedText();if(value==null)return;
        confirm(R.string.native_share_warning,()->{
            try{startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain")
                .putExtra(Intent.EXTRA_TEXT,value),getString(R.string.native_share)));}
            catch(RuntimeException ex){status.setText(R.string.native_unavailable);}
        });
    }
    private void copyDraft(){
        String value=checkedText();if(value==null)return;
        confirm(R.string.native_copy_warning,()->{
            ClipboardManager manager=getSystemService(ClipboardManager.class);if(manager==null)return;
            ClipData clip=ClipData.newPlainText("Alltagshub",value);
            if(Build.VERSION.SDK_INT>=33){
                PersistableBundle extras=new PersistableBundle();extras.putBoolean(ClipDescription.EXTRA_IS_SENSITIVE,true);
                clip.getDescription().setExtras(extras);
            }
            manager.setPrimaryClip(clip);status.setText(R.string.native_copied);
        });
    }
    private void authenticate(int code){
        String value=code==AUTH_SAVE?checkedText():null;if(code==AUTH_SAVE&&value==null)return;
        Runnable action=()->{
            KeyguardManager manager=getSystemService(KeyguardManager.class);
            if(manager==null||!manager.isDeviceSecure()){status.setText(R.string.native_lock_required);return;}
            Intent intent=manager.createConfirmDeviceCredentialIntent(getString(R.string.native_security_heading),getString(R.string.native_security_help));
            if(intent==null){status.setText(R.string.native_lock_required);return;}
            pendingText=value;startExternal(intent,code);
        };
        confirm(code==AUTH_SAVE?R.string.native_save_confirm:R.string.native_replace_confirm,action);
    }
    private void remind(){
        if(checkedText()==null)return;
        if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED){
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},REMIND_PERMISSION);return;
        }
        if(!LocalReminder.canNotify(this)){status.setText(R.string.reminder_blocked);return;}
        confirm(LocalReminder.remaining(this)>=0?R.string.native_remind_replace:R.string.native_remind_confirm,()->{
            status.setText(LocalReminder.schedule(this,15)?R.string.native_remind_scheduled:R.string.reminder_failed);
        });
    }
    @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] results){
        super.onRequestPermissionsResult(code,permissions,results);
        if(code==REMIND_PERMISSION)status.setText(LocalReminder.canNotify(this)?R.string.reminder_permission_granted:R.string.reminder_blocked);
        if(code==CAMERA_PERMISSION){if(results.length==1&&results[0]==PackageManager.PERMISSION_GRANTED&&!busy&&pending==0)capture();else status.setText(R.string.live_scan_permission);}
    }
    private void runIO(Job job,Result result){
        busy=true;setControls(false);status.setText(R.string.native_processing);
        io.execute(()->{
            try{
                String value=job.run();
                runOnUiThread(()->{if(!destroyed){busy=false;setControls(true);result.accept(value);}});
            }catch(Exception e){
                runOnUiThread(()->{if(!destroyed){busy=false;setControls(true);status.setText(R.string.native_failed);}});
            }
        });
    }
    private void preview(String value,boolean append){
        if(value==null){status.setText(R.string.native_no_saved);return;}
        new com.google.android.material.dialog.MaterialAlertDialogBuilder(this).setTitle(append?R.string.native_scan_result:R.string.native_import_result)
            .setMessage(value.length()>1000?value.substring(0,1000)+"…":value)
            .setNegativeButton(android.R.string.cancel,null)
            .setPositiveButton(R.string.native_accept,(d,w)->{
                try{
                    String next=append&&!draft.getText().toString().isEmpty()?draft.getText()+"\n"+value:value;
                    DraftContent.encode(next);draft.setText(next);status.setText(R.string.native_ready);
                }catch(IllegalArgumentException e){status.setText(R.string.native_invalid_text);}
            }).show();
    }
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        if(request!=pending||pending==0)return;
        pending=0;setControls(true);String value=pendingText;pendingText=null;
        if(result!=RESULT_OK){removeCamera();return;}
        if(request==LIVE_SCAN){try{String code=data==null?null:data.getStringExtra(LiveScanActivity.RESULT);DraftContent.encode(code);preview(code,true);}catch(RuntimeException e){status.setText(R.string.native_failed);}return;}
        if(request==AUTH_SAVE&&value!=null){
            runIO(()->{new DraftVault(this).save(value);return "";},v->status.setText(R.string.native_saved));return;
        }
        if(request==AUTH_LOAD){runIO(()->new DraftVault(this).load(),v->preview(v,false));return;}
        if(request==CAPTURE&&cameraFile!=null){
            File file=cameraFile;cameraFile=null;
            try{revokeUriPermission(FileProvider.getUriForFile(this,getPackageName()+".capture",file),
                Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION);}catch(RuntimeException ignored){}
            runIO(()->{try(InputStream in=new FileInputStream(file)){return BarcodeImage.decode(DraftContent.read(in,BarcodeImage.MAX_IMAGE_BYTES));}finally{file.delete();}},v->preview(v,true));return;
        }
        Uri uri=data==null?null:data.getData();
        if(uri==null||!"content".equals(uri.getScheme())){status.setText(R.string.native_failed);return;}
        if(request==PICK_TEXT)runIO(()->{try(InputStream in=getContentResolver().openInputStream(uri)){return DraftContent.decode(DraftContent.read(in,DraftContent.MAX_BYTES));}},v->preview(v,false));
        else if(request==PICK_IMAGE)runIO(()->{try(InputStream in=getContentResolver().openInputStream(uri)){return BarcodeImage.decode(DraftContent.read(in,BarcodeImage.MAX_IMAGE_BYTES));}},v->preview(v,true));
        else if(request==EXPORT_TEXT&&value!=null)runIO(()->{try(OutputStream out=getContentResolver().openOutputStream(uri,"wt")){if(out==null)throw new java.io.IOException();out.write(DraftContent.encode(value));}return "";},v->status.setText(R.string.native_exported));
    }
    @Override protected void onDestroy(){
        destroyed=true;io.shutdownNow();
        if(!isChangingConfigurations())removeCamera();
        super.onDestroy();
    }
}
