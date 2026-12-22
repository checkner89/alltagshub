package org.alltagshub.connect;

import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Shopping changes on their way to Home Assistant. Same rules as shopping-outbox.js: every change has its own
 * request id, so sending it twice counts once, and a check-off names the row it was based on.
 */
final class Outbox {
    static final int LIMIT=100;
    static final class Row {
        final JSONObject payload;boolean rejected;boolean sending;
        Row(JSONObject payload,boolean rejected){this.payload=payload;this.rejected=rejected;}
        boolean is(String action){return action.equals(payload.optString("action"));}
    }
    private final List<Row> rows=new ArrayList<>();
    private static String field(String value,int max,boolean required){
        String s=value==null?"":value.trim();
        if(s.length()>max||required&&s.isEmpty())throw new IllegalArgumentException("Invalid field");
        return s;
    }
    static String pendingId(Row row){return "pending-"+row.payload.optString("request_id");}
    synchronized int waiting(){int n=0;for(Row row:rows)if(!row.rejected)n++;return n;}
    synchronized int rejected(){return rows.size()-waiting();}
    synchronized void dismissRejected(){rows.removeIf(row->row.rejected);}
    synchronized void clear(){rows.clear();}
    synchronized boolean add(String name,String quantity,String list){
        if(rows.size()>=LIMIT)return false;
        try{
            rows.add(new Row(new JSONObject().put("action","shopping_add").put("request_id",Household.requestId()).put("name",field(name,120,true))
                .put("quantity",field(quantity,60,false)).put("note","").put("category","other").put("custom_category","").put("list_id",field(list,100,false)),false));
            return true;
        }catch(JSONException e){throw new IllegalStateException(e);}
    }
    /** {@code shown} is the row as the person saw it, with everything that is still on its way applied. */
    synchronized boolean toggle(Snapshot.Item shown,boolean done,boolean withList){
        if(shown.done==done)return true;
        for(Row row:rows)if(!row.rejected&&row.is("shopping_add")&&pendingId(row).equals(shown.id)){
            // Ticking off something that never left the phone simply removes it.
            if(row.sending)return false;
            rows.remove(row);return true;
        }
        for(int i=rows.size()-1;i>=0;i--){
            Row row=rows.get(i);
            if(!row.rejected&&!row.sending&&row.is("shopping_toggle")&&shown.id.equals(row.payload.optString("id"))){rows.remove(i);return true;}
        }
        if(rows.size()>=LIMIT||shown.id.startsWith("pending-"))return false;
        try{
            JSONObject base=new JSONObject().put("done",shown.done).put("name",shown.name).put("quantity",shown.quantity);
            if(withList)base.put("list_id",shown.list);
            rows.add(new Row(new JSONObject().put("action","shopping_toggle").put("request_id",Household.requestId()).put("id",shown.id).put("done",done).put("offline_base",base),false));
            return true;
        }catch(JSONException e){throw new IllegalStateException(e);}
    }
    /** The next change to send, marked as under way. */
    synchronized Row next(){for(Row row:rows)if(!row.rejected){row.sending=true;return row;}return null;}
    synchronized void sent(Row row){rows.remove(row);}
    synchronized void refused(Row row){row.sending=false;row.rejected=true;}
    synchronized void later(Row row){row.sending=false;}

    /** The list as it will look once everything has arrived. */
    synchronized List<Snapshot.Item> project(List<Snapshot.Item> source){
        List<Snapshot.Item> out=new ArrayList<>(source);
        for(Row row:rows){
            if(row.rejected)continue;
            JSONObject p=row.payload;
            if(row.is("shopping_add"))out.add(new Snapshot.Item(pendingId(row),p.optString("name"),p.optString("quantity"),"","other","",p.optString("list_id"),false,true));
            else for(int i=0;i<out.size();i++){
                Snapshot.Item item=out.get(i);JSONObject base=p.optJSONObject("offline_base");
                if(item.id.equals(p.optString("id"))&&base!=null&&item.name.equals(base.optString("name")))out.set(i,item.done(p.optBoolean("done")));
            }
        }
        return out;
    }
    synchronized JSONArray store(){
        try{
            JSONArray out=new JSONArray();
            for(Row row:rows)out.put(new JSONObject().put("payload",row.payload).put("rejected",row.rejected));
            return out;
        }catch(JSONException e){throw new IllegalStateException(e);}
    }
    synchronized void restore(JSONArray source){
        rows.clear();
        for(int i=0;source!=null&&i<source.length()&&rows.size()<LIMIT;i++){
            JSONObject row=source.optJSONObject(i),payload=row==null?null:row.optJSONObject("payload");
            if(payload!=null&&payload.optString("request_id").matches("[a-f0-9]{32}")
                &&("shopping_add".equals(payload.optString("action"))||"shopping_toggle".equals(payload.optString("action"))))rows.add(new Row(payload,row.optBoolean("rejected")));
        }
    }
}
