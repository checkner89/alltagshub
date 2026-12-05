package org.alltagshub.connect;

import java.security.SecureRandom;
import java.util.Arrays;
import javax.crypto.Cipher;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.PBEKeySpec;
import javax.crypto.spec.SecretKeySpec;

/** Password-protected portable backup of the local shopping draft only.
 * Versioned fixed parameters, bounded input, authenticated header, no plain-text fallback. */
final class PortableShoppingBackup {
    private static final byte[] MAGIC={'A','H','S','B',1};
    private static final int SALT=16,IV=12,HEADER=MAGIC.length+SALT+IV,TAG=16;
    static final int MAX_BYTES=DraftContent.MAX_BYTES+HEADER+TAG;
    private static final int ITERATIONS=600_000;
    private static byte[] key(char[] password,byte[] salt)throws Exception{
        if(password==null||password.length<12||password.length>128)throw new IllegalArgumentException("Invalid password");
        PBEKeySpec spec=new PBEKeySpec(password,salt,ITERATIONS,256);
        try{return SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded();}
        finally{spec.clearPassword();}
    }
    static byte[] seal(ShoppingDrafts drafts,char[] password)throws Exception{
        byte[] plain=DraftContent.encode(drafts.encode()),salt=new byte[SALT],iv=new byte[IV],derived=null;
        new SecureRandom().nextBytes(salt);new SecureRandom().nextBytes(iv);
        try{
            derived=key(password,salt);
            byte[] header=new byte[HEADER];System.arraycopy(MAGIC,0,header,0,MAGIC.length);
            System.arraycopy(salt,0,header,MAGIC.length,SALT);System.arraycopy(iv,0,header,MAGIC.length+SALT,IV);
            Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");cipher.init(Cipher.ENCRYPT_MODE,new SecretKeySpec(derived,"AES"),new GCMParameterSpec(128,iv));cipher.updateAAD(header);
            byte[] sealed=cipher.doFinal(plain),out=Arrays.copyOf(header,header.length+sealed.length);System.arraycopy(sealed,0,out,header.length,sealed.length);return out;
        }finally{Arrays.fill(plain,(byte)0);if(derived!=null)Arrays.fill(derived,(byte)0);}
    }
    static ShoppingDrafts open(byte[] data,char[] password)throws Exception{
        if(data==null||data.length<HEADER+TAG||data.length>MAX_BYTES||!Arrays.equals(MAGIC,Arrays.copyOf(data,MAGIC.length)))throw new IllegalArgumentException("Invalid backup");
        byte[] salt=Arrays.copyOfRange(data,MAGIC.length,MAGIC.length+SALT),iv=Arrays.copyOfRange(data,MAGIC.length+SALT,HEADER),derived=null,plain=null;
        try{
            derived=key(password,salt);Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");cipher.init(Cipher.DECRYPT_MODE,new SecretKeySpec(derived,"AES"),new GCMParameterSpec(128,iv));cipher.updateAAD(data,0,HEADER);
            plain=cipher.doFinal(data,HEADER,data.length-HEADER);return ShoppingDrafts.decode(DraftContent.decode(plain));
        }finally{if(derived!=null)Arrays.fill(derived,(byte)0);if(plain!=null)Arrays.fill(plain,(byte)0);}
    }
}
