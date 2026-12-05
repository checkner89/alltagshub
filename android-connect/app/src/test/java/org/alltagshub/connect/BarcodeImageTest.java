package org.alltagshub.connect;
import com.google.zxing.BarcodeFormat;
import com.google.zxing.MultiFormatWriter;
import com.google.zxing.common.BitMatrix;
import org.junit.Test;
import static org.junit.Assert.*;
public class BarcodeImageTest {
    @Test public void decodesSyntheticQrAndEanWithoutNetwork() throws Exception {
        check("https://example.org/recipe",BarcodeFormat.QR_CODE,240,240);
        check("4006381333931",BarcodeFormat.EAN_13,420,160);
    }
    private void check(String text,BarcodeFormat format,int w,int h)throws Exception{
        BitMatrix matrix=new MultiFormatWriter().encode(text,format,w,h);
        int[] pixels=new int[w*h];
        for(int y=0;y<h;y++)for(int x=0;x<w;x++)pixels[y*w+x]=matrix.get(x,y)?0xff000000:0xffffffff;
        assertEquals(text,BarcodeImage.decodePixels(w,h,pixels));
    }
}
