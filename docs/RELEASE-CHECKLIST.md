# Alltagshub 0.11.27 – Abnahme vor 1.0.0

Entwicklungsstand 0.11.27 auf Basis von 0.11.26; bis zur Freigabe bleibt 0.11.26 stabil. Automatische Tests und manuelle Prüfungen sind getrennt zu dokumentieren; ein grüner CI-Lauf ersetzt keine Live-Abnahme.

## Automatische Abnahme auf finalem Commit

- [ ] Python-Backend, Unit-Tests, Berechtigungsmatrix, Altbackup-/Migrationstests und Benchmark.
- [ ] JavaScript-Tests einschließlich exakter Mengenanzeige, paralleler Medienabfragen, verschlüsseltem Export/Import, falschem Passwort, manipuliertem Ciphertext und Altformat.
- [ ] Chromium: DE/EN, hell/dunkel, 320–1440 px, Menü, Einkauf, Importdialog, KI, Familienprofile, verschlüsselte Sicherung, Entwürfe und Rollen.
- [ ] WebKit: gezielte Experience- und Produktablauf-Regressionen; kein Ersatz für die native HA-iOS-App.
- [ ] HACS-/Marketplace-Validierung; Screenshot-Artefakte, gleiche DE/EN-Screenshot-Sets und Dokumentation.

- [ ] Spacing-Regression: reale Checkbox-/Text-Geometrie, Hilfetextabstände und Überlauf in Geräteeinstellungen bei 320/390/430/768/1280 px, DE/EN, hell/dunkel; repräsentative Live- und Demo-Ansichten. WebKit gezielt mitprüfen.

## P0 – manuelle Freigabe

- [ ] Echtes iPhone in HA-App: Safe Areas, Tastatur, Mehr-Menü, Rücknavigation, Scrollen, Ein- und Ausblenden der unteren Leiste, Importdialog, keine unbeabsichtigte Bedienung des Hintergrunds.
- [ ] Tablet und Desktop: Schriftgrößen, Themes, Kiosk mit nicht administrativem HA-Konto, keine privaten Daten im eingeschränkten Modus.
- [ ] Gesicherte HA-Testinstallation: Upgrade 0.11.11 → 0.11.26, Aufgaben, Kalender, Rezepte und Bilder, Einkauf, Vorräte, Familien-/Finanzprofile unverändert. Neustart nur durch Betreiber.
- [ ] Test-Backup mit fiktiven privaten Familien- und Finanzdaten: verschlüsseltes JSON exportieren, falsches Passwort ablehnen, korrektes Passwort importieren, neuer privater Bereich ohne alte Freigaben; normales JSON und gemeinsame ZIP weiterhin importieren. Wiederherstellung aus nativem HA-Backup erproben.
- [ ] Reale Mehrbenutzer-/Kiosk-Berechtigungen, Sessionwechsel, Datentrennung und KI-Testanfrage mit Zustimmung.
- [ ] Reale Ladezeit mit großer Rezeptbibliothek und wiederholtem Öffnen messen. Keine behaupteten Laufzeitverbesserungen ohne Messung.
- [ ] Screenshot-Auswahl visuell abnehmen und Versionen/Release-Beschreibung prüfen.

## Grenzen

Optionale verschlüsselte private JSON-Sicherung benötigt einen sicheren Browserkontext und ein separates Passwort; keine Wiederherstellung verlorener Passwörter. Haushalts-ZIP, normale JSON/CSV-Exporte und HA-Datenbank sind nicht durch diese Funktion verschlüsselt. Keine neue Server-Speichermigration. Offline-Hinweise statt persistenter Schreibwarteschlange. KI bleibt opt-in und erhält nur ausdrücklich bestätigte Eingaben. Kein automatischer HA-Neustart.

## Release

Patchrelease 0.11.27 erst nach erfolgreichen Prüfungen und Freigabe über die bestehende Release-Pipeline veröffentlichen. 1.0.0 bleibt separate finale Produktabnahme. Marketplace-Eintrag, Download und ggf. Installation getrennt verifizieren.
