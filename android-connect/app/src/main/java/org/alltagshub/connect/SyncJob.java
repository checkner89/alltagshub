package org.alltagshub.connect;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/** Background work without any push service: sends waiting changes, keeps the widget fresh, shows the overview. */
public final class SyncJob extends JobService {
    static final String CHANNEL="day_overview";
    static final int NOTICE=2700;
    private static final int REFRESH=2701,SEND=2702,OVERVIEW=2703;
    private final Set<Integer> stopped=ConcurrentHashMap.newKeySet();

    private static JobInfo.Builder job(Context c,int id){
        return new JobInfo.Builder(id,new ComponentName(c,SyncJob.class)).setPersisted(true);
    }
    /** Brings the planned jobs in line with what is switched on. Safe to call at any time. */
    static void plan(Context c){
        JobScheduler jobs=c.getSystemService(JobScheduler.class);
        Household home=HomeLink.get(c).home;
        if(jobs==null||!HomeLink.get(c).ready())return;
        if(!home.signedIn()){jobs.cancel(REFRESH);jobs.cancel(SEND);jobs.cancel(OVERVIEW);return;}
        try{
            if(DayWidget.placed(c)){
                if(jobs.getPendingJob(REFRESH)==null)jobs.schedule(job(c,REFRESH).setPeriodic(3_600_000L).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).build());
            }else jobs.cancel(REFRESH);
            if(home.outbox.waiting()>0)jobs.schedule(job(c,SEND).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setBackoffCriteria(60_000L,JobInfo.BACKOFF_POLICY_EXPONENTIAL).build());
            overview(c,jobs,false);
        }catch(RuntimeException e){/* The system refused the job. The app refreshes when it is opened. */}
    }
    private static void overview(Context c,JobScheduler jobs,boolean tried){
        int hour=new AppPrefs(c).overview();
        if(hour<0){jobs.cancel(OVERVIEW);return;}
        String shown=new AppPrefs(c).overviewShown();LocalDateTime now=LocalDateTime.now();
        long wait=tried?SyncTimes.afterAttempt(now,hour,shown):SyncTimes.untilOverview(now,hour,shown);
        jobs.schedule(job(c,OVERVIEW).setMinimumLatency(wait).setOverrideDeadline(wait+SyncTimes.PAUSE).build());
    }
    @Override public boolean onStartJob(JobParameters params){
        HomeLink link=HomeLink.get(this);
        stopped.remove(params.getJobId());
        link.background(()->{
            Household.Outcome result=link.home.signedIn()?link.home.refresh():Household.Outcome.REFUSED;
            if(params.getJobId()==OVERVIEW)show(this,link.home.snapshot());
            if(!link.isVisible())link.home.disconnect();
            link.onMain(()->{
                if(stopped.remove(params.getJobId()))return;
                boolean again=params.getJobId()==SEND&&result==Household.Outcome.OFFLINE&&link.home.outbox.waiting()>0;
                jobFinished(params,again);
                if(params.getJobId()==OVERVIEW&&link.home.signedIn())overview(this,getSystemService(JobScheduler.class),true);
            });
        });
        return true;
    }
    @Override public boolean onStopJob(JobParameters params){stopped.add(params.getJobId());return params.getJobId()!=REFRESH;}

    static boolean canNotify(Context c){
        NotificationManager manager=c.getSystemService(NotificationManager.class);
        if(manager==null)return false;
        manager.createNotificationChannel(new NotificationChannel(CHANNEL,c.getString(R.string.overview_channel),NotificationManager.IMPORTANCE_DEFAULT));
        NotificationChannel channel=manager.getNotificationChannel(CHANNEL);
        return manager.areNotificationsEnabled()&&channel!=null&&channel.getImportance()!=NotificationManager.IMPORTANCE_NONE;
    }
    static void clear(Context c){NotificationManager manager=c.getSystemService(NotificationManager.class);if(manager!=null)manager.cancel(NOTICE);}
    static void show(Context c,Snapshot now){
        String day=LocalDate.now().toString();
        AppPrefs prefs=new AppPrefs(c);
        if(prefs.overview()<0||day.equals(prefs.overviewShown())||!canNotify(c))return;
        Digest digest=Digest.of(now,day,new Digest.Words(){
            @Override public String title(int tasks){return c.getResources().getQuantityString(R.plurals.overview_tasks,tasks,tasks);}
            @Override public String nothingOpen(){return c.getString(R.string.overview_nothing_open);}
            @Override public String meal(String title){return c.getString(R.string.overview_meal,title);}
            @Override public String shopping(int items){return c.getResources().getQuantityString(R.plurals.shopping_open,items,items);}
        });
        if(digest==null)return;
        prefs.overviewShown(day);
        PendingIntent open=PendingIntent.getActivity(c,NOTICE,MainActivity.open(c,AppPrefs.TODAY),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
        // On a locked screen only the fact that there is an overview is visible.
        Notification hidden=new Notification.Builder(c,CHANNEL).setSmallIcon(R.drawable.ic_reminder).setContentTitle(c.getString(R.string.overview_hidden)).build();
        Notification notice=new Notification.Builder(c,CHANNEL).setSmallIcon(R.drawable.ic_reminder).setContentTitle(digest.title)
            .setContentText(digest.text.replace('\n',' ')).setStyle(new Notification.BigTextStyle().bigText(digest.text))
            .setVisibility(Notification.VISIBILITY_PRIVATE).setPublicVersion(hidden).setContentIntent(open).setAutoCancel(true).build();
        try{c.getSystemService(NotificationManager.class).notify(NOTICE,notice);}catch(SecurityException e){/* Permission was withdrawn meanwhile. */}
    }
}
