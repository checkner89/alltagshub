package org.alltagshub.connect;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.view.View;
import android.widget.RemoteViews;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/** Shows today's open tasks and the shopping list. Ticking happens in the app. */
public final class DayWidget extends AppWidgetProvider {
    private static final int[] TASKS={R.id.day_task_1,R.id.day_task_2,R.id.day_task_3,R.id.day_task_4};
    private static final int[] ITEMS={R.id.day_item_1,R.id.day_item_2,R.id.day_item_3,R.id.day_item_4};
    static boolean placed(Context c){
        AppWidgetManager manager=AppWidgetManager.getInstance(c);
        return manager!=null&&manager.getAppWidgetIds(new ComponentName(c,DayWidget.class)).length>0;
    }
    static void update(Context c){
        if(!placed(c)||!HomeLink.get(c).ready())return;
        AppWidgetManager.getInstance(c).updateAppWidget(new ComponentName(c,DayWidget.class),view(c,HomeLink.get(c).home));
    }
    private static void rows(RemoteViews view,int[] ids,List<String> names){
        for(int i=0;i<ids.length;i++){
            boolean used=i<names.size();
            view.setViewVisibility(ids[i],used?View.VISIBLE:View.GONE);
            view.setTextViewText(ids[i],used?names.get(i):"");
        }
    }
    static RemoteViews view(Context c,Household home){
        RemoteViews view=new RemoteViews(c.getPackageName(),R.layout.day_widget);
        Snapshot now=home.snapshot();
        List<String> tasks=new ArrayList<>(),items=new ArrayList<>();
        String head,list="";
        if(!home.signedIn())head=c.getString(R.string.widget_signed_out);
        else if(now==null||!now.today.equals(LocalDate.now().toString()))head=c.getString(R.string.widget_waiting);
        else{
            // Same order as in the app: today first, then what was left over.
            for(boolean late:new boolean[]{false,true})for(Snapshot.Task task:now.mine())if(!task.done&&task.overdue==late)tasks.add(task.name);
            head=tasks.isEmpty()?c.getString(R.string.today_all_done):c.getResources().getQuantityString(R.plurals.tasks_open,tasks.size(),tasks.size());
        }
        if(home.signedIn()&&now!=null&&now.shoppingEnabled){
            for(Snapshot.Item item:home.shopping())if(!item.done)items.add(item.quantity.isEmpty()?item.name:item.name+" · "+item.quantity);
            list=items.isEmpty()?c.getString(R.string.shopping_empty):c.getResources().getQuantityString(R.plurals.shopping_open,items.size(),items.size());
        }
        view.setTextViewText(R.id.day_tasks_head,head);view.setTextViewText(R.id.day_items_head,list);
        view.setViewVisibility(R.id.day_items,list.isEmpty()?View.GONE:View.VISIBLE);
        rows(view,TASKS,tasks);rows(view,ITEMS,items);
        view.setOnClickPendingIntent(R.id.day_tasks,PendingIntent.getActivity(c,2711,MainActivity.open(c,AppPrefs.TODAY),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT));
        view.setOnClickPendingIntent(R.id.day_items,PendingIntent.getActivity(c,2712,MainActivity.open(c,AppPrefs.SHOPPING),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT));
        return view;
    }
    @Override public void onUpdate(Context c,AppWidgetManager manager,int[] ids){
        HomeLink link=HomeLink.get(c);
        if(link.ready()){update(c);SyncJob.plan(c);}
        else link.background(()->link.onMain(()->{update(c);SyncJob.plan(c);}));
    }
    @Override public void onDisabled(Context c){SyncJob.plan(c);}
}
