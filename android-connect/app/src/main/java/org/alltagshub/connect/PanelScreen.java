package org.alltagshub.connect;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.os.Message;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebStorage;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import androidx.core.content.FileProvider;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.webkit.JavaScriptReplyProxy;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import java.io.File;
import java.net.URI;
import java.util.Collections;
import java.util.Set;

/** The complete Alltagshub, signed in through the app. Only Alltagshub's own page on the household's server ever opens here. */
final class PanelScreen {
    /** Why Alltagshub cannot be shown right now. */
    enum Fault { OFFLINE, OUTDATED, CERTIFICATE, WEB_VIEW, STOPPED }
    private enum State { NONE, LOADING, READY, FAILED }
    /** After this time the saved household is more useful than a progress circle. */
    private static final long PATIENCE=12_000,CALM=60_000;
    static final int FILES=410,SAVE=411,CAMERA=412,CAMERA_PAGE=413;
    private final MainActivity host;
    private final Ui ui;
    private final FrameLayout box;
    private final LinearLayout cover;
    private final Runnable late=()->failed(Fault.OFFLINE);
    private WebView web;
    private URI server;
    private State state=State.NONE;
    private Fault fault;
    private JavaScriptReplyProxy page;
    private long stopped;
    private int colour;
    private View full;
    private WebChromeClient.CustomViewCallback fullDone;
    private boolean awake;
    private ValueCallback<Uri[]> chooser;
    private WebChromeClient.FileChooserParams chooserParams;
    private Uri photo;
    private PermissionRequest camera;
    private byte[] file;

    PanelScreen(MainActivity host){
        this.host=host;ui=new Ui(host);box=ui.frame();cover=ui.column();cover.setGravity(android.view.Gravity.CENTER);
        android.widget.ImageView logo=new android.widget.ImageView(host);logo.setImageResource(R.drawable.ic_alltagshub);logo.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        cover.addView(logo,new LinearLayout.LayoutParams(ui.dp(72),ui.dp(72)));
        android.widget.TextView text=ui.text(ui.string(R.string.panel_loading),Ui.BODY,R.color.muted);text.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        LinearLayout.LayoutParams place=new LinearLayout.LayoutParams(-2,-2);place.topMargin=ui.dp(16);cover.addView(text,place);
        box.addView(cover,new FrameLayout.LayoutParams(-1,-1));
    }
    View view(){return box;}
    boolean ready(){return state==State.READY;}
    boolean loading(){return state==State.LOADING;}
    /** Null while everything is fine. */
    Fault fault(){return state==State.FAILED?fault:null;}
    /** Colour behind the status bar, so that Alltagshub reaches from edge to edge. 0 before the page is there. */
    int colour(){return state==State.READY?colour:0;}
    static boolean supported(){return WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER);}

    /** {@code view} is one of {@link Endpoint#VIEWS}, or null to continue where the person left off. */
    void open(String view){
        URI target=host.link.home.server();if(target==null)return;
        if(!supported()){failed(Fault.WEB_VIEW);return;}
        if(web!=null&&!target.equals(server))close();
        if(web==null){server=target;create();state=State.NONE;}
        if(state==State.READY){if(view!=null)send(PanelBridge.view(view));return;}
        if(state==State.LOADING&&view==null)return;
        state=State.LOADING;fault=null;page=null;cover.setBackgroundColor(ui.color(R.color.ground));cover.setVisibility(View.VISIBLE);
        box.removeCallbacks(late);box.postDelayed(late,PATIENCE);
        web.loadUrl(Endpoint.app(server,view==null?new AppPrefs(host).start():view).toASCIIString());
    }
    private void failed(Fault why){
        box.removeCallbacks(late);if(state==State.READY)return;
        state=State.FAILED;fault=why;host.panelFailed();
    }
    /** Reaches only the page that asked, on the household's own server. */
    private void send(String message){if(page!=null&&web!=null&&Endpoint.isApp(server,web.getUrl()))page.postMessage(message);}

    @SuppressLint("SetJavaScriptEnabled") // Alltagshub is a web app. Pages of other servers never open here.
    private void create(){
        web=new WebView(host);web.setBackgroundColor(ui.color(R.color.ground));
        WebSettings settings=web.getSettings();settings.setJavaScriptEnabled(true);settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);settings.setAllowContentAccess(false);settings.setGeolocationEnabled(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);settings.setSupportMultipleWindows(true);settings.setMediaPlaybackRequiresUserGesture(false);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
        Set<String> origin=Collections.singleton(server.toASCIIString());
        WebViewCompat.addWebMessageListener(web,PanelBridge.APP,origin,(view,message,source,main,reply)->{
            if(main&&view==web&&Endpoint.same(server,source.toString())&&Endpoint.isApp(server,view.getUrl())){page=reply;heard(PanelBridge.read(message.getData()));}
        });
        if(WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT))WebViewCompat.addDocumentStartJavaScript(web,PanelBridge.SCRIPT,origin);
        web.setWebViewClient(new Client());web.setWebChromeClient(new Chrome());
        // Files the page creates itself arrive through the bridge. Everything else is a normal link.
        web.setDownloadListener((url,agent,disposition,mime,length)->outside(Uri.parse(url)));
        box.addView(web,0,new FrameLayout.LayoutParams(-1,-1));
    }
    private void outside(Uri address){if(Endpoint.outside(server,address.toString()))BrowserLink.open(host,address);}

    private void heard(PanelBridge.Message message){
        WebView asked=web;
        switch(message.kind){
            case TOKEN: host.link.token(message.data.optBoolean("force"),token->{if(web==asked)send(PanelBridge.token(token));});break;
            case READY:
                box.removeCallbacks(late);if(state==State.READY)break;
                state=State.READY;fault=null;cover.setVisibility(View.GONE);web.clearHistory();host.panelReady();break;
            case COLOUR: colour=PanelBridge.colour(message.data);host.colours();break;
            case SETTINGS: host.show(MainActivity.MORE);break;
            case OPEN: outside(Uri.parse(message.data.optString("url")));break;
            case BACK: host.leave();break;
            case AWAKE: awake=message.data.optBoolean("on");keepOn();break;
            case TOO_BIG: host.say(ui.string(R.string.panel_file_big),0,null);break;
            case FILE:
                try{file=Base64.decode(message.data.optString("data"),Base64.DEFAULT);}catch(IllegalArgumentException e){return;}
                start(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(PanelBridge.mime(message.data.optString("mime")))
                    .putExtra(Intent.EXTRA_TITLE,PanelBridge.fileName(message.data.optString("name"))),SAVE);
                break;
            default: break;
        }
    }
    private boolean start(Intent intent,int code){
        try{host.startActivityForResult(intent,code);return true;}
        catch(android.content.ActivityNotFoundException|SecurityException e){host.say(ui.string(R.string.native_unavailable),0,null);return false;}
    }
    private void keepOn(){
        if(awake||full!=null)host.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else host.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }
    /** Another tab of the app is on screen: the page rests and the screen may turn off again. */
    void visible(boolean on){
        if(web==null)return;
        if(on){web.onResume();keepOn();}else{leaveFull();web.onPause();host.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);}
    }
    /** True if the back gesture was used here. The page answers with BACK when nothing is left to close. */
    boolean back(){
        if(full!=null){leaveFull();return true;}
        if(state!=State.READY||page==null)return false;
        send(PanelBridge.back());return true;
    }
    void close(){
        leaveFull();if(chooser!=null){chooser.onReceiveValue(null);chooser=null;}
        if(web!=null){WebView old=web;web=null;box.removeView(old);old.stopLoading();old.destroy();}
        box.removeCallbacks(late);page=null;state=State.NONE;fault=null;colour=0;cover.setVisibility(View.VISIBLE);awake=false;keepOn();
    }
    /** After signing out nothing of the household stays in the web view. */
    void forget(){
        if(web!=null)web.clearCache(true);
        close();clearPhotos();CookieManager.getInstance().removeAllCookies(null);WebStorage.getInstance().deleteAllData();
    }

    private final class Client extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request){
            if(!request.isForMainFrame())return false;
            if(Endpoint.isApp(server,request.getUrl().toString()))return false;
            if(request.hasGesture())outside(request.getUrl());
            return true;
        }
        @Override public void onPageStarted(WebView view,String url,android.graphics.Bitmap icon){
            if(!Endpoint.isApp(server,url)&&!"about:blank".equals(url)){view.stopLoading();view.loadUrl("about:blank");failed(Fault.OFFLINE);}
        }
        @Override public void onReceivedError(WebView view,WebResourceRequest request,WebResourceError error){if(request.isForMainFrame())failed(Fault.OFFLINE);}
        @Override public void onReceivedHttpError(WebView view,WebResourceRequest request,android.webkit.WebResourceResponse answer){
            if(request.isForMainFrame())failed(answer.getStatusCode()==404?Fault.OUTDATED:Fault.OFFLINE);
        }
        /** A certificate the device does not trust is never waved through. */
        @Override public void onReceivedSslError(WebView view,android.webkit.SslErrorHandler handler,android.net.http.SslError error){handler.cancel();failed(Fault.CERTIFICATE);}
        @Override public boolean onRenderProcessGone(WebView view,RenderProcessGoneDetail detail){
            if(view!=web)return true;
            // Android needed the memory. Once is normal, again right away would be a loop.
            long now=android.os.SystemClock.elapsedRealtime();boolean again=stopped>0&&now-stopped<CALM;stopped=now;
            close();if(again)failed(Fault.STOPPED);else host.panelStopped();
            return true;
        }
    }
    private final class Chrome extends WebChromeClient {
        @Override public void onShowCustomView(View view,CustomViewCallback done){
            if(full!=null){done.onCustomViewHidden();return;}
            full=view;fullDone=done;view.setBackgroundColor(ui.color(R.color.ground));
            ((ViewGroup)host.getWindow().getDecorView()).addView(view,new ViewGroup.LayoutParams(-1,-1));bars(false);keepOn();
        }
        @Override public void onHideCustomView(){leaveFull();}
        @Override public boolean onCreateWindow(WebView view,boolean dialog,boolean gesture,Message result){
            if(!gesture)return false;
            WebView child=new WebView(host);child.getSettings().setAllowFileAccess(false);
            boolean[] left={false};
            child.setWebViewClient(new WebViewClient(){
                @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest request){left[0]=true;outside(request.getUrl());v.post(v::destroy);return true;}
            });
            ((WebView.WebViewTransport)result.obj).setWebView(child);result.sendToTarget();
            // An empty window that Alltagshub fills itself is a page to print.
            box.postDelayed(()->{if(!left[0]&&!host.isFinishing())print(child);},900);
            return true;
        }
        @Override public void onPermissionRequest(PermissionRequest request){
            if(!Endpoint.same(server,request.getOrigin().toString())||!java.util.Arrays.equals(request.getResources(),new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE})){request.deny();return;}
            if(host.checkSelfPermission(Manifest.permission.CAMERA)==PackageManager.PERMISSION_GRANTED){request.grant(request.getResources());return;}
            if(camera!=null)camera.deny();
            camera=request;host.requestPermissions(new String[]{Manifest.permission.CAMERA},CAMERA_PAGE);
        }
        @Override public void onPermissionRequestCanceled(PermissionRequest request){if(camera==request)camera=null;}
        @Override public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> answer,FileChooserParams params){
            if(chooser!=null)chooser.onReceiveValue(null);
            chooser=answer;chooserParams=params;
            // Without the permission the choice would silently lack the camera. A refusal still leads to the files.
            if(images(params)&&host.checkSelfPermission(Manifest.permission.CAMERA)!=PackageManager.PERMISSION_GRANTED&&host.getPackageManager().hasSystemFeature(PackageManager.FEATURE_CAMERA_ANY))
                host.requestPermissions(new String[]{Manifest.permission.CAMERA},CAMERA);
            else choose();
            return true;
        }
    }
    private static boolean images(WebChromeClient.FileChooserParams params){
        for(String type:params.getAcceptTypes())if(type.startsWith("image/"))return true;
        return false;
    }
    private void choose(){
        if(chooser==null)return;
        Intent pick=chooserParams.createIntent();
        if(chooserParams.getMode()==WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE)pick.putExtra(Intent.EXTRA_ALLOW_MULTIPLE,true);
        Intent all=Intent.createChooser(pick,null);photo=null;
        if(images(chooserParams)&&host.checkSelfPermission(Manifest.permission.CAMERA)==PackageManager.PERMISSION_GRANTED){
            File folder=new File(host.getCacheDir(),"barcode_capture");
            if(folder.isDirectory()||folder.mkdirs()){
                clearPhotos();
                photo=FileProvider.getUriForFile(host,host.getPackageName()+".capture",new File(folder,"photo-"+java.util.UUID.randomUUID()+".jpg"));
                Intent take=new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT,photo).addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION|Intent.FLAG_GRANT_READ_URI_PERMISSION);
                take.setClipData(android.content.ClipData.newRawUri("",photo));
                all.putExtra(Intent.EXTRA_INITIAL_INTENTS,new Intent[]{take});
            }
        }
        if(!start(all,FILES)){chooser.onReceiveValue(null);chooser=null;}
    }
    /** Photos taken for the page are only kept until the next one or until signing out. */
    private void clearPhotos(){
        File[] old=new File(host.getCacheDir(),"barcode_capture").listFiles((folder,name)->name.startsWith("photo-"));
        if(old!=null)for(File one:old)one.delete();
    }
    void permission(int code,boolean granted){
        if(code==CAMERA)choose();
        else if(code==CAMERA_PAGE&&camera!=null){PermissionRequest request=camera;camera=null;if(granted)request.grant(request.getResources());else request.deny();}
    }
    void result(int code,int result,Intent data){
        if(code==FILES&&chooser!=null){
            Uri[] chosen=result==Activity.RESULT_OK?WebChromeClient.FileChooserParams.parseResult(result,data):null;
            if(result==Activity.RESULT_OK&&data!=null&&data.getClipData()!=null&&data.getClipData().getItemCount()>0){
                chosen=new Uri[data.getClipData().getItemCount()];for(int i=0;i<chosen.length;i++)chosen[i]=data.getClipData().getItemAt(i).getUri();
            }
            if(result==Activity.RESULT_OK&&(chosen==null||chosen.length==0)&&photo!=null)chosen=new Uri[]{photo};
            chooser.onReceiveValue(chosen);chooser=null;photo=null;
        }else if(code==SAVE){
            byte[] content=file;file=null;Uri target=result==Activity.RESULT_OK&&data!=null?data.getData():null;
            if(content==null||target==null)return;
            host.link.now(()->{
                boolean saved=false;
                try(java.io.OutputStream out=host.getContentResolver().openOutputStream(target,"w")){if(out!=null){out.write(content);saved=true;}}catch(java.io.IOException|SecurityException e){/* Reported below. */}
                int text=saved?R.string.panel_file_saved:R.string.panel_file_failed;host.link.onMain(()->{if(!host.isDestroyed())host.say(ui.string(text),0,null);});
            });
        }
    }
    private void print(WebView page){
        PrintManager manager=(PrintManager)host.getSystemService(Activity.PRINT_SERVICE);
        String title=page.getTitle()==null||page.getTitle().isEmpty()?"Alltagshub":page.getTitle();
        if(manager==null){host.say(ui.string(R.string.native_unavailable),0,null);page.destroy();return;}
        android.print.PrintDocumentAdapter pages=page.createPrintDocumentAdapter(title);
        manager.print(title,new android.print.PrintDocumentAdapter(){
            @Override public void onLayout(android.print.PrintAttributes a,android.print.PrintAttributes b,android.os.CancellationSignal c,LayoutResultCallback d,Bundle e){pages.onLayout(a,b,c,d,e);}
            @Override public void onWrite(android.print.PageRange[] a,android.os.ParcelFileDescriptor b,android.os.CancellationSignal c,WriteResultCallback d){pages.onWrite(a,b,c,d);}
            @Override public void onFinish(){pages.onFinish();page.post(page::destroy);}
        },null);
    }
    private void bars(boolean visible){
        WindowInsetsControllerCompat bars=WindowCompat.getInsetsController(host.getWindow(),host.getWindow().getDecorView());
        bars.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        if(visible)bars.show(WindowInsetsCompat.Type.systemBars());else bars.hide(WindowInsetsCompat.Type.systemBars());
    }
    private void leaveFull(){
        if(full==null)return;
        View old=full;WebChromeClient.CustomViewCallback done=fullDone;full=null;fullDone=null;
        ((ViewGroup)old.getParent()).removeView(old);bars(true);keepOn();if(done!=null)done.onCustomViewHidden();
    }
}
