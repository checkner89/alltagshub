# Android-Gerätefunktionen / Android device tools — 0.26.9

## Deutsch

Android Connect verwendet weiterhin die vollständige vorhandene Home-Assistant-Oberfläche über Custom Tabs. Die neuen nativen Gerätefunktionen sind davon getrennt. Sie funktionieren lokal und übermitteln keine Daten automatisch an Home Assistant oder externe Dienste.

### Verwendung

1. Im Verbindungsassistenten **Gerätefunktionen öffnen** wählen.
2. **Code fotografieren** öffnet die systemseitige Kamera. **Code aus Bild lesen** öffnet die Dateiauswahl. Der QR-/Barcode wird lokal aus dem Standbild gelesen (max. 16 MiB, beschränkte Bildauflösung). Ergebnis prüfen und bei Bedarf an den Textentwurf anhängen. Keine automatische Produktabfrage oder URL-Ausführung. Bei schlecht lesbarem Code neues Bild aufnehmen. Temporäre Kameradateien werden nach Verarbeitung gelöscht; verwaiste Dateien werden bei einem späteren Start nach 24 Stunden aufgeräumt.
3. Über **Textdatei importieren** UTF-8-Text, Markdown oder JSON wählen (max. 64 KiB); die Datei bleibt ein Textentwurf, nicht ein strukturierter HA-Import. Vorschau prüfen. Export erzeugt eine unverschlüsselte Textdatei über Androids Dateiauswahl. Speicheranbieter und Ziel bewusst wählen.
4. Über Androids Teilen-Menü **In Alltagshub übernehmen** wählen. Nur text/plain und Links als Text werden angenommen; keine automatisch geöffneten Links oder Datei-Anhänge. Der Entwurf kann bewusst kopiert oder geteilt werden. Empfänger-App und Zwischenablage können Inhalte außerhalb des Alltagshub-Schutzes behalten.
5. **Verschlüsselt speichern** bzw. **Gespeicherten Entwurf laden** erfordert eine sichere Android-Gerätesperre und deren Bestätigung. Es wird genau ein gerätelokaler Entwurf gespeichert, nicht pro HA-Konto. Die verschlüsselte Datei liegt im No-Backup-Verzeichnis, der AES-GCM-Schlüssel im Android Keystore mit Benutzer-Authentifizierungsanforderung. Löschen entfernt Datei und Schlüssel. Bei Änderung der Gerätesperre, Schlüsselverlust oder App-Deinstallation kann der Entwurf nicht mehr lesbar sein. Keine Passwörter oder HA-Tokens als Entwurf speichern.
6. Eine lokale Erinnerung in etwa 15 Minuten kann explizit eingerichtet werden. Sie enthält keinen Entwurfstext und speichert den Entwurf nicht. Android kann Benachrichtigungen verzögern; nach Neustart oder erzwungenem Stopp neu einrichten. Eine vorhandene Erinnerung nur nach Bestätigung ersetzen.
7. Das Startbildschirm-Widget bietet Aufgaben, Einkauf, Rezepte, Kalender, Essensplan und Familie. Es zeigt keine Haushaltsdaten; es wählt nur den Startbereich im Verbindungsassistenten vor.

### Noch nicht umgesetzt

- Native HA-Anmeldung mit produktivem OAuth-Callback und Token-Verwaltung. Dafür müssen kontrollierte HTTPS-Callback-Domain, verifizierter App-Link, Signaturschlüssel, tatsächliche HA-Kompatibilität und Widerruf geprüft werden. Keine Umgehung durch eingebettete Login-WebView oder Klartext-Token.
- Authentifizierter Hintergrundabgleich, serverseitiger Push und Offline-Änderungswarteschlange. Die lokale Erinnerung ersetzt keine HA-Push-Integration.
- Live-Kamera-Scanner, Produktstammdatenabfrage und automatische HA-Importübergabe. Die vorhandenen HA-Importfunktionen bleiben über die Browseransicht nutzbar.
- Vollständige native Standalone-Haushaltsoberfläche. Keine Play-Store-Veröffentlichung.

## English

Android Connect retains the HA-backed panel in browser-owned Custom Tabs. New independent native tools provide six public home-screen shortcuts, delegated camera still-image capture and offline QR/barcode decoding, SAF text/Markdown/JSON draft import, plaintext text export, explicit text sharing and clipboard transfer, and one optional encrypted device-local draft gated by Android screen lock. The key lives in Android Keystore, the atomic encrypted file in no-backup storage. No HA/account binding; never store passwords or tokens as drafts. Local reminders are approximate, contain no draft text, and require notification permission. No auto-save, automatic HA import, link execution, native HA OAuth, HA background sync, remote push or production distribution. A controlled HTTPS callback, verified App Links, production signing and real HA authentication acceptance remain prerequisites.

## Acceptance

0.26.0 automated checks passed: Quality 47502638732, Marketplace 47502638755, Android APK and emulator 47502638704 (emulator job 145619868683, APK job 145619868882).

For 0.26.9:

- Full Quality, Marketplace, Android JVM, signed APK, SHA-256 and API 35 emulator instrumentation required.
- Synthetic QR/EAN, input size and invalid UTF-8, share intent type and URI rejection, draft rotation/no automatic persistence tests.
- Physical Android: camera permission delegation and URI grant cleanup; selected image/file from different SAF providers; cancel, malformed file and export destination; share preview and manual clipboard transfer; text scaling, light/dark, orientation, widget sizing, no automatic connection.
- Device with secure screen lock: confirm and cancel save/load; validate ciphertext on disk, no backup, app restart, wrong/changed lock, invalidated key, deletion; verify no secrets in logs or widget. Test actual credential-gated Keystore behavior rather than claiming success from the static contract.
- Notification permission denial/revocation, channel blocked, process stop, reboot, approximate delivery and replacing timer. No remote push or sync claim.
- Existing HA module, privacy and cross-device gates still required. No stable publication or HA restart before acceptance. No 1.0.
