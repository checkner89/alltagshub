package org.alltagshub.connect;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/** Device-local shopping drafts. Not linked to HA or a household account. */
final class ShoppingDrafts {
    static final int LIMIT=100;
    static final class Item {
        final String name,quantity;final boolean done;
        Item(String name,String quantity,boolean done){this.name=field(name,120,true);this.quantity=field(quantity,60,false);this.done=done;}
    }
    private final ArrayList<Item> items=new ArrayList<>();
    private static String field(String s,int limit,boolean required){
        if(s==null||s.codePoints().anyMatch(Character::isISOControl))throw new IllegalArgumentException("Invalid field");
        s=s.trim();if((required&&s.isEmpty())||s.codePointCount(0,s.length())>limit)throw new IllegalArgumentException("Invalid field");return s;
    }
    List<Item> items(){return Collections.unmodifiableList(new ArrayList<>(items));}
    void add(String name,String quantity){if(items.size()>=LIMIT)throw new IllegalStateException("List full");items.add(new Item(name,quantity,false));}
    void remove(int i){items.remove(i);}
    void toggle(int i){Item x=items.get(i);items.set(i,new Item(x.name,x.quantity,!x.done));}
    String encode(){StringBuilder b=new StringBuilder("alltagshub-shopping-v1\n");for(Item x:items)b.append(x.done?"1":"0").append('\t').append(x.name).append('\t').append(x.quantity).append('\n');return b.toString();}
    static ShoppingDrafts decode(String value){
        ShoppingDrafts d=new ShoppingDrafts();
        if(value==null)return d;
        String[] lines=value.split("\n",-1);
        if(lines.length<2||!lines[0].equals("alltagshub-shopping-v1")||!lines[lines.length-1].isEmpty()||lines.length>LIMIT+2)throw new IllegalArgumentException("Invalid draft");
        for(int i=1;i<lines.length-1;i++){String[] p=lines[i].split("\t",-1);if(p.length!=3||(!p[0].equals("0")&&!p[0].equals("1")))throw new IllegalArgumentException("Invalid item");d.items.add(new Item(p[1],p[2],p[0].equals("1")));}
        return d;
    }
    String shareText(){StringBuilder b=new StringBuilder();for(Item x:items)if(!x.done)b.append(x.name).append(x.quantity.isEmpty()?"":" · "+x.quantity).append('\n');return b.toString();}
}
