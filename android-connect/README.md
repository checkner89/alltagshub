# Android Connect – connection prototype (not the native alpha)

A separate native Android launcher for testing the route into an existing Alltagshub HA panel. It asks for an HTTPS origin, validates it, displays the destination, and opens it with the Android system chooser. It does not collect credentials, persist the endpoint, request INTERNET permission, embed a WebView, or create a new Home Assistant API session. Local HTTP-only deployments are deliberately not supported in this prototype.

Build with JDK 17, Android SDK 35, Gradle 8.11.1:
```sh
gradle -p android-connect testDebugUnitTest assembleDebug
```
The debug APK is **not** a production app or a Play Store release. The native OAuth session, secure token lifecycle, adapter-backed HA requests, native notifications/file handling and native UI are still separate acceptance gates. Existing HA integration remains required. Never embed credentials or an insecure TLS exception. No token, endpoint or private record is written to app storage. Test with synthetic accounts first. System-browser/HA app session and remote connectivity are handled by that external application, not this prototype.

DE: Der Prototyp prüft ausschließlich den Verbindungsweg zur vorhandenen HA-Integration. Die eigentliche native Android Connect Alpha und die Standalone-Version bleiben offen.

0.15.5: The shared pure-Java endpoint contract canonicalizes HTTPS origins (including default port 443), derives the panel and future WSS API paths, and has JVM regression tests. No WebSocket connection, credential storage, OAuth or native data session is enabled by this change.
