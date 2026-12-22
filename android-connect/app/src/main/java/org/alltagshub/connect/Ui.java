package org.alltagshub.connect;

import android.content.Context;
import android.content.res.ColorStateList;
import android.graphics.Typeface;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.google.android.material.button.MaterialButton;

/** The few building blocks every screen of the app is made of. */
final class Ui {
    /** Same steps as docs/DESIGN-RULES.md: 12 caption, 14 secondary, 16 text, 18 section, 26 title. */
    static final int CAPTION=12,SECOND=14,BODY=16,SECTION=18,TITLE=26;
    static final int MAX_WIDTH=680;
    final Context context;
    Ui(Context context){this.context=context;}
    int dp(float value){return Math.round(value*context.getResources().getDisplayMetrics().density);}
    int color(int id){return context.getColor(id);}
    String string(int id,Object... args){return context.getString(id,args);}

    TextView text(CharSequence value,int size,int color){
        TextView view=new TextView(context);view.setText(value);view.setTextSize(size);view.setTextColor(color(color));
        view.setLineSpacing(0,1.12f);return view;
    }
    TextView heading(CharSequence value,int size){
        TextView view=text(value,size,R.color.ink);view.setTypeface(Typeface.DEFAULT,Typeface.BOLD);
        ViewCompat.setAccessibilityHeading(view,true);return view;
    }
    LinearLayout column(){LinearLayout view=new LinearLayout(context);view.setOrientation(LinearLayout.VERTICAL);return view;}
    LinearLayout line(){LinearLayout view=new LinearLayout(context);view.setGravity(Gravity.CENTER_VERTICAL);return view;}
    /** {@code strong} marks the one main action of a screen. */
    MaterialButton button(int label,boolean strong,Runnable click){
        MaterialButton view=new MaterialButton(context,null,strong?com.google.android.material.R.attr.materialButtonStyle:com.google.android.material.R.attr.materialButtonOutlinedStyle);
        if(strong){view.setBackgroundTintList(ColorStateList.valueOf(color(R.color.accent)));view.setTextColor(color(R.color.on_accent));view.setStrokeWidth(0);}
        else{view.setTextColor(color(R.color.accent));view.setStrokeColor(ColorStateList.valueOf(color(R.color.control)));}
        view.setText(label);view.setAllCaps(false);view.setTextSize(BODY);view.setMinHeight(dp(48));view.setCornerRadius(dp(12));
        view.setOnClickListener(v->click.run());return view;
    }
    MaterialButton icon(int drawable,int label,Runnable click){
        MaterialButton view=new MaterialButton(context,null,com.google.android.material.R.attr.materialIconButtonStyle);
        view.setIconResource(drawable);view.setIconTint(ColorStateList.valueOf(color(R.color.accent)));view.setContentDescription(string(label));
        view.setMinimumWidth(dp(48));view.setMinimumHeight(dp(48));view.setOnClickListener(v->click.run());return view;
    }
    Drawable surface(int color,boolean first,boolean last,boolean touch){
        GradientDrawable shape=new GradientDrawable();shape.setColor(color(color));
        float top=first?dp(16):0,bottom=last?dp(16):0;
        shape.setCornerRadii(new float[]{top,top,top,top,bottom,bottom,bottom,bottom});
        return touch?new RippleDrawable(ColorStateList.valueOf(color(R.color.line)),shape,null):shape;
    }
    static LinearLayout.LayoutParams wide(){return new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);}
    LinearLayout.LayoutParams wide(int top){LinearLayout.LayoutParams p=wide();p.topMargin=dp(top);return p;}
    static LinearLayout.LayoutParams grow(){return new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.WRAP_CONTENT,1);}
    /** Keeps lines readable on tablets: content stays centred at a comfortable width. */
    void limitWidth(View view,int side){
        View parent=(View)view.getParent();
        Runnable fit=()->{
            int extra=Math.max(0,(parent.getWidth()-dp(MAX_WIDTH))/2)+dp(side);
            if(view.getPaddingLeft()!=extra||view.getPaddingRight()!=extra)view.post(()->view.setPadding(extra,view.getPaddingTop(),extra,view.getPaddingBottom()));
        };
        parent.addOnLayoutChangeListener((v,l,t,r,b,ol,ot,or,ob)->{if(r-l!=or-ol)fit.run();});fit.run();
    }
    /** Android draws below its bars. Content must not hide there, nor behind the keyboard. */
    static void insets(View view){
        ViewCompat.setOnApplyWindowInsetsListener(view,(v,all)->{
            Insets bars=all.getInsets(WindowInsetsCompat.Type.systemBars()|WindowInsetsCompat.Type.displayCutout()|WindowInsetsCompat.Type.ime());
            v.setPadding(bars.left,bars.top,bars.right,bars.bottom);return WindowInsetsCompat.CONSUMED;
        });
    }
    FrameLayout frame(){return new FrameLayout(context);}
}
