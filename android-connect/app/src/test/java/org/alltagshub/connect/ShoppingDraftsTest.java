package org.alltagshub.connect;
import org.junit.Test;
import static org.junit.Assert.*;
public class ShoppingDraftsTest {
 @Test public void roundTripAndShareExcludeCompleted(){
  ShoppingDrafts d=new ShoppingDrafts();d.add(" Milch ","1 l");d.add("Äpfel","2");d.toggle(0);
  ShoppingDrafts next=ShoppingDrafts.decode(d.encode());assertEquals(2,next.items().size());assertTrue(next.items().get(0).done);assertEquals("Äpfel · 2\n",next.shareText());next.remove(0);assertEquals(1,next.items().size());
 }
 @Test public void rejectsMalformedAndOversized(){
  ShoppingDrafts d=new ShoppingDrafts();assertThrows(IllegalArgumentException.class,()->d.add("a\nb",""));assertThrows(IllegalArgumentException.class,()->ShoppingDrafts.decode("other\n"));
  for(int i=0;i<ShoppingDrafts.LIMIT;i++)d.add("A","");
  assertThrows(IllegalStateException.class,()->d.add("B",""));
 }
}
