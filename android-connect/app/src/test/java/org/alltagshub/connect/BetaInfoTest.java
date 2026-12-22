package org.alltagshub.connect;
import org.junit.Test;
import static org.junit.Assert.*;

public class BetaInfoTest {
    @Test public void diagnosticsDoNotContainConnectionAddressOrCredentials() {
        String report = BetaInfo.report("0.25.9-connect-beta",35,"143.0.7499.34",true,true,Household.Problem.OFFLINE);
        assertTrue(report.contains("Signed in: yes"));
        assertTrue(report.contains("Last result: offline"));
        assertTrue(report.contains("Web view: 143.0.7499.34"));
        assertFalse(report.contains("https://"));
        assertTrue(BetaInfo.report("0.25.9-connect-beta",35,"https://private.example",false,false,Household.Problem.NONE).contains("Web view: unknown (too old"));
        try { BetaInfo.report("https://private.example",35,"",true,true,Household.Problem.NONE); fail("Unexpected metadata"); }
        catch (IllegalArgumentException expected) {}
    }
    @Test public void feedbackHasFixedPublicDestination() {
        assertEquals("https://github.com/checkner89/alltagshub/issues/new?template=beta-feedback.yml",BetaInfo.feedback().toASCIIString());
    }
}
