package org.alltagshub.connect;

import android.view.Gravity;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ScrollView;

/** Independent of orientation: use actual available width after window/IME insets. */
final class AdaptiveForm {
    static int contentWidth(int width,int max){
        if(width<=0||max<=0)return -1;
        return Math.min(width,max);
    }
    static void attach(ScrollView scroll,LinearLayout content){
        FrameLayout host=new FrameLayout(scroll.getContext());
        host.setLayoutParams(new ScrollView.LayoutParams(-1,-2));
        FrameLayout.LayoutParams params=new FrameLayout.LayoutParams(-1,-2,Gravity.TOP|Gravity.CENTER_HORIZONTAL);
        host.addView(content,params);scroll.addView(host);
        final int max=Math.round(680*scroll.getResources().getDisplayMetrics().density);
        View.OnLayoutChangeListener listener=(v,l,t,r,b,ol,ot,or,ob)->{
            int available=scroll.getWidth()-scroll.getPaddingLeft()-scroll.getPaddingRight();
            int desired=contentWidth(available,max);
            if(desired>0&&params.width!=desired){params.width=desired;content.setLayoutParams(params);}
        };
        scroll.addOnLayoutChangeListener(listener);
    }
}
