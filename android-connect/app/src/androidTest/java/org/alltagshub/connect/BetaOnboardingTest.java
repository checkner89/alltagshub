package org.alltagshub.connect;

import android.Manifest;
import android.content.pm.PackageManager;
import android.widget.Button;
import android.widget.EditText;
import android.widget.TextView;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

@RunWith(AndroidJUnit4.class)
public class BetaOnboardingTest {
    @Test public void validationAndConfigurationChangeKeepOnlyCheckedOrigin() {
        try(ActivityScenario<MainActivity> scenario=ActivityScenario.launch(MainActivity.class)) {
            scenario.onActivity(activity -> {
                EditText field=activity.findViewById(R.id.endpoint_input);
                Button open=activity.findViewById(R.id.open_panel);
                assertFalse(open.isEnabled());
                assertEquals(PackageManager.PERMISSION_DENIED,
                    activity.getPackageManager().checkPermission(Manifest.permission.INTERNET,activity.getPackageName()));
                field.setText("http://synthetic.example");
                activity.findViewById(R.id.check_address).performClick();
                assertFalse(open.isEnabled());
                assertEquals(activity.getString(R.string.address_invalid),
                    ((TextView)activity.findViewById(R.id.connection_status)).getText().toString());
                field.setText("https://SYNTHETIC.example:443/");
                assertFalse(open.isEnabled());
                activity.findViewById(R.id.check_address).performClick();
                assertTrue(open.isEnabled());
                assertEquals(activity.getString(R.string.address_valid),
                    ((TextView)activity.findViewById(R.id.connection_status)).getText().toString());
            });
            scenario.recreate();
            scenario.onActivity(activity -> {
                EditText field=activity.findViewById(R.id.endpoint_input);
                assertEquals("https://synthetic.example",field.getText().toString());
                assertTrue(activity.findViewById(R.id.open_panel).isEnabled());
                field.setText("https://user:secret@synthetic.example");
                assertFalse(activity.findViewById(R.id.open_panel).isEnabled());
            });
            scenario.recreate();
            scenario.onActivity(activity -> {
                assertEquals("",((EditText)activity.findViewById(R.id.endpoint_input)).getText().toString());
                assertFalse(activity.findViewById(R.id.open_panel).isEnabled());
                ((EditText)activity.findViewById(R.id.endpoint_input)).setText("https://synthetic.example");
                activity.findViewById(R.id.check_address).performClick();
                activity.findViewById(R.id.clear_address).performClick();
                assertFalse(activity.findViewById(R.id.open_panel).isEnabled());
                assertEquals("",((EditText)activity.findViewById(R.id.endpoint_input)).getText().toString());
            });
        }
    }

    @Test public void uncheckedValidAddressSurvivesRotationWithoutEnablingLaunch(){
        try(ActivityScenario<MainActivity> scenario=ActivityScenario.launch(MainActivity.class)){
            scenario.onActivity(activity->{
                ((EditText)activity.findViewById(R.id.endpoint_input)).setText("https://SYNTHETIC.example:443/");
                assertFalse(activity.findViewById(R.id.open_panel).isEnabled());
            });
            scenario.recreate();
            scenario.onActivity(activity->{
                assertEquals("https://synthetic.example",((EditText)activity.findViewById(R.id.endpoint_input)).getText().toString());
                assertFalse(activity.findViewById(R.id.open_panel).isEnabled());
                assertEquals(activity.getString(R.string.address_unchecked),((TextView)activity.findViewById(R.id.connection_status)).getText().toString());
            });
        }
    }
}
