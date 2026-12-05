package org.alltagshub.connect;
import org.junit.Test;
import static org.junit.Assert.*;

public class BetaInfoTest {
    @Test public void diagnosticsDoNotContainConnectionAddressOrCredentials() {
        String report = BetaInfo.report("0.25.9-connect-beta",35,true);
        assertTrue(report.contains("HTTPS origin syntax: valid"));
        assertTrue(report.contains("Server reachability: not tested"));
        assertTrue(report.contains("Native authentication: disabled"));
        assertFalse(report.contains("https://"));
        assertFalse(BetaInfo.report("0.25.9-connect-beta",35,false).contains("syntax: valid"));
        try { BetaInfo.report("https://private.example",35,true); fail("Unexpected metadata"); }
        catch (IllegalArgumentException expected) {}
    }
    @Test public void feedbackHasFixedPublicDestination() {
        assertEquals("https://github.com/checkner89/haushalt-planer/issues/new?template=beta-feedback.yml",BetaInfo.feedback().toASCIIString());
    }
}
