package org.alltagshub.connect;

import java.util.ArrayList;
import java.util.List;

/** Turns a shared note into single shopping items. Links are left out and never opened. */
final class SharedLines {
    static final int MAX=50;
    private SharedLines(){}
    static List<String> parse(String text){
        List<String> out=new ArrayList<>();
        if(text==null)return out;
        for(String line:text.split("\\R")){
            String item=line.replaceFirst("^\\s*(?:[-*•‣◦–]\\s+|\\[[ xX]?\\]\\s*|\\d{1,2}[.)]\\s+)*","").trim();
            if(item.isEmpty()||item.matches("(?i)^(?:https?://|www\\.)\\S+$"))continue;
            if(item.length()>120)item=item.substring(0,Character.isHighSurrogate(item.charAt(119))?119:120).trim();
            if(!out.contains(item))out.add(item);
            if(out.size()==MAX)break;
        }
        return out;
    }
}
