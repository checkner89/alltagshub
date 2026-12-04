package org.alltagshub.connect;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.text.InputType;
import android.view.View;
import android.view.WindowInsets;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import java.net.URI;

/** Debug-only connection launcher. No embedded WebView, credential storage, or HA API access. */
public final class MainActivity extends Activity {
    private int dp(float v) { return Math.round(v * getResources().getDisplayMetrics().density); }
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        ScrollView scroll = new ScrollView(this);
        LinearLayout form = new LinearLayout(this);
        form.setOrientation(LinearLayout.VERTICAL);
        form.setPadding(dp(24), dp(24), dp(24), dp(24));
        scroll.setOnApplyWindowInsetsListener((view, insets) -> {
            int left, top, right, bottom;
            if (android.os.Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                left=bars.left; top=bars.top; right=bars.right; bottom=bars.bottom;
            } else {
                left=insets.getSystemWindowInsetLeft(); top=insets.getSystemWindowInsetTop();
                right=insets.getSystemWindowInsetRight(); bottom=insets.getSystemWindowInsetBottom();
            }
            view.setPadding(left,top,right,bottom);
            return insets;
        });
        TextView title = new TextView(this);
        title.setText(R.string.app_name); title.setTextSize(26); title.setTextColor(new TextView(this).getCurrentTextColor());
        if (android.os.Build.VERSION.SDK_INT >= 28) title.setAccessibilityHeading(true); form.addView(title);
        TextView description = new TextView(this);
        description.setText(R.string.description); description.setTextSize(16);
        description.setPadding(0,dp(16),0,dp(16)); form.addView(description);
        TextView label = new TextView(this); label.setText(R.string.endpoint_label); label.setTextSize(16);
        form.addView(label);
        EditText input = new EditText(this);
        input.setId(View.generateViewId()); input.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        input.setSingleLine(true); input.setSaveEnabled(false); input.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO); input.setHint("https://home.example.org");
        label.setLabelFor(input.getId()); form.addView(input);
        Button connect = new Button(this); connect.setText(R.string.open_panel);
        connect.setMinHeight(dp(48)); connect.setAllCaps(false); form.addView(connect);
        TextView privacy = new TextView(this);
        privacy.setText(R.string.prototype_boundary); privacy.setTextSize(14);
        privacy.setPadding(0,dp(16),0,0); form.addView(privacy);
        connect.setOnClickListener(v -> {
            final URI endpoint;
            try { endpoint=Endpoint.panel(input.getText().toString()); }
            catch (IllegalArgumentException ex) { input.setError(getString(R.string.invalid_endpoint)); return; }
            new AlertDialog.Builder(this).setTitle(R.string.confirm_title)
                .setMessage(getString(R.string.confirm_message,endpoint.toASCIIString()))
                .setNegativeButton(android.R.string.cancel,null)
                .setPositiveButton(R.string.open_panel,(d,w)->{
                    try { startActivity(Intent.createChooser(new Intent(Intent.ACTION_VIEW,Uri.parse(endpoint.toASCIIString())),getString(R.string.open_panel))); }
                    catch (ActivityNotFoundException ex) { input.setError(getString(R.string.no_browser)); }
                }).show();
        });
        scroll.addView(form); setContentView(scroll); scroll.requestApplyInsets();
    }
}
