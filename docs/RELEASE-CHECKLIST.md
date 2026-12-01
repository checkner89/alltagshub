# Alltagshub 0.11.11 – Release-Abnahme

0.11.11 ist das Sammelrelease; Zwischenversionen werden nicht veröffentlicht. Die Release-Pipeline veröffentlicht erst nach erfolgreichen automatisierten Prüfungen. Manuelle Abnahmepunkte werden separat dokumentiert.

## Automatische Abnahme
- [ ] Python-Backend, Unit-Tests, Berechtigungsmatrix, Bestandsdatenmigration und Benchmark auf dem finalen Commit erfolgreich.
- [ ] Chromium: kurze/schmale Viewports, DE/EN, hell/dunkel, Navigation, KI-Einrichtung, Einkaufsentwurf, Rezeptfilter und Familienprofile.
- [ ] WebKit: dieselben gezielten Experience-Regressionen. WebKit unter Linux ist kein vollständiger Ersatz für die Home-Assistant-iOS-App.
- [ ] HACS-/Marketplace-Validierung; Screenshot-Artefakte und Dokumentation geprüft.

## Manuelle Freigabe vor 0.11.11
- [ ] Auf echtem iPhone in HA-App: Mehr-Menü hoch/quer, Safe Areas, Scrollen, alle Einträge lesbar, schließen und navigieren; bei geöffnetem Menü keine unbeabsichtigte Bedienung des Hintergrunds.
- [ ] Auf Tablet und Desktop: Skalierung, heller/dunkler Modus und Kiosk mit beschränktem Nutzer.
- [ ] HA-Testinstallation mit gesichertem Datenbestand der letzten stabilen Version: Migration, Neustart durch Betreiber, Aufgaben/Rezepte/Einkauf/Familie unverändert; Rückkehr aus Sicherung erprobt.
- [ ] KI-Entität mit Zustimmung und Testanfrage; keine Haushaltsdaten im Verbindungscheck. Rollen und private Profile prüfen.
- [ ] Screenshots beider Sprachen visuell abnehmen und Versionsangaben/Changelog auf 0.11.11 synchronisieren.

## Grenzen
Küchentimer im geöffneten Kochmodus, keine garantierte Hintergrundbenachrichtigung. Offline-Hinweise statt persistenter Schreibwarteschlange. KI-Standard pro HA-Konto/Browser; keine automatische Übertragung privater Daten. Kein automatischer Neustart der Produktivinstallation.

## Release
Erst nach erfolgreicher Abnahme Pull Request in `main` übernehmen und das einzige Sammelrelease 0.11.11 über die bestehende Release-Pipeline veröffentlichen. Veröffentlichung und Marketplace-Eintrag verifizieren; Installation/Neustart gesondert koordinieren.
