package org.alltagshub.connect;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.Locale;

/** Only an explicit HTTPS HA origin; never accepts credentials, query, fragment or redirect. */
public final class Endpoint {
    private Endpoint() {}
    /** Canonical trusted-origin candidate. This is validation, not authentication. */
    public static URI origin(String input) {
        if (input == null || input.length() > 2048) throw new IllegalArgumentException("Invalid endpoint");
        try {
            URI value = new URI(input.trim());
            String path = value.getRawPath();
            int port = value.getPort();
            if (!"https".equalsIgnoreCase(value.getScheme()) || value.getHost() == null
                || value.getRawUserInfo() != null || value.getRawQuery() != null
                || value.getRawFragment() != null || (path != null && !path.isEmpty() && !"/".equals(path))
                || (port != -1 && (port < 1 || port > 65535))
                || (value.getRawAuthority() != null && value.getRawAuthority().endsWith(":"))) {
                throw new IllegalArgumentException("An HTTPS origin is required");
            }
            return new URI("https", null, value.getHost().toLowerCase(Locale.ROOT), port == 443 ? -1 : port, null, null, null);
        } catch (URISyntaxException ex) { throw new IllegalArgumentException("Invalid endpoint", ex); }
    }
    public static URI panel(String input) {
        return origin(input).resolve("/haushalt_planer");
    }
    // Only public navigation identifiers; no arbitrary URLs or sensitive identifiers.
    public static final java.util.List<String> VIEWS = java.util.Collections.unmodifiableList(java.util.Arrays.asList(
        "dashboard","week","my-tasks","search","family","shopping","pantry","recipes","meals",
        "catalog","projects","maintenance","finance","challenges","rewards","stats","people-view","edit-ai","edit-general"));
    public static URI panel(String input,String view) {
        if (!VIEWS.contains(view)) throw new IllegalArgumentException("Invalid module");
        return origin(input).resolve("/haushalt_planer?alltagshub_view="+view);
    }
    /** Future HA API adapter endpoint. The launcher does not open this socket. */
    public static URI webSocket(String input) {
        URI base = origin(input);
        try {
            return new URI("wss", null, base.getHost(), base.getPort(), "/api/websocket", null, null);
        } catch (URISyntaxException ex) { throw new IllegalArgumentException("Invalid endpoint", ex); }
    }
}
