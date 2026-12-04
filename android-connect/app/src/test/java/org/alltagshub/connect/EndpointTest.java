package org.alltagshub.connect;
import org.junit.Test;
import static org.junit.Assert.*;
public class EndpointTest {
    @Test public void acceptsOnlyHttpsOrigin() {
        assertEquals("https://example.org/haushalt_planer", Endpoint.panel(" https://example.org/ ").toASCIIString());
        assertEquals("https://example.org:8123/haushalt_planer",Endpoint.panel("https://example.org:8123").toASCIIString());
        assertEquals("https://[::1]:8123/haushalt_planer",Endpoint.panel("https://[::1]:8123").toASCIIString());
    }
    @Test public void canonicalOriginAndTransportPaths() {
        assertEquals("https://example.org", Endpoint.origin("https://EXAMPLE.ORG:443/").toASCIIString());
        assertEquals("wss://example.org/api/websocket", Endpoint.webSocket("https://EXAMPLE.ORG:443").toASCIIString());
        assertEquals("wss://[::1]:8123/api/websocket", Endpoint.webSocket("https://[::1]:8123").toASCIIString());
        assertEquals("https://example.org:8123/haushalt_planer", Endpoint.panel("https://example.org:8123").toASCIIString());
    }
    @Test public void rejectsCredentialsAndUnsafeSchemes() {
        for (String value : new String[]{null,"","http://example.org","javascript:alert(1)","https://user:pass@example.org","https://example.org?token=x","https://example.org#x","https://example.org/path","https://example.org:99999","https://example.org:","https://example.org\\evil","https://example.org\n.invalid","https:///haushalt_planer"}) {
            try { Endpoint.panel(value); fail("Unexpected accepted endpoint"); }
            catch (IllegalArgumentException expected) {}
            try { Endpoint.webSocket(value); fail("Unexpected accepted WebSocket endpoint"); }
            catch (IllegalArgumentException expected) {}
        }
    }
}
