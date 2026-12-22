package org.alltagshub.connect;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * What the native screens show of today. The server already filtered it for this account.
 * {@link #store} writes only these fields, so the offline copy never holds the whole household.
 */
final class Snapshot {
    static final class Task {
        final String id,name,person,personName,room,date;final int minutes;
        final boolean done,review,photo,blocked,overdue;
        Task(JSONObject row,String today,boolean proof){
            id=row.optString("id");name=text(row,"name");person=text(row,"person");personName=text(row,"person_name");room=text(row,"room_name");
            date=row.optString("date",today);minutes=row.optInt("minutes");done=row.optBoolean("done");
            review=row.optBoolean("review_pending");photo=proof||row.optBoolean("photo_proof");
            JSONArray blockers=row.optJSONArray("dependency_blockers");
            blocked=blockers!=null&&blockers.length()>0;overdue=!done&&date.compareTo(today)<0;
        }
    }
    static final class Meal {
        final String title,slot;
        Meal(JSONObject row){title=text(row,"title");slot=text(row,"slot");}
    }
    static final class Item {
        final String id,name,quantity,note,category,store,list;final boolean done,pending;
        Item(JSONObject row){this(row.optString("id"),text(row,"name"),text(row,"quantity"),text(row,"note"),row.optString("category","other"),text(row,"supermarket"),text(row,"list_id"),row.optBoolean("done"),false);}
        Item(String id,String name,String quantity,String note,String category,String store,String list,boolean done,boolean pending){
            this.id=id;this.name=name;this.quantity=quantity;this.note=note;this.category=category;this.store=store;this.list=list;this.done=done;this.pending=pending;
        }
        Item done(boolean value){return new Item(id,name,quantity,note,category,store,list,value,true);}
    }
    static final class ListName {
        final String id,name;
        ListName(String id,String name){this.id=id;this.name=name;}
    }
    final String today,role,person,guestList;
    final int revision;
    final boolean restricted,shoppingEnabled,mealsEnabled;
    final Set<String> actions;
    final List<Task> tasks;
    final List<Meal> meals;
    final List<Item> shopping;
    final List<ListName> lists;

    private static String text(JSONObject row,String key){return row.isNull(key)?"":row.optString(key,"");}
    private interface Reader<T>{T read(JSONObject row);}
    private static <T> List<T> rows(JSONArray source,Reader<T> reader){
        List<T> out=new ArrayList<>();
        if(source!=null)for(int i=0;i<source.length();i++){JSONObject row=source.optJSONObject(i);if(row!=null)out.add(reader.read(row));}
        return out;
    }
    Snapshot(JSONObject data){
        JSONObject access=data.optJSONObject("access"),prefs=data.optJSONObject("preferences");
        today=data.optString("today");
        if(access==null||!today.matches("\\d{4}-\\d{2}-\\d{2}"))throw new IllegalArgumentException("Unexpected household data");
        revision=data.optInt("revision");role=access.optString("role");restricted=access.optBoolean("restricted");
        person=text(access,"person_id");guestList=text(access,"guest_list_id");
        Set<String> allowed=new HashSet<>();JSONArray names=access.optJSONArray("actions");
        if(names!=null)for(int i=0;i<names.length();i++)allowed.add(names.optString(i));
        actions=Collections.unmodifiableSet(allowed);
        shoppingEnabled=prefs==null||prefs.optBoolean("shopping_enabled",true);mealsEnabled=prefs==null||prefs.optBoolean("meals_enabled",true);
        List<Task> due=new ArrayList<>();Set<String> seen=new HashSet<>();
        Set<String> proof=new HashSet<>();JSONArray catalog=restricted?null:data.optJSONArray("tasks");
        if(catalog!=null)for(int i=0;i<catalog.length();i++){JSONObject row=catalog.optJSONObject(i);if(row!=null&&row.optBoolean("photo_proof"))proof.add(row.optString("id"));}
        // A restricted account receives its rows of today as "tasks"; for everyone else that is the catalog.
        for(String key:restricted?new String[]{"tasks"}:new String[]{"overdue","rows"}){
            JSONArray rows=data.optJSONArray(key);
            if(rows!=null)for(int i=0;i<rows.length();i++){
                JSONObject row=rows.optJSONObject(i);
                if(row==null||row.optBoolean("skipped"))continue;
                Task task=new Task(row,today,proof.contains(row.optString("task")));
                if((task.date.equals(today)||task.overdue)&&!task.id.isEmpty()&&seen.add(task.id))due.add(task);
            }
        }
        tasks=Collections.unmodifiableList(due);
        JSONObject menu=data.optJSONObject("today_meals");
        meals=Collections.unmodifiableList(rows(menu==null?null:menu.optJSONArray("items"),Meal::new));
        shopping=Collections.unmodifiableList(rows(shoppingEnabled?data.optJSONArray("shopping"):null,Item::new));
        lists=Collections.unmodifiableList(rows(data.optJSONArray("shopping_lists"),row->new ListName(row.optString("id"),text(row,"name"))));
    }
    boolean can(String action){return actions.contains(action);}
    List<Task> mine(){
        List<Task> out=new ArrayList<>();
        for(Task task:tasks)if(restricted||task.person.equals(person)||task.person.isEmpty())out.add(task);
        return out;
    }
    static int open(List<Task> tasks){int n=0;for(Task task:tasks)if(!task.done)n++;return n;}
    JSONObject store(){
        try{
            JSONArray allowed=new JSONArray(),rows=new JSONArray(),menu=new JSONArray(),items=new JSONArray(),names=new JSONArray();
            for(String action:new String[]{"toggle","shopping_add","shopping_toggle"})if(can(action))allowed.put(action);
            for(Task t:tasks)rows.put(new JSONObject().put("id",t.id).put("name",t.name).put("person",t.person).put("person_name",t.personName).put("room_name",t.room)
                .put("date",t.date).put("minutes",t.minutes).put("done",t.done).put("review_pending",t.review).put("photo_proof",t.photo)
                .put("dependency_blockers",t.blocked?new JSONArray().put(""):new JSONArray()));
            for(Meal m:meals)menu.put(new JSONObject().put("title",m.title).put("slot",m.slot));
            for(Item x:shopping)items.put(new JSONObject().put("id",x.id).put("name",x.name).put("quantity",x.quantity).put("note",x.note).put("category",x.category)
                .put("supermarket",x.store).put("list_id",x.list).put("done",x.done));
            for(ListName l:lists)names.put(new JSONObject().put("id",l.id).put("name",l.name));
            return new JSONObject().put("today",today).put("revision",revision)
                .put("access",new JSONObject().put("role",role).put("restricted",restricted).put("person_id",person).put("guest_list_id",guestList).put("actions",allowed))
                .put("preferences",new JSONObject().put("shopping_enabled",shoppingEnabled).put("meals_enabled",mealsEnabled))
                .put(restricted?"tasks":"rows",rows).put("today_meals",new JSONObject().put("items",menu)).put("shopping",items).put("shopping_lists",names);
        }catch(JSONException e){throw new IllegalStateException(e);}
    }
}
