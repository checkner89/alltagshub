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
}
