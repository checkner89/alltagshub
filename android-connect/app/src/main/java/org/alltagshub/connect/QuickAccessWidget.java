package org.alltagshub.connect;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;

/** Public launch choices only; never reads or displays household records or server addresses. */
public final class QuickAccessWidget extends AppWidgetProvider {
    static final String ACTION="org.alltagshub.connect.CHOOSE_MODULE";
    static final String EXTRA="module";
    static String selectedRoute(Intent intent) {
        if(intent==null||!ACTION.equals(intent.getAction()))return null;
        try{
            String route=intent.getStringExtra(EXTRA);
            return Endpoint.VIEWS.contains(route)?route:null;
        }catch(RuntimeException malformed){return null;}
    }
    private static PendingIntent launch(Context context,String route,int request) {
        Intent intent=new Intent(context,MainActivity.class).setAction(ACTION)
            .putExtra(EXTRA,route).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(context,request,intent,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
    }
    @Override public void onUpdate(Context context,AppWidgetManager manager,int[] ids) {
        for(int id:ids) {
            RemoteViews view=new RemoteViews(context.getPackageName(),R.layout.quick_access_widget);
            view.setOnClickPendingIntent(R.id.widget_tasks,launch(context,"my-tasks",2601));
            view.setOnClickPendingIntent(R.id.widget_shopping,launch(context,"shopping",2602));
            view.setOnClickPendingIntent(R.id.widget_recipes,launch(context,"recipes",2603));
            view.setOnClickPendingIntent(R.id.widget_calendar,launch(context,"week",2604));
            view.setOnClickPendingIntent(R.id.widget_meals,launch(context,"meals",2605));
            view.setOnClickPendingIntent(R.id.widget_family,launch(context,"family",2606));
            manager.updateAppWidget(id,view);
        }
    }
}
