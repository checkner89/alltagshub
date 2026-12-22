package org.alltagshub.connect;

import android.graphics.Paint;
import android.view.View;
import android.view.ViewGroup;
import android.view.accessibility.AccessibilityNodeInfo;
import android.widget.CheckBox;
import android.widget.LinearLayout;
import android.widget.TextView;
import androidx.annotation.NonNull;
import androidx.recyclerview.widget.DiffUtil;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;
import com.google.android.material.button.MaterialButton;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/** A list that only redraws what changed, so scroll position and screen reader focus survive every update. */
final class RowList extends RecyclerView.Adapter<RowList.Holder> {
    private static final int HEAD=0,CHECK=1,ITEM=2,NOTE=3;
    static final class Holder extends RecyclerView.ViewHolder {Holder(View view){super(view);}}
    /** One line. Everything visible is part of {@code state}, which decides whether it is drawn again. */
    static final class Row {
        private final int type;private final String key,title,text;private final boolean checked,enabled;private final String action;
        private final Runnable click;private boolean first,last;
        private Row(int type,String key,String title,String text,boolean checked,boolean enabled,String action,Runnable click){
            this.type=type;this.key=key;this.title=title;this.text=text;this.checked=checked;this.enabled=enabled;this.action=action;this.click=click;
        }
        private List<Object> state(){return Arrays.asList(title,text,checked,enabled,action,first,last,click!=null);}
        /** Tests read the list through this. */
        @Override public String toString(){return key+"|"+title+"|"+text+"|"+checked;}
    }
    static Row head(String key,String title,String action,Runnable click){return new Row(HEAD,key,title,"",false,true,action,click);}
    static Row check(String key,String title,String text,boolean checked,boolean enabled,Runnable click){return new Row(CHECK,key,title,text,checked,enabled,"",click);}
    static Row item(String key,String title,String text,Runnable click){return new Row(ITEM,key,title,text,false,true,"",click);}
    /** A message with at most one action. */
    static Row note(String key,String title,String text,String action,Runnable click){return new Row(NOTE,key,title,text,false,true,action,click);}

    private final Ui ui;
    private List<Row> rows=new ArrayList<>();
    final RecyclerView view;
    RowList(Ui ui){
        this.ui=ui;view=new RecyclerView(ui.context);view.setLayoutManager(new LinearLayoutManager(ui.context));view.setAdapter(this);
        view.setItemAnimator(null);view.setClipToPadding(false);view.setPadding(ui.dp(16),0,ui.dp(16),ui.dp(24));
    }
    List<Row> rows(){return rows;}
    void show(List<Row> next){
        for(int i=0;i<next.size();i++){
            Row row=next.get(i);boolean grouped=row.type==CHECK||row.type==ITEM;
            row.first=!grouped||i==0||next.get(i-1).type!=row.type;row.last=!grouped||i==next.size()-1||next.get(i+1).type!=row.type;
        }
        // Whoever is at the top wants to see a new notice above, not half of it.
        boolean top=!view.canScrollVertically(-1);
        List<Row> old=rows;rows=next;
        DiffUtil.calculateDiff(new DiffUtil.Callback(){
            @Override public int getOldListSize(){return old.size();}
            @Override public int getNewListSize(){return next.size();}
            @Override public boolean areItemsTheSame(int a,int b){return old.get(a).type==next.get(b).type&&old.get(a).key.equals(next.get(b).key);}
            @Override public boolean areContentsTheSame(int a,int b){return old.get(a).state().equals(next.get(b).state());}
            @Override public Object getChangePayload(int a,int b){return Boolean.TRUE;}
        }).dispatchUpdatesTo(this);
        if(top)view.scrollToPosition(0);
    }
    @Override public int getItemCount(){return rows.size();}
    @Override public int getItemViewType(int position){return rows.get(position).type;}

    @NonNull @Override public Holder onCreateViewHolder(@NonNull ViewGroup parent,int type){
        LinearLayout box=type==NOTE?ui.column():ui.line();
        box.setLayoutParams(new RecyclerView.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT));
        TextView title=type==HEAD||type==NOTE?ui.heading("",type==HEAD?Ui.SECTION:Ui.BODY):ui.text("",Ui.BODY,R.color.ink),text=ui.text("",Ui.SECOND,R.color.muted);
        title.setId(android.R.id.title);text.setId(android.R.id.summary);
        if(type==HEAD){
            box.setMinimumHeight(ui.dp(48));box.setPadding(ui.dp(4),ui.dp(16),0,ui.dp(4));box.addView(title,Ui.grow());
            MaterialButton action=new MaterialButton(ui.context,null,androidx.appcompat.R.attr.borderlessButtonStyle);
            action.setId(android.R.id.button1);action.setAllCaps(false);action.setTextColor(ui.color(R.color.accent));action.setMinHeight(ui.dp(48));box.addView(action);
        }else if(type==NOTE){
            box.setPadding(ui.dp(16),ui.dp(14),ui.dp(16),ui.dp(10));box.addView(title,Ui.wide());box.addView(text,ui.wide(4));
            MaterialButton action=ui.button(android.R.string.ok,false,()->{});action.setId(android.R.id.button1);
            LinearLayout.LayoutParams place=new LinearLayout.LayoutParams(-2,-2);place.topMargin=ui.dp(8);box.addView(action,place);
            ((RecyclerView.LayoutParams)box.getLayoutParams()).topMargin=ui.dp(12);
        }else{
            box.setMinimumHeight(ui.dp(56));box.setPadding(ui.dp(type==CHECK?6:16),ui.dp(8),ui.dp(16),ui.dp(8));
            if(type==CHECK){
                CheckBox tick=new com.google.android.material.checkbox.MaterialCheckBox(ui.context);tick.setId(android.R.id.checkbox);
                tick.setClickable(false);tick.setFocusable(false);tick.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
                tick.setMinimumWidth(ui.dp(44));tick.setMinimumHeight(ui.dp(40));box.addView(tick);
            }
            LinearLayout words=ui.column();words.addView(title,Ui.wide());words.addView(text,Ui.wide());box.addView(words,Ui.grow());
        }
        return new Holder(box);
    }
    /** Looked up at the moment of the tap: a row that was not redrawn still gets its current action. */
    private void run(Holder holder){
        int position=holder.getBindingAdapterPosition();
        if(position!=RecyclerView.NO_POSITION&&rows.get(position).click!=null)rows.get(position).click.run();
    }
    @Override public void onBindViewHolder(@NonNull Holder holder,int position){
        Row row=rows.get(position);View box=holder.itemView;
        TextView title=box.findViewById(android.R.id.title),text=box.findViewById(android.R.id.summary);
        title.setText(row.title);
        if(text!=null){text.setText(row.text);text.setVisibility(row.text.isEmpty()?View.GONE:View.VISIBLE);}
        MaterialButton action=box.findViewById(android.R.id.button1);
        if(action!=null){action.setText(row.action);action.setVisibility(row.action.isEmpty()?View.GONE:View.VISIBLE);action.setOnClickListener(v->run(holder));}
        if(row.type==NOTE){box.setBackground(ui.surface(R.color.accent_soft,true,true,false));return;}
        if(row.type==HEAD)return;
        boolean active=row.enabled&&row.click!=null;
        box.setBackground(ui.surface(R.color.surface,row.first,row.last,active));
        RecyclerView.LayoutParams place=(RecyclerView.LayoutParams)box.getLayoutParams();place.topMargin=row.first?0:Math.max(1,ui.dp(1));box.setLayoutParams(place);
        box.setOnClickListener(active?v->run(holder):null);box.setClickable(active);box.setFocusable(true);box.setEnabled(row.enabled);
        if(row.type!=CHECK)return;
        CheckBox tick=box.findViewById(android.R.id.checkbox);tick.setChecked(row.checked);tick.setEnabled(row.enabled);tick.jumpDrawablesToCurrentState();
        title.setTextColor(ui.color(row.checked?R.color.muted:R.color.ink));
        title.setPaintFlags(row.checked?title.getPaintFlags()|Paint.STRIKE_THRU_TEXT_FLAG:title.getPaintFlags()&~Paint.STRIKE_THRU_TEXT_FLAG);
        box.setContentDescription(row.text.isEmpty()?row.title:row.title+", "+row.text);
        box.setAccessibilityDelegate(new View.AccessibilityDelegate(){
            @Override public void onInitializeAccessibilityNodeInfo(View host,AccessibilityNodeInfo info){
                super.onInitializeAccessibilityNodeInfo(host,info);
                info.setClassName(CheckBox.class.getName());info.setCheckable(true);info.setChecked(row.checked);
            }
        });
    }
}
