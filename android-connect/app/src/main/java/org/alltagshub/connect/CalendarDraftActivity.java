package org.alltagshub.connect;

import android.app.Activity;
import android.app.DatePickerDialog;
import android.app.TimePickerDialog;
import android.content.Intent;
import android.os.Bundle;
import android.provider.CalendarContract;
import android.view.View;
import android.view.WindowManager;
import android.widget.*;
import java.util.Calendar;
import java.text.DateFormat;

/** Calendar draft handoff to Android's calendar editor; no calendar read/write permissions. */
public final class CalendarDraftActivity extends Activity {
    private Calendar start=Calendar.getInstance();
    private LinearLayout form;
    private EditText title;
    private TextView date;
    private int duration=60;
    private int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
    private static final class State{
        final long time;final String title;final int duration;
        State(long time,String title,int duration){this.time=time;this.title=title;this.duration=duration;}
    }
    @Override public Object onRetainNonConfigurationInstance(){return new State(start.getTimeInMillis(),title.getText().toString(),duration);}
    @Override public void onCreate(Bundle state){
        super.onCreate(state);getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        start.set(Calendar.SECOND,0);start.set(Calendar.MILLISECOND,0);start.add(Calendar.MINUTE,60);
        ScrollView scroll=new ScrollView(this);scroll.setFillViewport(true);form=new LinearLayout(this);form.setOrientation(LinearLayout.VERTICAL);form.setPadding(dp(20),dp(12),dp(20),dp(24));
        scroll.setOnApplyWindowInsetsListener((v,i)->{if(android.os.Build.VERSION.SDK_INT>=30){android.graphics.Insets a=i.getInsets(android.view.WindowInsets.Type.systemBars()|android.view.WindowInsets.Type.displayCutout()|android.view.WindowInsets.Type.ime());v.setPadding(a.left,a.top,a.right,a.bottom);}else v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());return i;});
        TextView heading=text(R.string.calendar_draft_title,24);heading.setTypeface(null,android.graphics.Typeface.BOLD);
        text(R.string.calendar_draft_help,15);
        title=new EditText(this);title.setSingleLine(true);title.setSaveEnabled(false);title.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO);title.setHint(R.string.calendar_event_title);title.setContentDescription(getString(R.string.calendar_event_title));title.setFilters(new android.text.InputFilter[]{new android.text.InputFilter.LengthFilter(120)});form.addView(title);
        Object retained=getLastNonConfigurationInstance();
        if(retained instanceof State){State r=(State)retained;start.setTimeInMillis(r.time);title.setText(r.title);duration=r.duration;}
        date=text(R.string.calendar_event_time,17);updateDate();
        button(R.string.calendar_pick_date,()->new DatePickerDialog(this,(v,y,m,d)->{start.set(y,m,d);updateDate();},start.get(Calendar.YEAR),start.get(Calendar.MONTH),start.get(Calendar.DAY_OF_MONTH)).show());
        button(R.string.calendar_pick_time,()->new TimePickerDialog(this,(v,h,m)->{start.set(Calendar.HOUR_OF_DAY,h);start.set(Calendar.MINUTE,m);updateDate();},start.get(Calendar.HOUR_OF_DAY),start.get(Calendar.MINUTE),android.text.format.DateFormat.is24HourFormat(this)).show());
        text(R.string.reminder_duration,14);Spinner spinner=new Spinner(this);int[] choices={15,30,60,90,120};String[] labels=new String[choices.length];int selected=2;for(int i=0;i<choices.length;i++){labels[i]=getString(R.string.reminder_minutes,choices[i]);if(choices[i]==duration)selected=i;}
        ArrayAdapter<String> adapter=new ArrayAdapter<>(this,android.R.layout.simple_spinner_item,labels);adapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);spinner.setAdapter(adapter);spinner.setSelection(selected);spinner.setSaveEnabled(false);spinner.setMinimumHeight(dp(48));spinner.setOnItemSelectedListener(new android.widget.AdapterView.OnItemSelectedListener(){public void onItemSelected(AdapterView<?> p,View v,int pos,long id){duration=choices[pos];}public void onNothingSelected(AdapterView<?> p){}});form.addView(spinner);
        button(R.string.calendar_open_editor,this::openEditor);button(R.string.native_back,this::leave);
        AdaptiveForm.attach(scroll,form);setContentView(scroll);scroll.requestApplyInsets();
    }
    private TextView text(int r,int size){TextView v=new TextView(this);v.setText(r);v.setTextSize(size);v.setPadding(0,dp(8),0,dp(8));form.addView(v);return v;}
    private void button(int label,Runnable action){Button b=new com.google.android.material.button.MaterialButton(this);b.setText(label);b.setAllCaps(false);b.setMinHeight(dp(48));b.setOnClickListener(v->action.run());form.addView(b);}
    private void updateDate(){date.setText(DateFormat.getDateTimeInstance(DateFormat.MEDIUM,DateFormat.SHORT).format(start.getTime()));}
    static long end(long begin,int minutes){if(begin<0||minutes<15||minutes>120)throw new IllegalArgumentException("Invalid event");return Math.addExact(begin,minutes*60_000L);}
    private void openEditor(){
        String name=title.getText().toString().trim();if(name.isEmpty()||name.codePoints().anyMatch(Character::isISOControl)){title.setError(getString(R.string.calendar_event_invalid));return;}
        long begin=start.getTimeInMillis(),finish=end(begin,duration);
        new com.google.android.material.dialog.MaterialAlertDialogBuilder(this).setMessage(R.string.calendar_handoff_confirm).setNegativeButton(android.R.string.cancel,null).setPositiveButton(android.R.string.ok,(d,w)->{
            Intent i=new Intent(Intent.ACTION_INSERT).setData(CalendarContract.Events.CONTENT_URI).putExtra(CalendarContract.Events.TITLE,name).putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME,begin).putExtra(CalendarContract.EXTRA_EVENT_END_TIME,finish);
            try{startActivity(i);}catch(RuntimeException e){new com.google.android.material.dialog.MaterialAlertDialogBuilder(this).setMessage(R.string.native_unavailable).setPositiveButton(android.R.string.ok,null).show();}
        }).show();
    }
    private void leave(){if(title.length()==0)finish();else new com.google.android.material.dialog.MaterialAlertDialogBuilder(this).setMessage(R.string.native_exit_confirm).setNegativeButton(android.R.string.cancel,null).setPositiveButton(android.R.string.ok,(d,w)->finish()).show();}
    @Override public void onBackPressed(){leave();}
}
