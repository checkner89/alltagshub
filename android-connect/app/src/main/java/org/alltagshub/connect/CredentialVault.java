package org.alltagshub.connect;

import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.Arrays;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** Keystore experiment. No app storage or production token integration. */
public final class CredentialVault {
    private static final String ALIAS="alltagshub.connect.prototype.v1";
    private static final int MAX_BYTES=16384;
    private static final int IV_BYTES=12;
    private KeyStore keyStore() throws Exception {
        KeyStore store=KeyStore.getInstance("AndroidKeyStore");store.load(null);return store;
    }
    private synchronized SecretKey key(boolean create) throws Exception {
        KeyStore store=keyStore();
        if(store.containsAlias(ALIAS))return (SecretKey)store.getKey(ALIAS,null);
        if(!create)throw new IllegalStateException("Credential key unavailable");
        KeyGenerator generator=KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES,"AndroidKeyStore");
        generator.init(new KeyGenParameterSpec.Builder(ALIAS,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setKeySize(256).setRandomizedEncryptionRequired(true).build());
        return generator.generateKey();
    }
    private static byte[] scope(String origin,String account){
        if(account==null||account.trim().isEmpty()||account.length()>256||account.indexOf('\u0000')>=0)
            throw new IllegalArgumentException("Invalid scope");
        return (Endpoint.origin(origin).toASCIIString()+"\u0000"+account).getBytes(StandardCharsets.UTF_8);
    }
    public synchronized byte[] seal(String origin,String account,byte[] secret) throws Exception {
        byte[] aad=scope(origin,account);
        if(secret==null||secret.length==0||secret.length>MAX_BYTES)throw new IllegalArgumentException("Invalid credential");
        Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.ENCRYPT_MODE,key(true));cipher.updateAAD(aad);
        byte[] iv=cipher.getIV();
        if(iv.length!=IV_BYTES)throw new IllegalStateException("Unexpected IV");
        byte[] encrypted=cipher.doFinal(secret),envelope=new byte[1+IV_BYTES+encrypted.length];
        envelope[0]=1;System.arraycopy(iv,0,envelope,1,IV_BYTES);
        System.arraycopy(encrypted,0,envelope,1+IV_BYTES,encrypted.length);
        return envelope;
    }
    public synchronized byte[] open(String origin,String account,byte[] envelope) throws Exception {
        byte[] aad=scope(origin,account);
        if(envelope==null||envelope.length<1+IV_BYTES+17||envelope.length>1+IV_BYTES+16+MAX_BYTES||envelope[0]!=1)
            throw new IllegalArgumentException("Invalid credential envelope");
        Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.DECRYPT_MODE,key(false),new GCMParameterSpec(128,Arrays.copyOfRange(envelope,1,1+IV_BYTES)));
        cipher.updateAAD(aad);return cipher.doFinal(envelope,1+IV_BYTES,envelope.length-1-IV_BYTES);
    }
    /** Prototype logout invalidates every envelope created using this app key. */
    public synchronized void clear() throws Exception { keyStore().deleteEntry(ALIAS); }
}
