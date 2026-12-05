package org.alltagshub.connect;
import org.junit.Test;
import java.util.Arrays;
import static org.junit.Assert.*;
public class PortableShoppingBackupTest {
 @Test public void roundTripRejectsWrongPasswordAndTampering()throws Exception{
  ShoppingDrafts d=new ShoppingDrafts();d.add("Private apples","2 kg");
  char[] password="synthetic test password".toCharArray();
  byte[] sealed=PortableShoppingBackup.seal(d,password);
  assertFalse(new String(sealed,java.nio.charset.StandardCharsets.ISO_8859_1).contains("Private apples"));
  assertEquals(d.encode(),PortableShoppingBackup.open(sealed,password).encode());
  assertFalse(Arrays.equals(sealed,PortableShoppingBackup.seal(d,password)));
  assertThrows(Exception.class,()->PortableShoppingBackup.open(sealed,"different password".toCharArray()));
  sealed[sealed.length-1]^=1;assertThrows(Exception.class,()->PortableShoppingBackup.open(sealed,password));
  assertThrows(IllegalArgumentException.class,()->PortableShoppingBackup.open(new byte[8],password));
 }
}
