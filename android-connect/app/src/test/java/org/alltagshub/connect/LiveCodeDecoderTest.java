package org.alltagshub.connect;
import org.junit.Test;
import java.nio.ByteBuffer;
import static org.junit.Assert.*;
public class LiveCodeDecoderTest {
 @Test public void copiesOnlyActualPixelsFromPaddedRows(){
  byte[] input={99,1,77,2,88,3,77,4,88};
  ByteBuffer b=ByteBuffer.wrap(input);b.position(1);
  assertArrayEquals(new byte[]{1,2,3,4},LiveCodeDecoder.plane(b,2,2,4,2));
  assertEquals(1,b.position());
  assertThrows(IllegalArgumentException.class,()->LiveCodeDecoder.plane(b,2,3,4,2));
 }
}
