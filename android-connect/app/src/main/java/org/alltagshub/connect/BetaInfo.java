package org.alltagshub.connect;

import java.net.URI;

/** Diagnostics contain only fixed app metadata, never a server or account identifier. */
public final class BetaInfo {
    private BetaInfo() {}
    public static String report(String version, int sdk, boolean addressValid) {
        if (version == null || !version.matches("[0-9]+\\.[0-9]+\\.[0-9]+(?:-connect-beta)?")
                || sdk < 26 || sdk > 1000) throw new IllegalArgumentException("Invalid build metadata");
        return "Alltagshub Connect " + version + "\nAndroid API: " + sdk
            + "\nMode: HA browser-owned full panel\nHTTPS origin syntax: " + (addressValid ? "valid" : "not validated")
            + "\nServer reachability: not tested\nNative authentication: disabled";
    }
    public static URI feedback() {
        return URI.create("https://github.com/checkner89/haushalt-planer/issues/new?template=beta-feedback.yml");
    }
}
