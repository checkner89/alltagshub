package org.alltagshub.connect;

import android.content.Context;
import android.os.Build;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.AtomicFile;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.Arrays;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** One explicitly saved, local, device-credential-gated draft; never stores HA credentials. */
final class ShoppingDraftVault {
    private static final String ALIAS="alltagshub.native.shopping.v1";
    private static final byte[] AAD="alltagshub:local-shopping:v1".getBytes(StandardCharsets.UTF_8);
    private static final Object LOCK=new Object();
    private final AtomicFile file;
    ShoppingDraftVault(Context context){
        file=new AtomicFile(new File(context.getNoBackupFilesDir(),"local-shopping-v1.bin"));
    }
    private KeyStore keyStore()throws Exception{
        KeyStore ks=KeyStore.getInstance("AndroidKeyStore");ks.load(null);return ks;
    }
    private SecretKey key(boolean create)throws Exception{
        KeyStore ks=keyStore();
        if(ks.containsAlias(ALIAS))return (SecretKey)ks.getKey(ALIAS,null);
        if(!create)throw new IOException("Missing draft key");
        KeyGenParameterSpec.Builder spec=new KeyGenParameterSpec.Builder(ALIAS,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT)
            .setKeySize(256).setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setRandomizedEncryptionRequired(true).setUserAuthenticationRequired(true);
        if(Build.VERSION.SDK_INT>=30)spec.setUserAuthenticationParameters(30,KeyProperties.AUTH_DEVICE_CREDENTIAL);
        else spec.setUserAuthenticationValidityDurationSeconds(30);
        KeyGenerator kg=KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES,"AndroidKeyStore");
        kg.init(spec.build());return kg.generateKey();
    }
    void save(String text)throws Exception{synchronized(LOCK){
        byte[] plain=DraftContent.encode(text);
        try{
            Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE,key(true));cipher.updateAAD(AAD);
            byte[] iv=cipher.getIV(),encrypted=cipher.doFinal(plain);
            if(iv.length!=12)throw new IOException("Unexpected IV");
            FileOutputStream out=file.startWrite();
            try{
                out.write(1);out.write(iv);out.write(encrypted);file.finishWrite(out);
            }catch(Exception e){file.failWrite(out);throw e;}
        }finally{Arrays.fill(plain,(byte)0);}
    }}
    String load()throws Exception{synchronized(LOCK){
        byte[] envelope;
        try(FileInputStream in=file.openRead()){envelope=DraftContent.read(in,DraftContent.MAX_BYTES+29);}
        catch(FileNotFoundException e){return null;}
        if(envelope.length<29||envelope[0]!=1)throw new IOException("Invalid draft envelope");
        Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.DECRYPT_MODE,key(false),new GCMParameterSpec(128,Arrays.copyOfRange(envelope,1,13)));
        cipher.updateAAD(AAD);
        byte[] plain=cipher.doFinal(envelope,13,envelope.length-13);
        try{return DraftContent.decode(plain);}finally{Arrays.fill(plain,(byte)0);}
    }}
    void clear()throws Exception{synchronized(LOCK){
        keyStore().deleteEntry(ALIAS);file.delete();
        if(file.getBaseFile().exists())throw new IOException("Unable to delete draft");
    }}
}
