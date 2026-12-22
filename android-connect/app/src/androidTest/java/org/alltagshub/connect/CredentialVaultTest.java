package org.alltagshub.connect;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
@RunWith(AndroidJUnit4.class)
public class CredentialVaultTest {
    @Test public void testEnvelopeScopeTamperAndLogout() throws Exception {
        CredentialVault vault=new CredentialVault();vault.clear();
        byte[] fixture="synthetic-only".getBytes(StandardCharsets.UTF_8);
        try {
            byte[] encrypted=vault.seal("https://ha.example.org","fixture",fixture);
            assertTrue(Arrays.equals(fixture,vault.open("https://HA.EXAMPLE.ORG:443/","fixture",encrypted)));
            try { vault.open("https://ha.example.org","other",encrypted);fail("Scope accepted"); } catch (javax.crypto.AEADBadTagException expected) {}
            byte[] altered=encrypted.clone();altered[altered.length-1]^=1;
            try { vault.open("https://ha.example.org","fixture",altered);fail("Tamper accepted"); } catch (javax.crypto.AEADBadTagException expected) {}
            vault.clear();
            try { vault.open("https://ha.example.org","fixture",encrypted);fail("Deleted key accepted"); } catch (IllegalStateException expected) {}
        } finally { vault.clear(); }
    }
    @Test public void filesAreEncryptedOutsideBackupsAndGoneAfterClear() throws Exception {
        android.content.Context context=androidx.test.platform.app.InstrumentationRegistry.getInstrumentation().getTargetContext();
        LocalFiles files=new LocalFiles(context);files.clear();
        try {
            byte[] fixture="synthetic household".getBytes(StandardCharsets.UTF_8);
            files.write("session",fixture);files.write("home",fixture);
            java.io.File stored=new java.io.File(new java.io.File(context.getNoBackupFilesDir(),"household"),"session");
            String raw=new String(java.nio.file.Files.readAllBytes(stored.toPath()),StandardCharsets.ISO_8859_1);
            assertFalse(raw.contains("synthetic"));
            assertArrayEquals(fixture,new LocalFiles(context).read("session"));
            // A file cannot be passed off as another one.
            java.nio.file.Files.copy(stored.toPath(),new java.io.File(stored.getParentFile(),"home").toPath(),java.nio.file.StandardCopyOption.REPLACE_EXISTING);
            assertNull(files.read("home"));
            files.clear();assertNull(files.read("session"));assertFalse(stored.exists());
        } finally { files.clear(); }
    }
}
