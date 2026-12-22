package org.alltagshub.connect;

import java.util.Locale;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * What Alltagshub's page and this app say to each other. Pure text in and out, so every rule here is covered
 * by plain tests. Unknown messages are ignored, and nothing from the page ever becomes code.
 */
final class PanelBridge {
    static final String APP="alltagshubApp";
    static final int FILE_LIMIT=25<<20;
    enum Kind { TOKEN, READY, COLOUR, SETTINGS, OPEN, BACK, FILE, TOO_BIG, AWAKE, NONE }
    static final class Message {
        final Kind kind;final JSONObject data;
        Message(Kind kind,JSONObject data){this.kind=kind;this.data=data;}
    }
    private static final Message NONE=new Message(Kind.NONE,new JSONObject());
    private PanelBridge(){}
    static Message read(String text){
        try{
            JSONObject message=new JSONObject(text);
            switch(message.optString("type")){
                case "token": return new Message(Kind.TOKEN,message);
                case "ready": return new Message(Kind.READY,message);
                case "colour": return colour(message)==0?NONE:new Message(Kind.COLOUR,message);
                case "settings": return new Message(Kind.SETTINGS,message);
                case "open": return message.optString("url").startsWith("https://")?new Message(Kind.OPEN,message):NONE;
                case "back": return new Message(Kind.BACK,message);
                case "file": return message.optString("data").length()<=FILE_LIMIT/3*4+8?new Message(Kind.FILE,message):new Message(Kind.TOO_BIG,message);
                case "too_big": return new Message(Kind.TOO_BIG,message);
                case "awake": return new Message(Kind.AWAKE,message);
                default: return NONE;
            }
        }catch(JSONException|NullPointerException e){return NONE;}
    }
    /** An opaque colour, or 0 if the page sent anything else. */
    static int colour(JSONObject message){
        org.json.JSONArray rgb=message.optJSONArray("rgb");if(rgb==null||rgb.length()!=3)return 0;
        int value=0xff;
        for(int i=0;i<3;i++){int part=rgb.optInt(i,-1);if(part<0||part>255)return 0;value=value<<8|part;}
        return value;
    }
    /** Dark symbols of the device are only readable on a light colour. */
    static boolean light(int colour){return (299*(colour>>16&255)+587*(colour>>8&255)+114*(colour&255))/1000>=140;}
    private static String say(String type,String key,Object value){
        try{return new JSONObject().put("type",type).put(key,value).toString();}catch(JSONException e){throw new IllegalStateException(e);}
    }
    static String token(Household.Token token){return say("token","value",token==null?JSONObject.NULL:token.value);}
    static String view(String view){return say("view","view",view);}
    static String back(){return "{\"type\":\"back\"}";}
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
    /** Runs before the page: saves files and keeps the screen on. A web view has a wake lock too, but refuses every request. */
    static final String SCRIPT="(()=>{const app=window."+APP+";if(!app)return;const post=m=>app.postMessage(JSON.stringify(m));"
        +"const save=a=>{const name=a.download;fetch(a.href).then(r=>r.blob()).then(b=>{if(b.size>"+FILE_LIMIT+"){post({type:'too_big'});return}"
        +"const f=new FileReader();f.onload=()=>post({type:'file',name,mime:b.type,data:String(f.result).split(',')[1]||''});f.readAsDataURL(b)}).catch(()=>{})};"
        +"const own=a=>a&&a.hasAttribute&&a.hasAttribute('download')&&/^(blob|data):/.test(a.href);"
        +"const click=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(own(this))save(this);else click.call(this)};"
        +"document.addEventListener('click',e=>{const a=e.isTrusted&&e.composedPath().find(own);if(a){e.preventDefault();save(a)}},true);"
        +"const held=new Set(),tell=()=>post({type:'awake',on:held.size>0});"
        +"Object.defineProperty(navigator,'wakeLock',{value:{request:async()=>{const l=new EventTarget();l.type='screen';l.released=false;"
        +"l.release=async()=>{if(l.released)return;l.released=true;held.delete(l);tell();l.dispatchEvent(new Event('release'))};held.add(l);tell();return l}}});"
        +"document.addEventListener('visibilitychange',()=>{if(document.hidden)for(const l of [...held])l.release()})})()";
}
