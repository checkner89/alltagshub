# 0.27.x – Connection safety, offline feasibility and release readiness

Version-aligned 0.27.9 development candidate. This branch is not a stable release. The version identifies the tested scope, not completion of native login or standalone sync. Fresh CI and physical device acceptance remain mandatory.

| Milestone | Implemented scope | Remaining acceptance |
|---|---|---|
| 0.27.0 | Gradle dependency resolution retry limited to rate limiting, prebuild before emulator boot | Full CI; no retry of failed instrumentation assertions |
| 0.27.1 | Cancellable single-use OAuth attempt, terminal expiry/clock rollback, malformed callback checks | Native sign-in remains disabled; verified HTTPS App Link/domain, production signing, actual HA OAuth/PKCE compatibility, security review |
| 0.27.2 | Connection session generation and redacted transport errors | Actual authenticated transport, account-bound secure credential lifecycle |
| 0.27.3 | Same-account reconnect requires new handshake when transport supplies a generation, stale results rejected | Wire an authenticated transport that increments generation on every reconnect; device and HA acceptance |
| 0.27.4 | One in-memory shopping-add draft in standalone prototype, based on previously read revision | No native UI, durable encrypted queue or offline HA cache |
| 0.27.5 | Explicit fresh server review, conflict/rebase confirmation, no replay after uncertain acknowledgement | Live synchronization, per-account persistence and user-visible reconciliation |
| 0.27.6 | Preserve existing local reminder until replacement is registered and persisted | Test real device, permission changes and scheduling failure; no HA background push |
| 0.27.7 | Bind Android launcher confirmation to exact selected origin/module | 19 existing browser-owned HA routes remain; native feature parity not implemented |
| 0.27.8 | Retain only syntactically valid unchecked address during configuration change; launch still requires validation | Android rotation, accessibility and performance acceptance |
| 0.27.9 | Bounded SDK archive/network retry, diagnostics, additional regression tests | All CI, physical devices, migration, restoration, security and documented release acceptance |

## DE – Grenzen

Keine native HA-Anmeldung, kein Standalone-Produktionsmodus, keine automatischen Hintergrundanfragen, kein Remote-Push. Der Offline-Einkaufsentwurf ist eine reine In-Memory-Vorstufe für einen einzelnen Artikel. Die Übernahme erfordert eine frische Revision und ausdrückliche Bestätigung; nach unklarem Serverergebnis bleibt nur manuelle Prüfung/Verwerfen. Nicht auf ein anderes Konto übertragen. Bei Sitzungsende wird der Entwurf entfernt.

Die bestehende HA-Oberfläche bleibt in browsergeführten Custom Tabs nutzbar. Es gibt keine zusätzliche Internetberechtigung, keine Login-WebView und keinen neuen öffentlichen Callback. Keine Installation oder automatischer HA-Neustart.

## Release gate

- First stabilize and publish the exact 0.26.9 candidate separately after full CI. An emulator lifecycle failure in NativeWorkspaceTest prompted a minimal fix preserving the Activity component while removing the consumed draft extra; verify by running instrumentation, not by assuming success.
- For 0.27.x, keep all current QA gates and verify the documented limited feature scope, synchronized manifests/imports, bilingual docs and release notes before publication.
- Verify Android debug APK, instrumentation, Chromium/WebKit, HA quality, HACS/Hassfest and real devices. Do not equate synthetic tests with real-device acceptance.
- Publish through the tested main workflow and refresh Marketplace metadata only after a stable release. Do not install or restart the user's HA.
- No 1.0 until beta acceptance.
