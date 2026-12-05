# Android full-panel candidate – 0.25.10

## DE: Funktionsumfang

Android Connect startet nicht mehr nur über einen externen App-Auswahldialog. Es öffnet das vollständige Alltagshub-Panel in einem browserverwalteten Android Custom Tab mit sichtbarer Zieladresse. Die Fachlogik, Daten, Anmeldung, Haushaltskonten und Freigaben bleiben in der vorhandenen Home-Assistant-Installation. Es werden keine Android-Kopien der Haushaltsdaten angelegt. Android und HA nutzen damit dieselbe Oberfläche und dieselben serverseitigen Module.

### Modulabdeckung (19 Startbereiche)

| Startbereich | Route | Funktionsumfang der gemeinsamen Oberfläche |
| --- | --- | --- |
| Startseite | dashboard | Persönliche Übersicht und Wochenfortschritt |
| Kalender | week | Wochenplanung, Aufgaben, vorhandene Kalenderanbindung |
| Meine Aufgaben | my-tasks | Eigene Aufgaben und Status |
| Suche | search | Haushaltsweite berechtigte Suche |
| Familienorganisation | family | Freigegebene Familienprofile, Termine, Familienaufgaben |
| Einkaufsliste | shopping | Einkauf, Einkaufsmodus und vorhandene Listen |
| Vorräte | pantry | Bestand und Mengen |
| Rezepte | recipes | Sammlung, Suche, Favoriten, Kochansicht und Import |
| Essensplan | meals | Speiseplan, Portionen, Vorrats- und Einkaufsbedarf |
| Haushaltsaufgaben | catalog | Aufgabenverwaltung, Räume und Planung |
| Projekte | projects | Haushaltsprojekte |
| Hauswartung | maintenance | Wartungsplanung |
| Finanzen | finance | Berechtigte Haushaltsfinanzen |
| Challenges | challenges | Gemeinsame Ziele |
| Belohnungen | rewards | Persönliche Belohnungen |
| Statistiken | stats | Auswertungen |
| Haushaltsmitglieder | people-view | Personenübersicht |
| KI & Integrationen | edit-ai | Autorisierte KI- und Integrationskonfiguration |
| Einstellungen | edit-general | Berechtigte Verwaltung und weitere Unterbereiche |

Die Startbereiche sind Navigation, keine zusätzliche Berechtigung. Der Server entscheidet weiterhin über die tatsächlich freigeschalteten Module, private Profile, administrative Aktionen und HA-Entitäten. Die Liste im Android-Verbindungsassistenten ist keine Zusicherung, dass ein einzelnes Konto Zugriff hat. Nach erfolgreicher Anmeldung wird ein zulässiger Startbereich einmalig über die normale Panel-Navigation aufgerufen. Ungültige, doppelte, deaktivierte oder nicht autorisierte Routen werden ignoriert. Wenn HA die Startadresse bei der Anmeldung nicht beibehält, kann der gewünschte Bereich anschließend in der Panel-Navigation geöffnet werden.

### Sicherheit und Grenzen

- Nur vom Tester eingegebene HTTPS-Basisadresse ohne Zugangsdaten, Pfad, Query oder Fragment; explizite Zielbestätigung. Keine eigene Internet-Berechtigung, kein eingebetteter WebView, kein nativer OAuth-Callback, keine persistente Serveradresse oder Credential-Speicherung im Launcher.
- Die Anmeldung verbleibt im Browser. Dort können Sitzungsdaten und Verlauf gespeichert werden; dort auch abmelden. Browser-Zieladresse bleibt sichtbar. Ohne geeigneten Custom-Tab-Provider kann der Nutzer ausdrücklich die externe App-Auswahl bestätigen.
- Sensoren, Kalender, KI, Benachrichtigungen und andere HA-Integrationen benötigen die vorhandene serverseitige Konfiguration und Berechtigung.
- Import/Export, Downloads, Kamera-/Dateiauswahl, Wake Lock und Systemintegration sind browser- bzw. geräteabhängig und müssen real geprüft werden. Keine native Android-Push-, Sensor- oder Hintergrund-Synchronisationsgarantie. Keine Standalone-App ohne HA.
- Der 0.25.9-APK-Build und die Debug-Signaturprüfung waren erfolgreich, jedoch startete der Emulator nicht. 0.25.10 erweitert die Emulator-Startdiagnose; der neue Testlauf entscheidet über die Freigabe. Nicht auf produktiven Geräten einsetzen, bevor die Abnahme erfolgreich ist.

## EN: Scope

Android Connect opens the complete existing Home Assistant Alltagshub panel inside a browser-owned Custom Tab. All 19 existing navigation areas have optional launch shortcuts. Household data, authentication, server logic, permissions and private profiles stay with the existing HA installation. The Android shortcut is not a permission grant; disabled/restricted routes are ignored and the normal navigation action is invoked only after authorized snapshot loading. If HA login drops the URL query, use the normal panel navigation. There is no native standalone household UI, native OAuth, independent storage or offline synchronization. File selection, download, camera, wake lock, notifications and other device integrations depend on browser/HA capabilities and require actual device verification.

## Acceptance checklist / Abnahme

| Gate | Evidence/status |
| --- | --- |
| Prior HA quality and Marketplace validation | 0.25.9 passed |
| Prior debug APK assembly and signature | 0.25.9 passed |
| Prior emulator boot | Failed: no emulator detected; retry diagnostics added |
| 0.25.10 full regression and bilingual route tests | Pending CI |
| 0.25.10 Android build, signature and emulator | Pending CI |
| Real Android browser and HA authenticated account | Pending physical device |
| Full module workflow testing | Pending: all 19 routes, disabled module, member/admin/child, private profiles, edit/save, import/export, AI confirmation, calendar update, portrait/landscape, external fallback |
| Native-only Android integrations | Not implemented or verified |
| Stable Marketplace and beta distribution | Not released |

After successful CI, use the Android connected beta checks artifact, verify SHA-256 and debug signature, install only the app APK on an authorized test device. Follow the [0.25.9 installation procedure](ANDROID-BETA-0.25.md) with the new artifact name `android-connect-beta-0.25.10-debug`. Test with synthetic accounts first. No Home Assistant restart or stable publication in this candidate. No 1.0.
