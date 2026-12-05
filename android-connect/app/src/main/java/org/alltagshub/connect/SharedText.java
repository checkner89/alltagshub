package org.alltagshub.connect;

import android.content.Intent;

/** Incoming text is inert; never dereference URI extras or execute content. */
final class SharedText {
    private SharedText(){}
    static String from(Intent intent) {
        try{
            if(intent==null||!Intent.ACTION_SEND.equals(intent.getAction())||!"text/plain".equals(intent.getType()))return null;
            CharSequence shared=intent.getCharSequenceExtra(Intent.EXTRA_TEXT);
            if(shared==null||shared.length()==0||shared.length()>DraftContent.MAX_BYTES)return null;
            String text=shared.toString();
            DraftContent.encode(text);
            return text;
        }catch(RuntimeException malformed){return null;}
    }
}
