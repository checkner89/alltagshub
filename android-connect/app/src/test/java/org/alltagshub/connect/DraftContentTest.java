package org.alltagshub.connect;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import org.junit.Test;
import static org.junit.Assert.*;
public class DraftContentTest {
    @Test public void boundedStrictText() throws Exception {
        String text="https://example.org/recipe\nZutaten: 2 Äpfel";
        assertEquals(text,DraftContent.decode(DraftContent.encode(text)));
        assertArrayEquals(new byte[]{1,2},DraftContent.read(new ByteArrayInputStream(new byte[]{1,2}),2));
        for(byte[] bytes:new byte[][]{{(byte)0xC0,(byte)0x80},{0},new byte[65537]}){
            try{DraftContent.decode(bytes);fail("Invalid input accepted");}catch(IOException expected){}
        }
        try{DraftContent.read(new ByteArrayInputStream(new byte[8]),7);fail();}catch(IOException expected){}
        try{DraftContent.encode("x".repeat(65537));fail();}catch(IllegalArgumentException expected){}
        try{DraftContent.encode("a\u0000b");fail();}catch(IllegalArgumentException expected){}
    }
}
