package org.alltagshub.connect;
import org.junit.Test;
import static org.junit.Assert.*;
public class AdaptiveFormTest {
 @Test public void clampsOnlyToActualAvailableWidth(){
  assertEquals(320,AdaptiveForm.contentWidth(320,680));assertEquals(680,AdaptiveForm.contentWidth(1200,680));assertEquals(-1,AdaptiveForm.contentWidth(0,680));
 }
}
