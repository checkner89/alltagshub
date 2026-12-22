package org.alltagshub.connect;

import android.content.Context;
import android.content.SharedPreferences;

/** Choices about this app only. Never holds an address, an account or household data. */
final class AppPrefs {
    static final String TODAY="today",SHOPPING="shopping",PANEL="panel";
    private final SharedPreferences prefs;
    AppPrefs(Context context){prefs=context.getSharedPreferences("app",Context.MODE_PRIVATE);}
    String start(){String value=prefs.getString("start",TODAY);return SHOPPING.equals(value)||PANEL.equals(value)?value:TODAY;}
    void start(String value){prefs.edit().putString("start",value).apply();}
    boolean everyone(){return prefs.getBoolean("everyone",false);}
    void everyone(boolean value){prefs.edit().putBoolean("everyone",value).apply();}
    /** Hour of the daily overview, or -1. */
    int overview(){int hour=prefs.getInt("overview",-1);return hour>=0&&hour<24?hour:-1;}
    void overview(int hour){prefs.edit().putInt("overview",hour).apply();}
    String overviewShown(){return prefs.getString("overview_shown","");}
    void overviewShown(String day){prefs.edit().putString("overview_shown",day).apply();}
    boolean panelHint(){return prefs.getBoolean("panel_hint",false);}
    void panelHintShown(){prefs.edit().putBoolean("panel_hint",true).apply();}
    void forgetAccount(){prefs.edit().remove("everyone").remove("overview").remove("overview_shown").remove("start").apply();}
}
