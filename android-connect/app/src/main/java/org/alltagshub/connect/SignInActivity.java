package org.alltagshub.connect;

import android.annotation.SuppressLint;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.text.InputType;
import android.view.View;
import android.view.WindowManager;
import android.view.inputmethod.EditorInfo;
import android.webkit.CookieManager;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebStorage;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import androidx.activity.ComponentActivity;
import androidx.activity.OnBackPressedCallback;
import com.google.android.material.button.MaterialButton;
import java.net.URI;

/**
 * Signs in on Home Assistant's own page. The app never sees the password: it only reads the one-time code
 * that Home Assistant hands over at the end, and only this attempt can use that code (PKCE).
 */
public final class SignInActivity extends ComponentActivity {
    private Ui ui;
    private HomeLink link;
    private ScrollView form;
    private LinearLayout page;
    private FrameLayout holder;
    private EditText input;
    private TextView status,host;
    private MaterialButton next;
    private WebView web;
    private OAuthAttempt attempt;
    private URI server;
    private boolean busy;

    @Override protected void onCreate(Bundle state){
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        ui=new Ui(this);link=HomeLink.get(this);
        FrameLayout root=ui.frame();root.setBackgroundColor(ui.color(R.color.ground));Ui.insets(root);
        root.addView(form=address(),new FrameLayout.LayoutParams(-1,-1));
        root.addView(page=page(),new FrameLayout.LayoutParams(-1,-1));page.setVisibility(View.GONE);
        setContentView(root);
        if(state==null&&!link.home.lastServer().isEmpty())input.setText(link.home.lastServer());
        if(link.home.problem()==Household.Problem.EXPIRED)status.setText(R.string.sign_in_expired);
        getOnBackPressedDispatcher().addCallback(this,new OnBackPressedCallback(true){
            @Override public void handleOnBackPressed(){
                if(page.getVisibility()==View.VISIBLE){if(web!=null&&web.canGoBack())web.goBack();else cancel(0);}
                else finishAffinity();
            }
        });
    }
    private ScrollView address(){
        ScrollView scroll=new ScrollView(this);scroll.setFillViewport(true);
        LinearLayout box=ui.column();box.setPadding(ui.dp(24),ui.dp(32),ui.dp(24),ui.dp(24));box.setFocusableInTouchMode(true);
        android.widget.ImageView logo=new android.widget.ImageView(this);logo.setImageResource(R.drawable.ic_alltagshub);logo.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        box.addView(logo,new LinearLayout.LayoutParams(ui.dp(64),ui.dp(64)));
        box.addView(ui.heading(getString(R.string.sign_in_title),Ui.TITLE),ui.wide(20));
        box.addView(ui.text(getString(R.string.sign_in_intro),Ui.BODY,R.color.muted),ui.wide(6));
        TextView label=ui.heading(getString(R.string.endpoint_label),Ui.SECOND);box.addView(label,ui.wide(24));
        input=new EditText(this);input.setId(R.id.endpoint_input);label.setLabelFor(input.getId());
        input.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_URI);input.setSingleLine(true);input.setImeOptions(EditorInfo.IME_ACTION_GO);
        input.setFilters(new android.text.InputFilter[]{new android.text.InputFilter.LengthFilter(2048)});
        input.setHint("https://home.example.org");input.setMinHeight(ui.dp(52));input.setTextSize(Ui.BODY);
        input.setOnEditorActionListener((v,action,event)->{if(action==EditorInfo.IME_ACTION_GO){check();return true;}return false;});
        box.addView(input,ui.wide(4));
        status=ui.text(getString(R.string.sign_in_address_help),Ui.SECOND,R.color.muted);status.setId(R.id.connection_status);
        status.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);box.addView(status,ui.wide(6));
        next=ui.button(R.string.sign_in_next,true,this::check);next.setId(R.id.check_address);box.addView(next,ui.wide(20));
        box.addView(ui.text(getString(R.string.sign_in_privacy),Ui.SECOND,R.color.muted),ui.wide(12));
        MaterialButton browser=ui.button(R.string.open_in_browser,false,()->{URI typed=typed();if(typed!=null)BrowserLink.tab(this,Endpoint.panel(typed.toASCIIString()));});
        browser.setId(R.id.open_panel);box.addView(browser,ui.wide(28));
        box.addView(ui.button(R.string.device_tools,false,()->startActivity(new Intent(this,DeviceToolsActivity.class))),ui.wide(4));
        AdaptiveForm.attach(scroll,box);return scroll;
    }
    private LinearLayout page(){
        LinearLayout box=ui.column();LinearLayout bar=ui.line();bar.setPadding(ui.dp(16),0,ui.dp(8),0);bar.setMinimumHeight(ui.dp(56));bar.setBackgroundColor(ui.color(R.color.surface));
        // People should see where they are about to type their password.
        host=ui.heading("",Ui.SECOND);host.setSingleLine(true);host.setEllipsize(android.text.TextUtils.TruncateAt.START);bar.addView(host,Ui.grow());
        bar.addView(ui.button(android.R.string.cancel,false,()->cancel(0)));box.addView(bar,Ui.wide());
        holder=ui.frame();box.addView(holder,new LinearLayout.LayoutParams(-1,0,1));return box;
    }
    private URI typed(){
        try{URI value=Endpoint.typed(input.getText().toString());input.setError(null);return value;}
        catch(IllegalArgumentException e){
            boolean plain=input.getText().toString().trim().toLowerCase(java.util.Locale.ROOT).startsWith("http://");
            status.setText(plain?R.string.sign_in_http:R.string.address_invalid);input.setError(getString(R.string.address_invalid));return null;
        }
    }
    private void busy(boolean on,int message){busy=on;next.setEnabled(!on);input.setEnabled(!on);if(message!=0)status.setText(message);}
    private void check(){
        if(busy)return;
        URI candidate=typed();if(candidate==null)return;
        input.setText(candidate.toASCIIString());busy(true,R.string.sign_in_checking);
        link.background(()->{
            HaAuth.Check result=link.home.check(candidate);
            link.onMain(()->{
                if(isDestroyed())return;
                switch(result){
                    case READY: busy(false,R.string.sign_in_address_help);open(candidate);break;
                    case CERTIFICATE: busy(false,R.string.sign_in_certificate);break;
                    case MOVED: busy(false,R.string.sign_in_moved);break;
                    case NOT_HOME_ASSISTANT: busy(false,R.string.sign_in_not_ha);break;
                    default: busy(false,R.string.sign_in_unreachable);
                }
            });
        });
    }
    @SuppressLint("SetJavaScriptEnabled") // Home Assistant's sign-in page is a web app. It gets no bridge into this app.
    private void open(URI target){
        server=target;
        attempt=new OAuthAttempt(target.toASCIIString(),Endpoint.client(target).toASCIIString(),Endpoint.callback(target).toASCIIString(),System.currentTimeMillis());
        web=new WebView(this);WebSettings settings=web.getSettings();settings.setJavaScriptEnabled(true);settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);settings.setAllowContentAccess(false);settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
        web.setWebViewClient(new WebViewClient(){
            private boolean take(Uri url){
                String expected=Endpoint.callback(server).toASCIIString(),value=url.toString();
                if(!Endpoint.same(server,value)||!expected.equals(value.split("[?#]",2)[0]))return false;
                finishSignIn(value);return true;
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request){
                if(!request.isForMainFrame())return false;
                if(take(request.getUrl()))return true;
                // A household may sign in through another service. Only encrypted pages, and the address stays visible.
                return !"https".equalsIgnoreCase(request.getUrl().getScheme());
            }
            @Override public void onPageStarted(WebView view,String url,android.graphics.Bitmap icon){
                Uri address=Uri.parse(url);if(take(address)){view.stopLoading();return;}host.setText(address.getHost());
            }
            @Override public void onReceivedError(WebView view,WebResourceRequest request,WebResourceError error){if(request.isForMainFrame()&&attempt!=null)cancel(R.string.sign_in_unreachable);}
        });
        holder.removeAllViews();holder.addView(web,new FrameLayout.LayoutParams(-1,-1));
        form.setVisibility(View.GONE);page.setVisibility(View.VISIBLE);host.setText(target.getHost());
        web.loadUrl(attempt.authorizeUrl().toASCIIString());
    }
    private void finishSignIn(String callback){
        OAuthAttempt current=attempt;URI origin=server;if(current==null)return;
        attempt=null;closePage();busy(true,R.string.sign_in_finishing);
        link.background(()->{
            int problem=0;
            try{link.home.signIn(current,origin,URI.create(callback));}
            catch(IllegalStateException e){problem=R.string.sign_in_too_late;}
            catch(HaError|java.io.IOException|IllegalArgumentException e){problem=R.string.sign_in_failed;}
            int message=problem;
            link.onMain(()->{
                if(isDestroyed())return;
                if(message!=0){busy(false,message);return;}
                SyncJob.plan(this);startActivity(new Intent(this,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP));finish();
            });
        });
    }
    private void cancel(int message){
        if(attempt!=null){attempt.cancel();attempt=null;}
        closePage();busy(false,message==0?R.string.sign_in_address_help:message);
    }
    private void closePage(){
        if(web!=null){web.stopLoading();holder.removeAllViews();web.destroy();web=null;}
        // The full view uses the session of the app. Nothing of the sign-in page has to stay.
        CookieManager.getInstance().removeAllCookies(null);WebStorage.getInstance().deleteAllData();
        page.setVisibility(View.GONE);form.setVisibility(View.VISIBLE);
    }
    @Override protected void onDestroy(){if(attempt!=null)attempt.cancel();if(web!=null){holder.removeAllViews();web.destroy();web=null;}super.onDestroy();}
}
