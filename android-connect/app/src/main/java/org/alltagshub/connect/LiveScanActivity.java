package org.alltagshub.connect;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.widget.*;
import androidx.activity.ComponentActivity;
import androidx.camera.core.*;
import androidx.camera.lifecycle.ProcessCameraProvider;
import androidx.camera.view.PreviewView;
import androidx.core.content.ContextCompat;
import com.google.common.util.concurrent.ListenableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;

/** Foreground-only camera. The result is text reviewed by the caller, never a link action. */
public final class LiveScanActivity extends ComponentActivity {
    static final String RESULT="scan_result";
    private PreviewView view;
    private TextView status;
    private ProcessCameraProvider provider;
    private ImageAnalysis analysis;
    private Preview preview;
    private final ExecutorService worker=Executors.newSingleThreadExecutor();
    private final AtomicBoolean complete=new AtomicBoolean();
    private boolean destroyed;
    @Override public void onCreate(Bundle b){
        super.onCreate(b);getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        LinearLayout layout=new LinearLayout(this);layout.setOrientation(LinearLayout.VERTICAL);
        layout.setOnApplyWindowInsetsListener((v,i)->{if(android.os.Build.VERSION.SDK_INT>=30){android.graphics.Insets a=i.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());v.setPadding(a.left,a.top,a.right,a.bottom);}else v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());return i;});
        status=new TextView(this);status.setText(R.string.live_scan_help);status.setTextSize(17);status.setPadding(16,16,16,16);layout.addView(status);
        view=new PreviewView(this);view.setImplementationMode(PreviewView.ImplementationMode.COMPATIBLE);layout.addView(view,new LinearLayout.LayoutParams(-1,0,1));
        Button close=new com.google.android.material.button.MaterialButton(this);close.setText(android.R.string.cancel);close.setAllCaps(false);close.setMinHeight(Math.round(48*getResources().getDisplayMetrics().density));close.setOnClickListener(v->finish());layout.addView(close);
        setContentView(layout);layout.requestApplyInsets();
        if(checkSelfPermission(Manifest.permission.CAMERA)==PackageManager.PERMISSION_GRANTED)startCamera();else requestPermissions(new String[]{Manifest.permission.CAMERA},1);
    }
    @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] results){
        super.onRequestPermissionsResult(code,permissions,results);
        if(code==1){if(results.length==1&&results[0]==PackageManager.PERMISSION_GRANTED)startCamera();else status.setText(R.string.live_scan_permission);}
    }
    private void startCamera(){
        ListenableFuture<ProcessCameraProvider> ready=ProcessCameraProvider.getInstance(this);
        ready.addListener(()->{
            if(destroyed||isFinishing())return;
            try{
                provider=ready.get();preview=new Preview.Builder().build();preview.setSurfaceProvider(view.getSurfaceProvider());
                analysis=new ImageAnalysis.Builder().setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
                    .setTargetResolution(new android.util.Size(640,480)).build();
                analysis.setAnalyzer(worker,this::frame);
                provider.bindToLifecycle(this,CameraSelector.DEFAULT_BACK_CAMERA,preview,analysis);
            }catch(Exception e){status.setText(R.string.native_unavailable);}
        },ContextCompat.getMainExecutor(this));
    }
    private void frame(ImageProxy frame){
        try{
            if(complete.get()||frame.getPlanes().length==0)return;
            ImageProxy.PlaneProxy y=frame.getPlanes()[0];int width=frame.getWidth(),height=frame.getHeight();
            String text=LiveCodeDecoder.decode(LiveCodeDecoder.plane(y.getBuffer(),width,height,y.getRowStride(),y.getPixelStride()),width,height);
            if(text!=null&&complete.compareAndSet(false,true))runOnUiThread(()->{
                if(destroyed||isFinishing())return;
                setResult(RESULT_OK,new Intent().putExtra(RESULT,text));finish();
            });
        }catch(RuntimeException ignored){}finally{frame.close();}
    }
    @Override protected void onDestroy(){
        destroyed=true;complete.set(true);if(analysis!=null)analysis.clearAnalyzer();if(provider!=null&&analysis!=null&&preview!=null)provider.unbind(preview,analysis);
        worker.shutdownNow();super.onDestroy();
    }
}
