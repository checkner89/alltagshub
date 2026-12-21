# Android 0.86.0 – design evolution candidate / Design-Entwicklungskandidat

Development candidate. The Android and bundled HA integration candidate share version 0.86.0. This branch incorporates the 0.35.0 Android development snapshot and retains the native Material 3 light/dark Sage palette; the connected web interface uses the new Designstudio palettes. The development branch contains PKCE S256 request contracts, refresh-generation isolation, a native module directory opening existing HA Custom Tabs, an independent local encrypted shopping scratchpad and password-protected portable shopping backup, a foreground CameraX scanner, explicit calendar-editor handoff, home-screen route shortcuts, notification settings, a local deletion control and adaptive Material 3 forms. Native HA OAuth transport, account-scoped durable sync, HA-native module screens and remote notifications are not enabled. Physical device and security acceptance remain required.

Nicht veröffentlicht. Keine produktive native Anmeldung, kein automatischer HA-Abgleich, kein Remote-Push, keine vollständige Standalone-App. Die lokale Einkaufsliste ist ausdrücklich vom HA-Konto getrennt. Nur lokale Entwürfe werden gesichert und gelöscht; exportierte Dateien und HA-Daten bleiben unverändert.

Build: JDK 17, AGP 8.9.2, Gradle 8.11.1, SDK 36 (minSdk 26). CI builds debug APK, tests and an unsigned AAB without uploading it to any store. The prototype package ID is retained until owner approval of the final identity and signing setup.

See [0.28–0.35 development and acceptance](../docs/ANDROID-0.28-0.35.md).

# Android Connect – connection safety candidate 0.27.9

The existing HA panel continues in a browser-owned Custom Tab. New native device tools provide barcode/QR still-image decoding, local draft text import/export, Android text sharing, optional device-credential-gated encrypted draft storage, local reminders and public widget shortcuts. No native HA OAuth or authenticated background sync/remote push; no automatic HA writes from local drafts. See [bilingual native tool guide and acceptance](../docs/ANDROID-NATIVE-0.26.md).

0.26.0 Android emulator and APK build passed. The new candidate must pass its own CI and physical device checks.

## Historical full-panel guide


Android Connect opens the complete existing Home Assistant Alltagshub panel in a browser-owned Custom Tab. Its 19 shortcuts are optional navigation requests; enabled modules and authorization are decided by the existing authenticated server and panel. No native credential handling, WebView or independent household data store. See [full Android scope and acceptance guide](../docs/ANDROID-FULL-PANEL-0.25.10.md).

The previous signed debug APK build passed, but the emulator did not boot. The new candidate must pass both CI and physical device checks before distribution.

## Historical 0.25.9 guide


The current candidate is a native connection guide, not a native household app. It validates HTTPS origin syntax and opens the existing panel in a trusted external app only after confirmation. It has no INTERNET permission, native login, WebView, persistent address or token storage. See [bilingual beta installation and acceptance guide](../docs/ANDROID-BETA-0.25.md).

Build using JDK 17, Android SDK 35 and Gradle 8.11.1:

```sh
gradle -p android-connect testDebugUnitTest assembleDebug assembleDebugAndroidTest
gradle -p android-connect connectedDebugAndroidTest # configured test device/emulator
```

The Android CI is configured to verify the debug APK signature, publish a checksum artifact, and run emulator instrumentation on API 35. This does not constitute a real-device acceptance result or production signing. No automatic release.

## Historical feasibility work


A separate native Android launcher for testing the route into an existing Alltagshub HA panel. It asks for an HTTPS origin, validates it, displays the destination, and opens it with the Android system chooser. It does not collect credentials, persist the endpoint, request INTERNET permission, embed a WebView, or create a new Home Assistant API session. Local HTTP-only deployments are deliberately not supported in this prototype.

Build with JDK 17, Android SDK 35, Gradle 8.11.1:
```sh
gradle -p android-connect testDebugUnitTest assembleDebug assembleDebugAndroidTest
```
The debug APK is **not** a production app or a Play Store release. The native OAuth session, secure token lifecycle, adapter-backed HA requests, native notifications/file handling and native UI are still separate acceptance gates. Existing HA integration remains required. Never embed credentials or an insecure TLS exception. No token, endpoint or private record is written to app storage. Test with synthetic accounts first. System-browser/HA app session and remote connectivity are handled by that external application, not this prototype.

DE: Der Prototyp prüft ausschließlich den Verbindungsweg zur vorhandenen HA-Integration. Die eigentliche native Android Connect Alpha und die Standalone-Version bleiben offen.

0.15.5: The shared pure-Java endpoint contract canonicalizes HTTPS origins (including default port 443), derives the panel and future WSS API paths, and has JVM regression tests. No WebSocket connection, credential storage, OAuth or native data session is enabled by this change.

## 0.16.9 platform-readiness prototype

The launcher retains its external-browser-only flow. The source now includes pure OAuth attempt validation, an isolated Android Keystore AES-GCM envelope, shared web assets verified by the build and device discovery/picker contracts. None of these experiments is wired to native authentication or the household UI. Android CI builds debug and instrumentation APKs and executes JVM tests; it does not execute the instrumented Keystore test. On a synthetic test device run `gradle -p android-connect connectedDebugAndroidTest` after installing the SDK and configuring the device. Never use real credentials. See [security gates](../docs/CONNECT-SECURITY.md) and [device capability boundaries](../docs/CONNECT-DEVICE-CAPABILITIES.md).


**0.27.9 – Connection and release reliability (development candidate):** Improved session isolation and reconnection, explicit conflict review for one in-memory shopping draft in the standalone prototype, more robust local Android reminders and rotation handling. Native HA sign-in, persistent offline sync and remote push are not enabled. Physical device acceptance remains open. [Development scope](../docs/ROADMAP-0.27.md).

0.42.9 uses the connected Home Assistant browser interface for intelligent planning and optional AI daily briefing. No new native OAuth, standalone sync, remote push or store distribution. Native build and real-device acceptance are required.

0.43.9 exposes recurring reminders and smart notification controls through the connected HA browser UI. Companion App push remains HA-configured; no new native background delivery, login or store release. Device and build acceptance required.

0.44.9 adds regional school/public calendars and household insights via the connected HA browser interface. No new native synchronization or store distribution. Native build, live provider and physical-device acceptance remain required.

0.45.9 exposes family life, trips, packing checklists and private recurring profile events through the connected HA browser UI. No new native synchronization or store distribution. Native build and physical-device acceptance remain required.

0.46.0 adds the connected HA timetable school holiday pause view. No native calendar modification or reminder cancellation, no store publication.


0.46.9 uses the connected HA interface for timetable, personal absence, presence-gated reminder, vacation-mode and travel checklist changes. No independent native implementation or store release. Device and CI acceptance pending.

0.77.0 brings page customization on every page, own pages and playful seasonal themes. 0.76.0 adds automated accessibility checks. 0.68.0 fixes audit findings. 0.67.0 adds category rules for bank imports. 0.66.0 adds weather, collection, budget and note widgets. 0.65.0 adds calendar filters and list views. 0.64.0 hardens the wall display. 0.63.0 adds the customizable start page. 0.62.1 joins the brand and the desktop sidebar. 0.62.0 redesigns the meal plan, unifies dates and adds bank statement import. 0.61.0 fixes findings from a live browser audit. 0.60.0 adds offline shopping, a shopping budget, pets, picture routines, counter-based maintenance, automation recipes and HA diagnostics. 0.59.0 works through the product audit. 0.58.1 fixes audit findings in the web interface. 0.58.0 brings design rules and colourful child views in the connected web interface. 0.57.0 adds AI meal ideas with your own recipes, seasons and images. 0.56.1 fixes mobile layout details and Polish count words. 0.56.0 adds Polish, Danish, Spanish, Italian and Swedish, Assist and push in all languages and a support section. 0.55.0 adds French and Dutch and a new phone tab bar. 0.54.0 adds the wall display, voice questions and imports. 0.53.2 installs from the release zip. 0.53.1 refreshes the README and ships a zip release asset. 0.53.0 adds a four-step setup assistant in the connected web interface. 0.52.0 saves calendar selection per account, simplifies Today appointments and the meal plan and removes more helper text in the connected web interface. 0.51.1 moves waste collection settings into Settings and tidies the calendar header. 0.51.0 redesigns the calendar, adds household-wide school breaks and public holidays and removes explanatory text in the connected web interface. 0.50.0 adds a richer demo and moves Today settings into one place in the connected web interface. 0.49.1 removed duplicate Today cards. No new native feature or store release.

0.47.20 updated the connected shopping interface with touch-safe suggestion selection and a quantity stepper. No new native feature or store release.
