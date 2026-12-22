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
    /**
     * What people type or paste: without https://, or with the path of the page they had open.
     * An explicit http:// stays an error, because password and household data would travel unprotected.
     */
    static URI typed(String input) {
        String text = input == null ? "" : input.trim();
        if (text.isEmpty() || text.length() > 2048) throw new IllegalArgumentException("Invalid endpoint");
        if (!text.contains("://")) text = "https://" + text;
        int start = text.indexOf("://") + 3, end = text.length();
        for (char stop : new char[]{'/', '?', '#'}) { int at = text.indexOf(stop, start); if (at >= 0) end = Math.min(end, at); }
        return origin(text.substring(0, end));
    }
    // Only public navigation identifiers; no arbitrary URLs or sensitive identifiers.
    public static final java.util.List<String> VIEWS = java.util.Collections.unmodifiableList(java.util.Arrays.asList(
        "dashboard","week","my-tasks","search","family","shopping","pantry","recipes","meals",
        "catalog","projects","maintenance","finance","challenges","rewards","stats","people-view","edit-ai","edit-general"));
    /** Alltagshub's own start page for this app. It comes from the household's server, without Home Assistant's interface. */
    static final String APP = "/api/haushalt_planer/app";
    static URI app(URI server, String view) {
        if (!VIEWS.contains(view)) throw new IllegalArgumentException("Invalid module");
        return origin(server.toASCIIString()).resolve(APP + "?alltagshub_view=" + view);
    }
    /** Only this page may talk to the app. No other page of the server, not even Home Assistant itself. */
    static boolean isApp(URI server, String url) {
        return same(server, url) && APP.equals(URI.create(url).getRawPath());
    }
    /** What may be handed to the browser: other websites, and files of the own server. Never Home Assistant's interface. */
    static boolean outside(URI server, String url) {
        if (!same(server, url)) return true;
        String path = URI.create(url).getRawPath();
        return path != null && !APP.equals(path) && (path.startsWith("/api/") || path.startsWith("/local/") || path.startsWith("/media/"));
    }
    /**
     * Home Assistant accepts a redirect on the same host as the client id without fetching anything.
     * The app is therefore a client of the household's own server, and no third party is involved.
     */
    static URI client(URI server) { return origin(server.toASCIIString()).resolve("/"); }
    /** Never loaded. The sign-in view stops here and reads the one-time code. */
    static URI callback(URI server) { return origin(server.toASCIIString()).resolve("/alltagshub-connect/signed-in"); }
    /** True only for pages of this exact server. */
    static boolean same(URI server, String url) {
        if (server == null || url == null) return false;
        try {
            URI value = new URI(url);
            if (!"https".equalsIgnoreCase(value.getScheme()) || value.getHost() == null || value.getRawUserInfo() != null) return false;
            return origin(server.toASCIIString()).equals(new URI("https", null, value.getHost().toLowerCase(Locale.ROOT),
                value.getPort() == 443 ? -1 : value.getPort(), null, null, null));
        } catch (URISyntaxException | IllegalArgumentException ex) { return false; }
    }
    /** WebSocket API of the household's own Home Assistant. */
    public static URI webSocket(String input) {
        URI base = origin(input);
        try {
            return new URI("wss", null, base.getHost(), base.getPort(), "/api/websocket", null, null);
        } catch (URISyntaxException ex) { throw new IllegalArgumentException("Invalid endpoint", ex); }
    }
}
