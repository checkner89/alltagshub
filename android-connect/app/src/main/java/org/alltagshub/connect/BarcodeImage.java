package org.alltagshub.connect;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import com.google.zxing.BinaryBitmap;
import com.google.zxing.DecodeHintType;
import com.google.zxing.MultiFormatReader;
import com.google.zxing.NotFoundException;
import com.google.zxing.RGBLuminanceSource;
import com.google.zxing.common.HybridBinarizer;
import java.io.IOException;
import java.util.EnumMap;

/** Offline decode of a selected or captured still image; no product lookup or URI execution. */
final class BarcodeImage {
    static final int MAX_IMAGE_BYTES=16*1024*1024;
    private static final long MAX_PIXELS=4_000_000;
    private BarcodeImage(){}
    static String decode(byte[] bytes) throws IOException {
        if(bytes==null||bytes.length==0||bytes.length>MAX_IMAGE_BYTES)throw new IOException("Invalid image size");
        BitmapFactory.Options size=new BitmapFactory.Options();
        size.inJustDecodeBounds=true;
        BitmapFactory.decodeByteArray(bytes,0,bytes.length,size);
        if(size.outWidth<=0||size.outHeight<=0||size.outWidth>20000||size.outHeight>20000)
            throw new IOException("Invalid image dimensions");
        int sample=1;
        while((long)Math.ceil(size.outWidth/(double)sample)* (long)Math.ceil(size.outHeight/(double)sample)>MAX_PIXELS)sample*=2;
        BitmapFactory.Options options=new BitmapFactory.Options();
        options.inSampleSize=sample;options.inPreferredConfig=Bitmap.Config.ARGB_8888;
        Bitmap image=BitmapFactory.decodeByteArray(bytes,0,bytes.length,options);
        if(image==null)throw new IOException("Image cannot be decoded");
        try {
            int w=image.getWidth(),h=image.getHeight();
            if((long)w*h>MAX_PIXELS)throw new IOException("Image too large");
            int[] pixels=new int[w*h];
            image.getPixels(pixels,0,w,0,0,w,h);
            return decodePixels(w,h,pixels);
        }finally{image.recycle();}
    }
    static String decodePixels(int width,int height,int[] pixels) throws IOException {
        if(width<=0||height<=0||(long)width*height>MAX_PIXELS||pixels==null||pixels.length!=(long)width*height)
            throw new IOException("Invalid pixels");
        EnumMap<DecodeHintType,Object> hints=new EnumMap<>(DecodeHintType.class);
        hints.put(DecodeHintType.TRY_HARDER,Boolean.TRUE);
        hints.put(DecodeHintType.ALSO_INVERTED,Boolean.TRUE);
        for(int rotation=0;rotation<2;rotation++){
            try{
                String text=new MultiFormatReader().decode(new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(width,height,pixels))),hints).getText();
                DraftContent.encode(text);
                return text;
            }catch(NotFoundException e){
                if(rotation==0){
                    int[] rotated=new int[pixels.length];
                    for(int y=0;y<height;y++)for(int x=0;x<width;x++)rotated[x*height+(height-y-1)]=pixels[y*width+x];
                    pixels=rotated;int old=width;width=height;height=old;
                }
            }
        }
        throw new IOException("No barcode found");
    }
}
