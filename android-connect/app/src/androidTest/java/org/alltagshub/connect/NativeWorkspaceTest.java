package org.alltagshub.connect;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.widget.EditText;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

@RunWith(AndroidJUnit4.class)
public class NativeWorkspaceTest {
    @Test public void sharedTextIsInertAndBounded(){
        String link="https://example.org/recipe";
        assertEquals(link,SharedText.from(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,link)));
        assertNull(SharedText.from(new Intent(Intent.ACTION_VIEW).setType("text/plain").putExtra(Intent.EXTRA_TEXT,link)));
        assertNull(SharedText.from(new Intent(Intent.ACTION_SEND).setType("image/jpeg").putExtra(Intent.EXTRA_STREAM,Uri.parse("content://example/private"))));
        assertNull(SharedText.from(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,"x".repeat(65537))));
        assertNull(SharedText.from(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_STREAM,Uri.parse("content://example/private"))));
    }
    @Test public void draftRotationDoesNotPersistOrOpenSharedLink(){
        Context c=InstrumentationRegistry.getInstrumentation().getTargetContext();
        Intent intent=new Intent(c,NativeToolsActivity.class).putExtra(NativeToolsActivity.DRAFT_EXTRA,"https://example.org/recipe");
        try(ActivityScenario<NativeToolsActivity> scenario=ActivityScenario.launch(intent)){
            scenario.onActivity(activity->{
                EditText draft=activity.findViewById(R.id.native_draft);
                assertEquals("https://example.org/recipe",draft.getText().toString());
                assertFalse(draft.isSaveEnabled());
                assertFalse(activity.getIntent().hasExtra(NativeToolsActivity.DRAFT_EXTRA));
                assertEquals(NativeToolsActivity.class.getName(),activity.getIntent().getComponent().getClassName());
                draft.setText("Synthetic local draft");
            });
            scenario.recreate();
            scenario.onActivity(activity->assertEquals("Synthetic local draft",((EditText)activity.findViewById(R.id.native_draft)).getText().toString()));
        }
        try(ActivityScenario<NativeToolsActivity> scenario=ActivityScenario.launch(new Intent(c,NativeToolsActivity.class))){
            scenario.onActivity(activity->assertEquals("",((EditText)activity.findViewById(R.id.native_draft)).getText().toString()));
        }
    }
}
