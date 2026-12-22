package org.alltagshub.connect;

import java.net.URI;

/** Diagnostics contain only fixed app metadata, never a server or account identifier. */
public final class BetaInfo {
    private BetaInfo() {}
    static String report(String version,int sdk,String webView,boolean webViewReady,boolean signedIn,Household.Problem problem) {
        if (version == null || !version.matches("[0-9]+\\.[0-9]+\\.[0-9]+(?:-connect-beta)?")
                || sdk < 26 || sdk > 1000) throw new IllegalArgumentException("Invalid build metadata");
        String web = webView != null && webView.matches("[0-9.]{1,40}") ? webView : "unknown";
        return "Alltagshub for Android " + version + "\nAndroid API: " + sdk
            + "\nWeb view: " + web + (webViewReady ? "" : " (too old for the full view)")
            + "\nSigned in: " + (signedIn ? "yes" : "no") + "\nLast result: " + problem.name().toLowerCase(java.util.Locale.ROOT);
    }
    public static URI feedback() {
        return URI.create("https://github.com/checkner89/alltagshub/issues/new?template=beta-feedback.yml");
    }
}
