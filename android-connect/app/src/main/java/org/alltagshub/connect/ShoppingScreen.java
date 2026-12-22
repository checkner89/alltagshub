package org.alltagshub.connect;

import android.text.InputType;
import android.view.View;
import android.view.inputmethod.EditorInfo;
import android.widget.EditText;
import android.widget.LinearLayout;
import com.google.android.material.button.MaterialButton;
import com.google.android.material.dialog.MaterialAlertDialogBuilder;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/** The household's shopping list. Works without a connection: changes wait and are sent once. */
final class ShoppingScreen {
    private static final String[] CATEGORIES={"produce","bakery","dairy","meat","pantry","frozen","drinks","household","pets","other"};
    private final MainActivity host;
    private final Ui ui;
    private final RowList list;
    private final LinearLayout box,form;
    private final EditText name,quantity;
    private final MaterialButton chooser;
    private String selected="";
    ShoppingScreen(MainActivity host){
        this.host=host;ui=new Ui(host);list=new RowList(ui);
        box=ui.column();form=ui.column();form.setPadding(ui.dp(16),ui.dp(4),ui.dp(16),ui.dp(4));
        chooser=ui.button(R.string.shopping_list_default,false,this::choose);form.addView(chooser,Ui.wide());
        LinearLayout line=ui.line();
        name=field(R.string.shopping_add_hint,120);name.setId(R.id.shopping_name);name.setImeOptions(EditorInfo.IME_ACTION_DONE);
        quantity=field(R.string.shopping_quantity_hint,60);quantity.setId(R.id.shopping_quantity);quantity.setImeOptions(EditorInfo.IME_ACTION_DONE);
        for(EditText field:new EditText[]{name,quantity})field.setOnEditorActionListener((v,action,event)->{if(action==EditorInfo.IME_ACTION_DONE){add();return true;}return false;});
        MaterialButton add=ui.icon(R.drawable.ic_add,R.string.shopping_add,this::add),scan=ui.icon(R.drawable.ic_scan,R.string.live_scan_open,host::scan);add.setId(R.id.shopping_add);
        android.content.res.Configuration screen=host.getResources().getConfiguration();
        // With large text or on a small phone both fields get their own line, so nothing is cut off.
        if(screen.smallestScreenWidthDp/screen.fontScale<340){
            LinearLayout second=ui.line();line.addView(name,Ui.grow());line.addView(scan);second.addView(quantity,Ui.grow());second.addView(add);
            form.addView(line,Ui.wide());form.addView(second,Ui.wide());
        }else{
            line.addView(name,new LinearLayout.LayoutParams(0,-2,2));
            LinearLayout.LayoutParams narrow=new LinearLayout.LayoutParams(0,-2,1);narrow.setMarginStart(ui.dp(8));line.addView(quantity,narrow);
            line.addView(add);line.addView(scan);form.addView(line,Ui.wide());
        }
        box.addView(form,Ui.wide());box.addView(list.view,new LinearLayout.LayoutParams(-1,0,1));
    }
    private EditText field(int hint,int max){
        EditText field=new EditText(host);field.setHint(hint);field.setTextSize(Ui.BODY);field.setSingleLine(true);field.setMinHeight(ui.dp(48));
        field.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_FLAG_CAP_SENTENCES);
        field.setFilters(new android.text.InputFilter[]{new android.text.InputFilter.LengthFilter(max)});return field;
    }
    /** Something is typed that must not disappear. */
    boolean typing(){return name.length()>0||quantity.length()>0;}
    View view(){return box;}
    View list(){return list.view;}
    List<RowList.Row> rows(){return list.rows();}
    private void add(){
        String text=name.getText().toString().trim();if(text.isEmpty()){name.requestFocus();return;}
        add(text,quantity.getText().toString(),()->{name.setText("");quantity.setText("");name.requestFocus();});
    }
    void add(String text,String amount,Runnable done){
        host.link.addShopping(text,amount,selected,kept->{
            if(host.isDestroyed())return;
            if(kept)done.run();else host.say(ui.string(R.string.shopping_not_added),0,null);
        });
    }
    private List<Snapshot.ListName> lists(Snapshot now){
        List<Snapshot.ListName> out=new ArrayList<>();out.add(new Snapshot.ListName("",ui.string(R.string.shopping_list_default)));out.addAll(now.lists);return out;
    }
    private void choose(){
        Snapshot now=host.link.home.snapshot();if(now==null)return;
        List<Snapshot.ListName> all=lists(now);String[] names=new String[all.size()];int current=0;
        for(int i=0;i<names.length;i++){names[i]=all.get(i).name;if(all.get(i).id.equals(selected))current=i;}
        new MaterialAlertDialogBuilder(host).setTitle(R.string.shopping_choose_list).setSingleChoiceItems(names,current,(dialog,which)->{selected=all.get(which).id;dialog.dismiss();render();}).show();
    }
    void render(){
        Household home=host.link.home;Snapshot now=home.snapshot();
        List<RowList.Row> rows=new ArrayList<>();
        TodayScreen.status(host,ui,rows);
        form.setVisibility(now!=null&&now.shoppingEnabled&&now.can("shopping_add")?View.VISIBLE:View.GONE);
        if(now!=null)fill(home,now,rows);
        list.show(rows);
    }
    private void fill(Household home,Snapshot now,List<RowList.Row> rows){
        if(!now.shoppingEnabled){rows.add(RowList.note("off",ui.string(R.string.shopping_off),ui.string(R.string.shopping_off_text),"",null));return;}
        String label=null;for(Snapshot.ListName entry:lists(now))if(entry.id.equals(selected))label=entry.name;
        // A list deleted elsewhere must not swallow new items.
        if(label==null){selected="";label=ui.string(R.string.shopping_list_default);}
        chooser.setVisibility(now.lists.isEmpty()||now.restricted?View.GONE:View.VISIBLE);chooser.setText(label);
        int waiting=home.outbox.waiting(),rejected=home.outbox.rejected();
        if(rejected>0)rows.add(RowList.note("rejected",host.getResources().getQuantityString(R.plurals.shopping_rejected,rejected,rejected),ui.string(R.string.shopping_rejected_text),ui.string(R.string.understood),()->host.link.now(home::dismissRejected)));
        else if(waiting>0&&home.problem()==Household.Problem.OFFLINE)rows.add(RowList.note("waiting",host.getResources().getQuantityString(R.plurals.shopping_waiting,waiting,waiting),ui.string(R.string.shopping_waiting_text),"",null));
        List<Snapshot.Item> open=new ArrayList<>(),done=new ArrayList<>();
        for(Snapshot.Item item:home.shopping())if(now.restricted||item.list.equals(selected))(item.done?done:open).add(item);
        if(open.isEmpty())rows.add(RowList.head("empty",ui.string(R.string.shopping_empty),"",null));
        String[] names=host.getResources().getStringArray(R.array.shopping_categories);
        for(int i=0;i<CATEGORIES.length;i++){
            boolean first=true;
            for(Snapshot.Item item:open){
                boolean known=java.util.Arrays.asList(CATEGORIES).contains(item.category);
                if(!CATEGORIES[i].equals(known?item.category:"other"))continue;
                if(first){rows.add(RowList.head("category"+i,names[i],"",null));first=false;}
                rows.add(row(now,item));
            }
        }
        if(!done.isEmpty()){
            rows.add(RowList.head("done",ui.string(R.string.done_section,done.size()),"",null));
            for(Snapshot.Item item:done)rows.add(row(now,item));
        }
    }
    private RowList.Row row(Snapshot now,Snapshot.Item item){
        List<String> about=new ArrayList<>();
        if(!item.quantity.isEmpty())about.add(item.quantity);
        if(!item.store.isEmpty())about.add(item.store);
        if(!item.note.isEmpty())about.add(item.note);
        if(item.pending)about.add(ui.string(R.string.shopping_pending));
        return RowList.check(item.id,item.name,String.join(" · ",about),item.done,now.can("shopping_toggle"),()->host.link.toggleShopping(item,!item.done));
    }
    /** A scanned code. The product name is only looked up when somebody asks for it. */
    void scanned(String code){
        boolean product=code.matches("\\d{8}|\\d{12,14}");
        LinearLayout content=ui.column();content.setPadding(ui.dp(24),ui.dp(8),ui.dp(24),0);
        EditText text=field(R.string.shopping_add_hint,120);if(!product)text.setText(code.length()>120?code.substring(0,120):code);
        content.addView(text,Ui.wide());
        if(product)content.addView(ui.text(ui.string(R.string.scan_lookup_help,code),Ui.SECOND,R.color.muted),ui.wide(8));
        MaterialAlertDialogBuilder builder=new MaterialAlertDialogBuilder(host).setTitle(R.string.scan_title).setView(content)
            .setNegativeButton(android.R.string.cancel,null).setPositiveButton(R.string.shopping_add,(d,w)->{String value=text.getText().toString().trim();if(!value.isEmpty())add(value,"",()->host.say(ui.string(R.string.shopping_added,value),0,null));});
        if(product)builder.setNeutralButton(R.string.scan_lookup,null);
        androidx.appcompat.app.AlertDialog dialog=builder.show();
        if(product)dialog.getButton(android.content.DialogInterface.BUTTON_NEUTRAL).setOnClickListener(v->{
            v.setEnabled(false);
            host.link.background(()->{
                String found="";boolean failed=false;
                try{found=host.link.home.product(code,"de".equals(Locale.getDefault().getLanguage()));}catch(HaError|java.io.IOException e){failed=true;}
                String title=found;boolean lost=failed;
                host.link.onMain(()->{
                    if(!dialog.isShowing())return;
                    v.setEnabled(true);
                    if(!title.isEmpty()){text.setText(title.length()>120?title.substring(0,120):title);text.setSelection(text.length());}
                    else text.setError(ui.string(lost?R.string.scan_lookup_failed:R.string.scan_lookup_unknown));
                });
            });
        });
    }
}
