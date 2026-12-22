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
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import java.io.File;
import java.net.URI;
import java.util.Collections;
import java.util.Set;

/** The complete Alltagshub, signed in through the app. The page only gets a bridge on the household's own server. */
final class PanelScreen {
    static final int FILES=410,SAVE=411,CAMERA=412,CAMERA_PAGE=413;
    private final MainActivity host;
    private final Ui ui;
    private final FrameLayout box;
    private final LinearLayout problem;
    private WebView web;
    private URI server;
    private boolean fresh,failed;
    private View full;
    private WebChromeClient.CustomViewCallback fullDone;
    private boolean awake;
    private ValueCallback<Uri[]> chooser;
    private WebChromeClient.FileChooserParams chooserParams;
    private Uri photo;
    private PermissionRequest camera;
    private byte[] file;

    PanelScreen(MainActivity host){
        this.host=host;ui=new Ui(host);box=ui.frame();problem=ui.column();problem.setPadding(ui.dp(24),ui.dp(48),ui.dp(24),ui.dp(24));
        problem.setGravity(android.view.Gravity.CENTER_HORIZONTAL);problem.setBackgroundColor(ui.color(R.color.ground));problem.setVisibility(View.GONE);
        box.addView(problem,new FrameLayout.LayoutParams(-1,-1));
    }
    View view(){return box;}
    boolean started(){return web!=null;}
    static boolean supported(){return WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER);}

    /** {@code view} is one of {@link Endpoint#VIEWS}, or null to continue where the person left off. */
    void open(String view){
        URI target=host.link.home.server();if(target==null)return;
        if(!supported()){message(R.string.panel_old_webview,R.string.open_in_browser,()->BrowserLink.tab(host,Endpoint.panel(target.toASCIIString())));return;}
        if(web!=null&&!target.equals(server))close();
        boolean first=web==null;
        if(first){server=target;create();}
        if(first||view!=null||failed)load(Endpoint.panel(target.toASCIIString(),view==null?"dashboard":view).toASCIIString());
    }
    private void load(String url){failed=false;fresh=true;problem.setVisibility(View.GONE);web.setVisibility(View.VISIBLE);web.loadUrl(url);}
    private void message(int text,int action,Runnable run){
        problem.removeAllViews();problem.addView(ui.text(ui.string(text),Ui.BODY,R.color.ink),Ui.wide());problem.addView(ui.button(action,true,run),ui.wide(16));
        problem.addView(ui.button(R.string.back_to_app,false,()->host.show(AppPrefs.TODAY)),ui.wide(4));
        problem.setVisibility(View.VISIBLE);if(web!=null)web.setVisibility(View.INVISIBLE);
    }

    @SuppressLint("SetJavaScriptEnabled") // Alltagshub is a web app. Pages of other servers never open here.
    private void create(){
        web=new WebView(host);web.setBackgroundColor(ui.color(R.color.ground));
        WebSettings settings=web.getSettings();settings.setJavaScriptEnabled(true);settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);settings.setAllowContentAccess(false);settings.setGeolocationEnabled(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);settings.setSupportMultipleWindows(true);settings.setMediaPlaybackRequiresUserGesture(false);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
        Set<String> origin=Collections.singleton(server.toASCIIString());
        WebViewCompat.addWebMessageListener(web,PanelBridge.HA,origin,(view,message,source,main,reply)->{if(main&&view==web&&trusted(source))homeAssistant(PanelBridge.fromHomeAssistant(message.getData()));});
        WebViewCompat.addWebMessageListener(web,PanelBridge.APP,origin,(view,message,source,main,reply)->{if(main&&view==web&&trusted(source))page(PanelBridge.fromPage(message.getData()));});
        if(WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT))WebViewCompat.addDocumentStartJavaScript(web,PanelBridge.SCRIPT,origin);
        web.setWebViewClient(new Client());web.setWebChromeClient(new Chrome());
        // Files the page creates itself arrive through the bridge. Everything else is a normal link of the server.
        web.setDownloadListener((url,agent,disposition,mime,length)->{if(Endpoint.same(server,url))BrowserLink.open(host,Uri.parse(url));});
        box.addView(web,0,new FrameLayout.LayoutParams(-1,-1));
    }
    private boolean trusted(Uri source){return Endpoint.same(server,source.toString());}
    /** Checked again right before every answer: a session never reaches another page. */
    private void run(String script){if(web!=null&&Endpoint.same(server,web.getUrl()))web.evaluateJavascript(script,null);}

    private void homeAssistant(PanelBridge.Message message){
        WebView asked=web;
        switch(message.kind){
            case TOKEN: host.link.token(message.data.optBoolean("force"),token->{if(web==asked)run(PanelBridge.token(token));});break;
            case SIGN_OUT: run(PanelBridge.signedOut());host.signOut();break;
            case CONFIG: run(PanelBridge.config(message.data.optInt("id"),BuildConfig.VERSION_NAME));break;
            case SETTINGS: host.show("more");break;
            default: break;
        }
    }
    private void page(PanelBridge.Message message){
        switch(message.kind){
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
    /** True if the page used the back gesture itself. */
    boolean back(){
        if(full!=null){leaveFull();return true;}
        if(web!=null&&!failed&&web.canGoBack()){web.goBack();return true;}
        return false;
    }
    void close(){
        leaveFull();if(chooser!=null){chooser.onReceiveValue(null);chooser=null;}
        if(web!=null){WebView old=web;web=null;box.removeView(old);old.stopLoading();old.destroy();}
        awake=false;keepOn();problem.setVisibility(View.GONE);
    }
    /** After signing out nothing of the household stays in the web view. */
    void forget(){
        if(web!=null)web.clearCache(true);
        close();clearPhotos();CookieManager.getInstance().removeAllCookies(null);WebStorage.getInstance().deleteAllData();
    }

    private final class Client extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request){
            if(!request.isForMainFrame())return false;
            if(Endpoint.same(server,request.getUrl().toString()))return false;
            if(request.hasGesture())BrowserLink.open(host,request.getUrl());
            return true;
        }
        @Override public void onPageStarted(WebView view,String url,android.graphics.Bitmap icon){
            if(!Endpoint.same(server,url)&&!"about:blank".equals(url)){view.stopLoading();view.loadUrl("about:blank");}
        }
        @Override public void onPageFinished(WebView view,String url){if(fresh&&!failed){fresh=false;view.clearHistory();}}
        @Override public void onReceivedError(WebView view,WebResourceRequest request,WebResourceError error){
            if(!request.isForMainFrame())return;
            failed=true;String url=request.getUrl().toString();
            message(R.string.panel_unreachable,R.string.try_again,()->{if(web!=null&&Endpoint.same(server,url))load(url);});
        }
        /** A certificate the device does not trust is never waved through. */
        @Override public void onReceivedSslError(WebView view,android.webkit.SslErrorHandler handler,android.net.http.SslError error){
            handler.cancel();
            if(!failed){failed=true;message(R.string.sign_in_certificate,R.string.try_again,()->{failed=true;open(null);});}
        }
        @Override public boolean onRenderProcessGone(WebView view,RenderProcessGoneDetail detail){
            if(view==web){close();message(R.string.panel_stopped,R.string.try_again,()->open(null));}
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
                @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest request){left[0]=true;BrowserLink.open(host,request.getUrl());v.post(v::destroy);return true;}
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
            if(images(params)&&host.checkSelfPermission(Manifest.permission.CAMERA)!=PackageManager.PERMISSION_GRANTED&&params.isCaptureEnabled())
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
