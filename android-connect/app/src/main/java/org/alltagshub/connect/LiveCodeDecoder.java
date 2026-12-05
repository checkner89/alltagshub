package org.alltagshub.connect;

import java.nio.ByteBuffer;
import java.util.EnumMap;
import com.google.zxing.*;
import com.google.zxing.common.HybridBinarizer;

/** Copy only bounded luminance pixels; never persist or upload camera frames. */
final class LiveCodeDecoder {
    static byte[] plane(ByteBuffer raw,int width,int height,int stride,int pixelStride){
        if(raw==null||width<1||height<1||(long)width*height>2_000_000||stride<1||pixelStride<1||
            (long)(width-1)*pixelStride+1>stride)throw new IllegalArgumentException("Invalid plane");
        ByteBuffer b=raw.duplicate();int base=b.position();long last=(long)base+(long)(height-1)*stride+(long)(width-1)*pixelStride;
        if(last>=b.limit())throw new IllegalArgumentException("Truncated plane");
        byte[] out=new byte[width*height];
        for(int y=0;y<height;y++)for(int x=0;x<width;x++)out[y*width+x]=b.get(base+y*stride+x*pixelStride);
        return out;
    }
    static String decode(byte[] pixels,int width,int height){
        if(pixels==null||width<1||height<1||(long)width*height!=pixels.length||pixels.length>2_000_000)return null;
        EnumMap<DecodeHintType,Object> hints=new EnumMap<>(DecodeHintType.class);hints.put(DecodeHintType.TRY_HARDER,true);hints.put(DecodeHintType.ALSO_INVERTED,true);
        for(int rotation=0;rotation<2;rotation++){
            try{
                String value=new MultiFormatReader().decode(new BinaryBitmap(new HybridBinarizer(new PlanarYUVLuminanceSource(pixels,width,height,0,0,width,height,false))),hints).getText();
                DraftContent.encode(value);return value;
            }catch(NotFoundException|IllegalArgumentException ignored){}
            if(rotation==0){byte[] next=new byte[pixels.length];for(int y=0;y<height;y++)for(int x=0;x<width;x++)next[x*height+height-y-1]=pixels[y*width+x];pixels=next;int old=width;width=height;height=old;}
        }
        return null;
    }
}
