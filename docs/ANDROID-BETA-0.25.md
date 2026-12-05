# Alltagshub Connect 0.25.9 – Android closed-beta candidate

## Deutsch – Testumfang

Dies ist ein **HA-verbundener Android-Verbindungsassistent**, keine native Haushalts-App und keine vollständig eigenständige Standalone-Version. Die Anmeldung und eigentliche Haushaltsoberfläche bleiben in der externen, vom Tester ausgewählten vertrauenswürdigen App. Home Assistant und die Alltagshub-Integration müssen bereits vorhanden sein.

### Installation nach bestandener CI

1. Im GitHub-Pull-Request den erfolgreichen Workflow **Android connected beta checks** öffnen.
2. Das Artefakt `android-connect-beta-0.25.9-debug` herunterladen und entpacken. Nur die App-APK installieren, nicht die Instrumentationstest-APK.
3. SHA-256-Prüfsumme der App-APK mit `SHA256SUMS.txt` vergleichen. Der Workflow verifiziert zusätzlich die Debug-Signatur.
4. Ausschließlich auf einem autorisierten Testgerät installieren (Android 8/API 26 oder neuer). Die Android-Freigabe für Installationen außerhalb des Play Stores nur vorübergehend für die gewählte Quelle erlauben.
5. Die Debug-Signatur kann zwischen unabhängigen CI-Builds wechseln. Bei einem Signaturkonflikt muss die alte Test-App vor einer Neuinstallation entfernt werden; keine produktive App deinstallieren.

Das Artefakt ist zeitlich begrenzt und nur nach einem erfolgreichen Build verfügbar. Es gibt keine Play-Store-Veröffentlichung und keinen produktiven Signaturschlüssel.

### Verbindung testen

- App öffnen, eigene HTTPS-Basisadresse ohne Pfad, Zugangsdaten, Query oder Fragment eingeben.
- **Adresse prüfen** wählen. Das prüft nur das Format, nicht DNS, TLS oder Erreichbarkeit.
- **Alltagshub öffnen** wählen, die angezeigte Zieladresse kontrollieren, bestätigen und eine vertrauenswürdige externe App auswählen.
- Die Anmeldung ausschließlich dort durchführen. Keine Passwort- oder Token-Eingabe im Verbindungsassistenten.
- Bei Fehlern zuerst die Erreichbarkeit der HA-Installation und das installierte Alltagshub-Panel im Browser prüfen. HTTP-only-Installationen werden bewusst nicht unterstützt.
- Für Feedback erst den datensparsamen Diagnosebericht kontrollieren, dann optional kopieren und über **Beta-Feedback geben** das öffentliche GitHub-Formular öffnen. Keine privaten Daten, Serveradressen oder Zugangsdaten veröffentlichen. Nichts wird automatisch gesendet.

### Datenschutz und Sicherheit

Keine INTERNET-Berechtigung, kein eingebetteter WebView, kein nativer OAuth-Callback, keine persistente Serveradresse oder Credential-Speicherung, keine automatischen HA-Aufrufe. Eine bereits geprüfte Adresse bleibt bei einem Konfigurationswechsel ausschließlich im Prozessspeicher erhalten; ungeprüfte Eingaben werden verworfen. Der externe Browser kann eine eigene Sitzung und Verlauf führen. Logout dort durchführen. Die Diagnose enthält nur Build-Version, Android-API-Level, lokalen Adressprüfstatus und die expliziten Funktionsgrenzen. Native OAuth- und Keystore-Prototypen werden nicht an produktive Anmeldung angeschlossen.

## English – test scope and installation

This is a **Home Assistant-connected Android connection guide**, not a native household interface or a standalone product. Home Assistant and the Alltagshub integration are required. The selected trusted external app handles login and renders the existing panel.

After the successful **Android connected beta checks** workflow, download and extract the `android-connect-beta-0.25.9-debug` artifact. Verify the app APK against `SHA256SUMS.txt`; CI also verifies the APK's debug signature. Install only the app APK, not the instrumentation APK, on an authorized Android 8/API 26+ test device. Enable installation from the chosen external source temporarily. A debug signing key may differ between builds; remove an older test-only app if a signature conflict occurs. Do not remove a production app. Artifacts expire; no Play Store release or production key is provided.

Enter the HTTPS origin, check its syntax, review and confirm the destination, and choose a trusted external application. Address validation does not establish DNS, TLS validity or server reachability. Sign in only in the external app. HTTP-only servers are unsupported. For feedback, review the redacted report before optionally copying it and opening the public GitHub form. Never publish host addresses, credentials or private household data. Nothing is submitted automatically.

No INTERNET permission, embedded WebView, native OAuth callback, persistent origin, stored credentials or automatic HA API request. A validated origin survives configuration changes in process memory only; unchecked input does not. Browser sessions and history belong to the external app; log out there. Diagnostics contain only build version, Android API level, validation status and capability boundaries. The experimental OAuth and Keystore classes are not enabled for real sign-in.

## Acceptance matrix / Abnahme

| Gate | Candidate evidence |
| --- | --- |
| 0.24.9 prior Quality/Marketplace/Android | Passed: 47495989544 / 47495989432 / 47495989491 |
| 0.25.9 full HA regression, Chromium/WebKit, screenshots | CI required |
| 0.25.9 Marketplace validation | CI required |
| Android JVM tests, debug APK assembly and signature/checksum | CI required |
| Actual API 35 emulator instrumentation, including Keystore fixture | CI required; no physical-device claim |
| Real Android device, portrait/landscape, external browser handoff, invalid origin, feedback cancellation, dark/light and font scaling | Manual verification required |
| Real iPhone HA UI rotation and all outstanding security/profile gates from 0.21–0.24 | Manual verification required |
| Production standalone identity, storage encryption, sync, native login and durable beta signing/distribution | Separate unresolved work; not claimed |

For manual testing use a synthetic HA account. Review the external target before login, check permission boundaries, confirm no unexpected writes, and verify that closing feedback without confirmation submits nothing. A syntactically valid address is not proof of connectivity. Do not merge to main, create a stable tag, publish to Marketplace or restart HA until applicable cumulative acceptance gates are satisfied. Android beta distribution is separate from the HA release. Version 1.0 is excluded.
