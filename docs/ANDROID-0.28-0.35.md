# Android 0.28–0.35 – development acceptance / Entwicklungsabnahme

**Development branch only. No HA release, Marketplace refresh, installation, restart, production signing or Play submission.** Base: HA 0.27.9 (iPhone layout candidate, all previous automated checks green); Android development version 0.35.0-connect-beta.

| Milestone | Code added | Remaining release blockers |
|---|---|---|
| 0.28 | S256 PKCE, single-use exchange description, token refresh/revocation forms and independent refresh ticket, memory-only lifecycle | Verified HTTPS App Link/client identity, real TLS exchange, account identification, persistent token vault integration, authenticated WSS transport and actual HA acceptance |
| 0.29 | Localized native directory of 19 routes in six groups, exact origin/route confirmation | Native direct data UI and authorized command adapter for all modules; browser panel remains actual HA UI |
| 0.30 | Local shopping list with add/check/remove/share, explicit screen-lock gated encrypted save/load, rotation retention | Account-bound cache, durable authenticated mutation queue, revision and conflict handling with live HA; no automatic sync |
| 0.31 | CameraX live barcode/QR decoding in foreground, existing still-image fallback, calendar draft with explicit system editor handoff | Physical camera/permission acceptance, structured native recipe imports (PDF/Mela/OCR), actual calendar integration/sync |
| 0.32 | Public route shortcuts via Android launcher, notification channel settings, existing local reminder/widgets | Remote push, authenticated background refresh, reboot scheduling and data-bearing widgets |
| 0.33 | Password-protected portable shopping-only backup AES-GCM/PBKDF2, explicit restore, device-local deletion | Real HA multi-account login/permission parity, migration and encrypted HA-domain backups, privacy review |
| 0.34 | Native Material 3 buttons and day/night theme, max-width/insets adaptive forms, local shopping instrumentation | Full application UX, accessibility/TalkBack, physical devices, performance and tablet acceptance |
| 0.35 | SDK/target 36, independent Android build version, debug signature/checksum and unsigned release AAB check | Final package identity, signing, verified domain, Play console, internal/closed testing, listing/privacy and approval |

## Local safety and data

Camera permission is requested only when invoking scanning/capture. Live frames stay on the device and are never saved. The decoded result is text, never an executed URL. Calendar handoff shares only the explicitly entered title/time with the calendar editor; no calendar permissions. Local shopping and scratchpad files use separate Android Keystore keys, device credential gating and no-backup storage. Portable backup is local-shopping-only and uses unique random salt/IV, AES-GCM authenticated header, PBKDF2-HMAC-SHA256 with 600000 rounds and 12–128 character password. No automatic transfer to HA, automatic cloud storage or telemetry. The file provider chosen by the user may sync the encrypted backup. Password recovery is not available. No production OAuth callback or INTERNET permission exists. Native login remains off.

## Tests / Tests

Synthetic JVM tests: PKCE verifier/challenge, single-use callback, refresh and logout generations, route directory, shopping serialization and limits, plane stride handling, encrypted backup roundtrip/wrong password/tamper, adaptive layout. Android instrumentation: local shopping rotation and no implicit persistence, previous native workspace and onboarding regressions. Run on emulator API 36 and physical devices; check camera denial, no-camera device, rotation, offline, talkback, large fonts, secure lock, backup cancellation/wrong password, explicit restore and delete. Inspect manifest and dependency list for unexpected permissions. Review unsigned bundle, signing configuration, version compatibility and Play data safety declarations before any release.

## User-owned release inputs

Final package name, controlled HTTPS domain and Android App Link association to signing certificate, secure signing key ownership, Google Play developer verification, real devices and beta testers. No dummy values or secrets in source control.

References: [HA authentication](https://contributors.home-assistant.io/core/internals/auth-api/), [Android 16 SDK](https://developer.android.com/about/versions/16/setup-sdk), [Google Play target API policy](https://support.google.com/googleplay/android-developer/answer/11926878), [CameraX analysis](https://developer.android.com/media/camera/camerax/analyze).
