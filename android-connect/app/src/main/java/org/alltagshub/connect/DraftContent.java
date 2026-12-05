package org.alltagshub.connect;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;

/** Treat all shared/imported content as bounded inert UTF-8 text. */
final class DraftContent {
    static final int MAX_BYTES=65536;
    private DraftContent(){}
    static byte[] encode(String text) {
        if(text==null||text.length()>MAX_BYTES||text.indexOf('\u0000')>=0)
            throw new IllegalArgumentException("Invalid draft");
        byte[] bytes=text.getBytes(StandardCharsets.UTF_8);
        if(bytes.length>MAX_BYTES)throw new IllegalArgumentException("Draft too large");
        return bytes;
    }
    static String decode(byte[] bytes) throws IOException {
        if(bytes==null||bytes.length>MAX_BYTES)throw new IOException("Draft too large");
        String text=StandardCharsets.UTF_8.newDecoder()
            .onMalformedInput(CodingErrorAction.REPORT).onUnmappableCharacter(CodingErrorAction.REPORT)
            .decode(ByteBuffer.wrap(bytes)).toString();
        if(text.indexOf('\u0000')>=0)throw new IOException("Invalid draft");
        return text;
    }
    static byte[] read(InputStream input,int limit) throws IOException {
        if(input==null||limit<1)throw new IOException("No input");
        ByteArrayOutputStream out=new ByteArrayOutputStream();
        byte[] buffer=new byte[8192];
        int n;
        while((n=input.read(buffer))!=-1) {
            if(n==0){int single=input.read();if(single<0)break;if(out.size()>=limit)throw new IOException("File too large");out.write(single);continue;}
            if(n>limit-out.size())throw new IOException("File too large");
            out.write(buffer,0,n);
        }
        return out.toByteArray();
    }
}
