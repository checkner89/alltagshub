package org.alltagshub.connect;

import android.view.View;
import com.google.android.material.snackbar.Snackbar;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.FormatStyle;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/** What is on today: tasks to tick off and what there is to eat. */
final class TodayScreen {
    private final MainActivity host;
    private final Ui ui;
    private final RowList list;
    private final Set<String> sending=new HashSet<>();
    TodayScreen(MainActivity host){this.host=host;ui=new Ui(host);list=new RowList(ui);}
    View view(){return list.view;}
    List<RowList.Row> rows(){return list.rows();}

    /** A line about the state of the connection, or nothing when all is well. */
    static void status(MainActivity host,Ui ui,List<RowList.Row> rows){
        Household home=host.link.home;Snapshot now=home.snapshot();
        Runnable again=host::again,panel=()->host.openPanel("dashboard");
        switch(home.problem()){
            case LOCKED: rows.add(RowList.note("state",ui.string(R.string.state_locked),ui.string(R.string.state_locked_text),ui.string(R.string.open_panel),panel));break;
            case MISSING: rows.add(RowList.note("state",ui.string(R.string.state_missing),ui.string(R.string.state_missing_text),ui.string(R.string.try_again),again));break;
            case STARTING: rows.add(RowList.note("state",ui.string(R.string.state_starting),ui.string(R.string.state_starting_text),ui.string(R.string.try_again),again));break;
            case BLOCKED: rows.add(RowList.note("state",ui.string(R.string.state_blocked),ui.string(R.string.state_blocked_text),ui.string(R.string.open_panel),panel));break;
            case OFFLINE: rows.add(RowList.note("state",ui.string(R.string.state_offline),
                now==null?ui.string(R.string.state_offline_empty):ui.string(R.string.state_offline_text,when(home.loadedAt())),ui.string(R.string.try_again),again));break;
            case FAILED: rows.add(RowList.note("state",ui.string(R.string.state_failed),ui.string(R.string.state_failed_text),ui.string(R.string.try_again),again));break;
            default: panel(host,ui,rows,again);
        }
    }
    /** The household answers, but its interface does not. */
    private static void panel(MainActivity host,Ui ui,List<RowList.Row> rows,Runnable again){
        PanelScreen.Fault fault=host.panel.fault();String button=ui.string(R.string.try_again);
        if(fault==null)rows.add(RowList.note("state",ui.string(R.string.panel_loading),"","",null));
        else switch(fault){
            case OUTDATED: rows.add(RowList.note("state",ui.string(R.string.state_outdated),ui.string(R.string.state_outdated_text),button,again));break;
            case CERTIFICATE: rows.add(RowList.note("state",ui.string(R.string.state_failed),ui.string(R.string.sign_in_certificate),button,again));break;
            case WEB_VIEW: rows.add(RowList.note("state",ui.string(R.string.state_web_view),ui.string(R.string.state_web_view_text),button,again));break;
            case STOPPED: rows.add(RowList.note("state",ui.string(R.string.state_failed),ui.string(R.string.panel_stopped),button,again));break;
            default: rows.add(RowList.note("state",ui.string(R.string.state_failed),ui.string(R.string.panel_unreachable),button,again));
        }
    }
    static String when(long time){
        return java.text.DateFormat.getDateTimeInstance(java.text.DateFormat.SHORT,java.text.DateFormat.SHORT).format(new java.util.Date(time));
    }
    void render(){
        Snapshot now=host.link.home.snapshot();
        List<RowList.Row> rows=new ArrayList<>();
        status(host,ui,rows);
        if(now!=null)fill(now,rows);
        list.show(rows);
    }
    private void fill(Snapshot now,List<RowList.Row> rows){
        AppPrefs prefs=new AppPrefs(host);
        boolean others=now.mine().size()<now.tasks.size(),all=others&&prefs.everyone();
        List<Snapshot.Task> shown=all?now.tasks:now.mine(),late=new ArrayList<>(),due=new ArrayList<>(),done=new ArrayList<>();
        for(Snapshot.Task task:shown)(task.done?done:task.overdue?late:due).add(task);
        int open=late.size()+due.size();
        rows.add(RowList.head("tasks",shown.isEmpty()?ui.string(R.string.today_none):open==0?ui.string(R.string.today_all_done):host.getResources().getQuantityString(R.plurals.tasks_open,open,open),
            others?ui.string(all?R.string.today_show_mine:R.string.today_show_all):"",()->{prefs.everyone(!all);render();}));
        for(Snapshot.Task task:due)rows.add(row(now,task,all));
        if(!late.isEmpty()){
            rows.add(RowList.head("late",ui.string(R.string.today_late),"",null));
            for(Snapshot.Task task:late)rows.add(row(now,task,all));
        }
        if(!done.isEmpty()){
            rows.add(RowList.head("done",ui.string(R.string.done_section,done.size()),"",null));
            for(Snapshot.Task task:done)rows.add(row(now,task,all));
        }
        if(now.mealsEnabled&&!now.restricted){
            rows.add(RowList.head("meals",ui.string(R.string.today_meals),"",null));
            if(now.meals.isEmpty())rows.add(RowList.item("nomeal",ui.string(R.string.today_no_meals),ui.string(R.string.today_plan_meals),()->host.openPanel("meals")));
            for(int i=0;i<now.meals.size();i++)rows.add(RowList.item("meal"+i,now.meals.get(i).title,slot(now.meals.get(i).slot),()->host.openPanel("meals")));
        }
    }
    private String slot(String slot){
        switch(slot){
            case "breakfast": return ui.string(R.string.slot_breakfast);
            case "lunch": return ui.string(R.string.slot_lunch);
            case "dinner": return ui.string(R.string.slot_dinner);
            case "snack": return ui.string(R.string.slot_snack);
            default: return "";
        }
    }
    private RowList.Row row(Snapshot now,Snapshot.Task task,boolean all){
        List<String> about=new ArrayList<>();
        if(task.overdue)about.add(LocalDate.parse(task.date).format(DateTimeFormatter.ofLocalizedDate(FormatStyle.MEDIUM).withLocale(Locale.getDefault())));
        if(all)about.add(task.personName.isEmpty()?ui.string(R.string.task_anyone):task.personName);
        if(!task.room.isEmpty())about.add(task.room);
        if(task.minutes>0)about.add(ui.string(R.string.minutes_short,task.minutes));
        if(task.review)about.add(ui.string(R.string.task_review));
        else if(task.blocked&&!task.done)about.add(ui.string(R.string.task_blocked));
        else if(task.photo&&!task.done)about.add(ui.string(R.string.task_photo));
        boolean busy=sending.contains(task.id),can=now.can("toggle")&&!task.blocked&&!task.review&&!busy;
        return RowList.check(task.id,task.name,String.join(" · ",about),busy!=task.done,can||task.photo&&!task.done,()->{
            if(task.photo&&!task.done)host.openPanel("my-tasks");else toggle(task,!task.done,true);
        });
    }
    private void toggle(Snapshot.Task task,boolean done,boolean undo){
        if(!sending.add(task.id))return;
        render();
        host.link.toggleTask(task.id,done,result->{
            sending.remove(task.id);render();
            if(host.isDestroyed())return;
            int message=result==Household.Outcome.OFFLINE?R.string.task_offline:result==Household.Outcome.DONE?0:R.string.task_refused;
            if(message!=0)host.say(ui.string(message),0,null);
            else if(done&&undo)host.say(ui.string(R.string.task_done,task.name),R.string.undo,()->toggle(task,false,false));
        });
    }
}
