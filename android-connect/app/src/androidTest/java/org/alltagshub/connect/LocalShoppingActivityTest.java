package org.alltagshub.connect;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.CheckBox;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;
@RunWith(AndroidJUnit4.class)
public class LocalShoppingActivityTest {
 @Test public void editAndRotationRemainLocal(){
  try(ActivityScenario<ShoppingDraftActivity> scenario=ActivityScenario.launch(ShoppingDraftActivity.class)){
   scenario.onActivity(a->{
    EditText item=a.findViewById(R.id.local_shopping_name);
    assertFalse(item.isSaveEnabled());item.setText("Fixture milk");
    ((EditText)a.findViewById(R.id.local_shopping_quantity)).setText("1 l");
    a.findViewById(R.id.local_shopping_add).performClick();
    LinearLayout rows=a.findViewById(R.id.local_shopping_rows);assertEquals(1,rows.getChildCount());
    ((CheckBox)((LinearLayout)rows.getChildAt(0)).getChildAt(0)).performClick();
   });
   scenario.recreate();
   scenario.onActivity(a->{LinearLayout rows=a.findViewById(R.id.local_shopping_rows);assertEquals(1,rows.getChildCount());assertTrue(((CheckBox)((LinearLayout)rows.getChildAt(0)).getChildAt(0)).isChecked());});
  }
  try(ActivityScenario<ShoppingDraftActivity> scenario=ActivityScenario.launch(ShoppingDraftActivity.class)){
   scenario.onActivity(a->assertEquals(0,((LinearLayout)a.findViewById(R.id.local_shopping_rows)).getChildCount()));
  }
 }
}
