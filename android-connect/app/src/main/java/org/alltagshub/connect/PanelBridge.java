package org.alltagshub.connect;

import java.util.Locale;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * The words Home Assistant's own frontend uses to talk to an app, and a few of ours for things a web view
 * cannot do by itself. Pure text in and out, so every rule here is covered by plain tests.
 */
final class PanelBridge {
    static final String HA="externalAppV2",APP="alltagshubApp";
    static final int FILE_LIMIT=25<<20;
    enum Kind { TOKEN, SIGN_OUT, CONFIG, SETTINGS, FILE, TOO_BIG, AWAKE, NONE }
    static final class Message {
        final Kind kind;final JSONObject data;
        Message(Kind kind,JSONObject data){this.kind=kind;this.data=data;}
    }
    private static final Message NONE=new Message(Kind.NONE,new JSONObject());
    private PanelBridge(){}
    /** Unknown messages and unknown callbacks are ignored: page text never becomes code. */
    static Message fromHomeAssistant(String text){
        try{
            JSONObject message=new JSONObject(text),payload=message.optJSONObject("payload");
            if(payload==null)return NONE;
            switch(message.optString("type")){
                case "getExternalAuth": return "externalAuthSetToken".equals(payload.optString("callback"))?new Message(Kind.TOKEN,payload):NONE;
                case "revokeExternalAuth": return "externalAuthRevokeToken".equals(payload.optString("callback"))?new Message(Kind.SIGN_OUT,payload):NONE;
                case "externalBus":
                    if("config/get".equals(payload.optString("type")))return new Message(Kind.CONFIG,payload);
                    return "config_screen/show".equals(payload.optString("type"))?new Message(Kind.SETTINGS,payload):NONE;
                default: return NONE;
            }
        }catch(JSONException|NullPointerException e){return NONE;}
    }
    static Message fromPage(String text){
        try{
            JSONObject message=new JSONObject(text);
            switch(message.optString("type")){
                case "file": return message.optString("data").length()<=FILE_LIMIT/3*4+8?new Message(Kind.FILE,message):new Message(Kind.TOO_BIG,message);
                case "too_big": return new Message(Kind.TOO_BIG,message);
                case "awake": return new Message(Kind.AWAKE,message);
                default: return NONE;
            }
        }catch(JSONException|NullPointerException e){return NONE;}
    }
    static String token(Household.Token token){
        if(token==null)return "window.externalAuthSetToken&&window.externalAuthSetToken(false)";
        try{return "window.externalAuthSetToken&&window.externalAuthSetToken(true,"+safe(new JSONObject().put("access_token",token.value).put("expires_in",token.seconds))+")";}
        catch(JSONException e){throw new IllegalStateException(e);}
    }
    static String signedOut(){return "window.externalAuthRevokeToken&&window.externalAuthRevokeToken(true)";}
    static String config(int id,String version){
        try{
            JSONObject can=new JSONObject().put("hasSettingsScreen",true).put("hasSidebar",false).put("canWriteTag",false).put("hasExoPlayer",false).put("canCommissionMatter",false)
                .put("canImportThreadCredentials",false).put("canTransferThreadCredentialsToKeychain",false).put("hasAssist",false).put("hasBarCodeScanner",0)
                .put("canSetupImprov",false).put("downloadFileSupported",false).put("appVersion",version);
            return "window.externalBus&&window.externalBus("+safe(new JSONObject().put("id",id).put("type","result").put("success",true).put("result",can))+")";
        }catch(JSONException e){throw new IllegalStateException(e);}
    }
    /** JSON that is also valid inside a script. */
    private static String safe(JSONObject value){return value.toString().replace("\u2028","\\u2028").replace("\u2029","\\u2029").replace("<","\\u003c");}
    /** A name that is safe to suggest for a download. */
    static String fileName(String name){
        String clean=name==null?"":name.replaceAll("[\\p{Cntrl}\\\\/:*?\"<>|]"," ").trim();
        while(clean.startsWith("."))clean=clean.substring(1);
        return clean.isEmpty()?"alltagshub":clean.substring(0,Math.min(clean.length(),120));
    }
    static String mime(String type){
        String clean=type==null?"":type.toLowerCase(Locale.ROOT).split(";",2)[0].trim();
        return clean.matches("[a-z0-9.+-]+/[a-z0-9.+-]+")?clean:"application/octet-stream";
    }
    /** Runs before the page: saves files and keeps the screen on, both of which a web view does not offer. */
    static final String SCRIPT="(()=>{const app=window."+APP+";if(!app)return;const post=m=>app.postMessage(JSON.stringify(m));"
        +"const save=a=>{const name=a.download;fetch(a.href).then(r=>r.blob()).then(b=>{if(b.size>"+FILE_LIMIT+"){post({type:'too_big'});return}"
        +"const f=new FileReader();f.onload=()=>post({type:'file',name,mime:b.type,data:String(f.result).split(',')[1]||''});f.readAsDataURL(b)}).catch(()=>{})};"
        +"const own=a=>a&&a.hasAttribute&&a.hasAttribute('download')&&/^(blob|data):/.test(a.href);"
        +"const click=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(own(this))save(this);else click.call(this)};"
        +"document.addEventListener('click',e=>{const a=e.isTrusted&&e.composedPath().find(own);if(a){e.preventDefault();save(a)}},true);"
        +"if(!navigator.wakeLock){const held=new Set(),tell=()=>post({type:'awake',on:held.size>0});"
        +"Object.defineProperty(navigator,'wakeLock',{value:{request:async()=>{const l=new EventTarget();l.type='screen';l.released=false;"
        +"l.release=async()=>{if(l.released)return;l.released=true;held.delete(l);tell();l.dispatchEvent(new Event('release'))};held.add(l);tell();return l}}});"
        +"document.addEventListener('visibilitychange',()=>{if(document.hidden)for(const l of [...held])l.release()})}})()";
}
