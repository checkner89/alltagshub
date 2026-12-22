package org.alltagshub.connect;

import java.util.ArrayList;
import java.util.List;

/** What the daily overview says. Null when there is nothing worth a notification. */
final class Digest {
    interface Words {
        String title(int tasks);
        String nothingOpen();
        String meal(String title);
        String shopping(int items);
    }
    final String title,text;
    private Digest(String title,String text){this.title=title;this.text=text;}
    static Digest of(Snapshot now,String day,Words words){
        // Yesterday's plan must never look like today's.
        if(now==null||!now.today.equals(day))return null;
        List<Snapshot.Task> open=new ArrayList<>();
        for(Snapshot.Task task:now.mine())if(!task.done)open.add(task);
        List<String> lines=new ArrayList<>();
        StringBuilder names=new StringBuilder();
        for(int i=0;i<Math.min(4,open.size());i++)names.append(i==0?"":", ").append(open.get(i).name);
        if(open.size()>4)names.append(" …");
        if(names.length()>0)lines.add(names.toString());
        for(Snapshot.Meal meal:now.meals)if("dinner".equals(meal.slot)){lines.add(words.meal(meal.title));break;}
        if(open.isEmpty()&&lines.isEmpty())return null;
        int items=0;for(Snapshot.Item item:now.shopping)if(!item.done)items++;
        if(items>0)lines.add(words.shopping(items));
        return new Digest(open.isEmpty()?words.nothingOpen():words.title(open.size()),String.join("\n",lines));
    }
}
