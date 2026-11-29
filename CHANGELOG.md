# Änderungen

## 0.4.1
- Einmalige Aufgaben mit festem Fälligkeitsdatum statt Wiederholung; auch verpasste Fälligkeiten werden nachgeholt und bleiben überfällig.
- Fälligkeit in der Planung ändern, ohne doppelte offene Termine zu erzeugen. Abgeschlossene einmalige Aufgaben werden nicht erneut erzeugt. Backups erhalten den Terminstatus.

## 0.4.0
- Erweiterte Haushaltsorganisation: Aufgabenprioritäten (niedrig, normal, hoch), Prioritätsfilter und Checklisten mit unabhängigem Fortschritt je geplantem Termin.
- Checklisten je Aufgabe mit bis zu 30 eindeutigen Punkten; Änderungen aktualisieren zukünftige offene Termine und behalten noch vorhandene abgehakte Punkte. Abgehakte Checklisten schließen die Gesamtaufgabe nicht automatisch.
- Bestehende automatische Aufgabenverteilung bleibt unverändert; ältere Backups erhalten kompatible Standardwerte.

## 0.3.19
- Nach erfolgreich gespeicherten Einstellungen erscheint ein einheitlicher Erfolgsdialog mit Häkchen und OK. Keine Erfolgsmeldung bei Fehlern oder unveränderten Einstellungen.

## 0.3.18
Kumulatives Release mit den Funktionspaketen 0.3.16–0.3.18.
- Kochmodus mit einzelnen vorhandenen Zubereitungsabsätzen, großen Texten, Zutatencheckliste und optionaler Screen Wake Lock API; Freigabe beim Verlassen.
- Offene Zutaten gesammelt und bestätigt auf die interne Einkaufsliste übernehmen; identische offene Artikel bleiben erhalten.
- Favoriten im Rezeptdetail, Rezepte direkt mit gewählter Portionsmenge einplanen; geplante Portionen beim Öffnen übernehmen.
- Optionale Originalportionen je Mahlzeit bei uneindeutiger Mela-Menge, für Vorratsabgleich und Backup erhalten.
- Drei neue Sensoren (Rezeptanzahl, Mahlzeiten heute, abgelaufene Vorräte) und zwei Binärsensoren (offener Einkauf, abgelaufene Vorräte). Deaktivierte Module liefern keine Werte. Keine neuen Geräteaktionen.

## 0.3.15
- Eigenständige Rezeptdetailansicht mit Bild, Titel, Zeitangaben, Kategorien und kompaktem Aktionsmenü.
- Portionsregler mit Plus/Minus und frei wählbarer Zielmenge; fehlende Ausgangsportionen manuell festlegen, ohne Originalrezept zu verändern.
- Mengenbereiche, Brüche, ungefähre Mengen und Stückzahlen skalieren; Zutaten abhakbar, Zubereitung in Absätzen und Quelle als Link.

## 0.3.14
- Live-Suche in der Aufgabenbibliothek nach Name, Beschreibung und Raum; kombinierbare Raum- und Planungsstatusfilter, Trefferzahl und Zurücksetzen.
- Aufgabenfilter unabhängig vom Kalender; Trefferliste ohne kompletten Neuaufbau aktualisieren, nächste Termine effizient in einem Durchlauf ermitteln.

## 0.3.13
- Einheitliche App-Dialoge in Deutsch und Englisch statt nativer Browser-Popups; passende Hell-/Dunkeldarstellung, Tastaturbedienung und sichere Abbruchoption.
- Sicherheitsbestätigungen RESET und RESTORE bleiben erforderlich; Bestätigung erst bei exakt eingegebenem Text aktiv.
- Versionsangaben und Dokumentation synchronisiert.

## 0.3.12
- Einstellungen: Speichern und Verwerfen nur bei tatsächlichen Änderungen; unveränderte Entwürfe erzeugen keine Schreibvorgänge oder Rückfragen.
- Alle vier Einstellungsreiter auf Smartphones in einem sichtbaren 2×2-Raster ohne horizontales Scrollen.
- Mela-Import und Datensicherung gegenseitig ausschließen; abgelaufene Sitzungen vor neuen Transfers bereinigen.
- Sitzungsdauer nur bei gültigen Blöcken oder erfolgreicher Archivprüfung verlängern; temporäre Dateien und Importstatus beim Ablauf freigeben.
- Nicht gespeicherte Rezeptbilder nach fehlgeschlagenem Speichern bereinigen.

## 0.3.11
- Unterbrochene Backup-Uploads im selben Tab fortsetzen oder verwerfen; Wiederherstellung bleibt ein separater bestätigungspflichtiger Schritt.
- Übertragene, gesamte und verbleibende Dateigröße bei Importen und Sicherungen anzeigen.
- Automatische GitHub-Releases für erfolgreich getestete Versionen auf main; Versionen und Changelog synchron für den Marketplace.

## 0.3.10
- Unterbrochene Mela-Uploads im selben Browser-Tab manuell fortsetzen oder verwerfen, solange die serverseitige Sitzung verfügbar ist.
- Fortsetzung ab dem zuletzt bestätigten Block; kein erneuter automatischer Importabschluss.
- Pausierte Datei bleibt nur im Arbeitsspeicher; keine persistente Speicherung im Browser.

## 0.3.9
- Letzten Dateiübertragungsblock bei verlorener Antwort sicher wiederholen; SHA-256-Abgleich verhindert doppelte oder veränderte Upload-Blöcke.
- Mela- und Backup-Übertragungen mit einmaligem Wiederholungsversuch sowie strenger Prüfung der Bestätigungen.
- Abschluss und Wiederherstellung werden nicht automatisch wiederholt; bestehende UX und Dateigrößenlimits bleiben erhalten.

## 0.3.8
- Hintergrundaktualisierung ohne vollständigen Neuaufbau unveränderter Ansichten; pausiert bei ausgeblendetem Browser-Tab.
- Ausstehende Rezeptbilder und Essensplan-Abfragen beim Demo-Start und beim Entfernen des Panels invalidieren.
- Zusätzliche Regressionstests in DE/EN; alle UX-Änderungen aus 0.3.7 bleiben erhalten.

## 0.3.7
- Acht aufklappbare Einstellungsgruppen mit Validierung und Erhalt des geöffneten Zustands.
- Kompakte mobile Navigation, bessere Eingabe- und Fokusbehandlung, responsives Layout.
- Schutz ungespeicherter Vorrats- und Einkaufsangaben; ausstehende Rezeptabfragen bei Demo-Start ungültig machen.
- Chromium-Browsertests zusätzlich zu bisherigen Regressionstests.

## 0.3.6
- Interaktiver Beispielhaushalt mit zehn Ansichten und modulübergreifendem Zutatenabgleich.
- Lokale Demo-Verwaltung, Wartungshistorie, Benachrichtigungs- und Sicherungsvorschau; keine HA-Aufrufe oder Dateiübertragung.
- Direkter Demo-Einstieg auch ohne Administratorrechte, Zurücksetzen und Rückkehr zur vorherigen Ansicht.

## 0.3.5
- Zentrale persönliche Push-Einstellungen für Aufgaben, Wartungen, niedrige Vorräte, MHD-Prüfhinweise und Tageszusammenfassung.
- Optionale Ruhezeiten, DE/EN, tägliche Deduplizierung und gemeinsame Nachricht bei gleicher Versandzeit.
- Bestehende Erinnerungen bleiben erhalten; neue Inhalte standardmäßig deaktiviert.

## 0.3.4
- Native HA-Bereiche und Etagen lesend übernehmen oder mit lokalen Räumen verknüpfen.
- Raumbezogene Entitätsvorschläge in Aufgabenplanung und Hauswartung.
- Keine automatischen Registry-Änderungen, keine doppelten Bereichsverknüpfungen; bestehende lokale IDs bleiben erhalten.

## 0.3.3
- Neun native Sensoren und drei Binärsensoren mit stabilen Unique-IDs und Push-Aktualisierung.
- Modulstatus, Tageswechsel, Revisionsänderungen und leere Datenbestände berücksichtigt.
- DE/EN-Entitätsnamen; Rezeptname standardmäßig deaktiviert. Keine automatisch angelegten Automatisierungen.

## 0.3.2
- Persönliche Startseite mit sechs Karten, direkter Modulnavigation und responsivem Layout.
- Karten ein-/ausblenden, sortieren, Aufgaben nach Person filtern und Startansicht wählen.
- Serverseitige Layoutspeicherung je HA-Konto, getrennt von Haushaltsdaten und Revision; DE/EN.

## 0.3.1
- ZIP-Sicherung aller lokalen Daten oder einzelner Module einschließlich Rezeptbildern.
- Blockweiser Transfer, serverseitige Validierung und Vorschau; explizite Wiederherstellungsbestätigung, Revisionsprüfung und Administrator-/Passwortschutz.
- Keine externen Listen- oder Kalenderdaten, keine Passwort-Hashes; importierte automatische Aktionen bleiben deaktiviert.

## 0.3.0
- Hauswartung mit einmaligen und wiederkehrenden Fristen, Raum- und optionaler HA-Entitätszuordnung, Vorlagen und Statusfiltern.
- Erledigungsdokumentation, automatische nächste Fälligkeit ab Abschlussdatum, Archiv und Historie; Schutz gegen veraltete Bearbeitungen.
- Eigenständiger Modulschalter in DE/EN; keine Geräteaktionen oder Push-Erinnerungen.

## 0.2.9
- Stabilere automatische Aktualisierung während Bearbeitungen und Zutatenberechnungen; serverseitiger Revisionscheck bei Einkaufsübernahme.
- Rezeptwahl ohne unnötige Vorschaubilder, weniger Sucharbeit bei leerer Suchanfrage.
- Kompakte mobile Layouts, Fokusmarkierungen und größere Touch-Flächen.
- Robustere Mengen-/Raumvalidierung und Sprachwechsel während laufender Anfragen.

## 0.2.8
- Zentrale Räume mit optionaler Aufgaben- und Vorlagenzuordnung; Raumfilter in Kalender und Bibliothek.
- Wochenbezogener Zutaten- und Vorratsabgleich mit eindeutiger Portionsumrechnung, kompatiblen Einheiten, manueller Prüfliste und bestätigter Übernahme zur internen Einkaufsliste.

## 0.2.7
- Gemeinsamer Wochen-Essensplan mit vier Mahlzeitentypen, Portionen, Freitext, Notizen und Rezeptverknüpfung.
- Optionaler, lesender Zugriff auf einen vorhandenen HA-Essenskalender; getrennte Anzeige externer Termine.
- Küche-Dropdown und eigener Modulschalter; DE/EN.

## 0.2.6.3
- Mela-Import bis 500 MiB; Verarbeitungsfortschritt und Fehlerbericht je Rezept.
- Private, separate Bilddateien mit 1600-Pixel-Optimierung und 240-Pixel-Vorschau; bestehende Bilder werden migriert, fehlende können beim Reimport ergänzt werden.
- Serverseitige Rezeptseiten und authentifiziertes Nachladen von Detailbildern statt Rezeptbildern in Haushaltsdaten.

## 0.2.6.2
- Kompakte einzeilige Gruppennavigation, Dropdowns und ausgeblendete deaktivierte Module.
- Mela-Import in Blöcken bis 128 MiB; bis 2.000 Rezepte, optionale Bilder und Importbericht.

## 0.2.6.1
- Buy Me a Coffee mit bestätigter Profiladresse im App-Header, in der Marketplace-Beschreibung (DE/EN) und GitHub-Funding-Konfiguration.

## 0.2.6
- Rezeptbibliothek, Favoriten, Suche und einfacher Portionsrechner.
- Mela JSON/ZIP-Import und Einzelrezept-Export mit begrenzten lokalen Bildern.
- Dezentes Support-Symbol mit Projektlink; Spendenadresse noch nicht bestätigt.

## 0.2.5
- Vorratsverwaltung mit Mindestbestand, Einheiten, Lagerort, Datum, Kategorien und Notizen.
- Suche, Bestandsfilter und explizite Übernahme von Fehlmengen zur internen Einkaufsliste.
- Separater Modulschalter und strukturierte Grundlage für späteren Mela-Zutatenabgleich.

## 0.2.4
- Gemeinsame Einkaufsliste mit Mengen, Kategorien, Notizen, Bearbeiten und Erledigt-Status.
- Optional direkte Nutzung bestehender HA-To-do-Listen ohne Kopie oder automatische Synchronisierung.
- Modulschalter in den Einstellungen; versionsspezifische Frontend-Komponenten.

## 0.2.3
- Isolierter interaktiver Demo-Modus im Start-Guide und unter Allgemein.
- 63 zweisprachige Aufgabenvorlagen in acht Kategorien, Suche, Filter und Dropdown.
- Versionsanzeige aus geladenem Backend mit Frontend-/Backend-Abweichungshinweis.

## 0.2.2
- Neuer Produktname Alltagshub; bestehende Integrations-ID, Speicher und Repository bleiben erhalten.
- Dezente Petrol-/Salbeipaletten, Logo-Kurzmarke, Navigationssymbole und wärmere Flächen in Hell/Dunkel.
- Marketplace-README neu strukturiert, englische Kurzübersicht und klare Trennung zwischen verfügbaren Funktionen und Roadmap.
- Einkaufsliste folgt in einer späteren Version.

## 0.2.1
- Kalenderintegration über HA-Kalender, belegte Tage, Arbeitszeitkalender und bevorzugte Homeoffice-Tage.
- Geschützter Haushaltsreset mit expliziter Bestätigung, Passwortschutz bleibt bestehen.

## 0.2.0
- Zentrale Einstellungen, optionaler serverseitiger Passwortschutz und Einrichtungsassistent.
- Unabhängige Plan-/Ist-Zeiteingaben; optionale Geräte-Zustandsregeln für automatische Erledigung.

## 0.1.9
- ISO-Kalenderwochen, Entwurfskonflikte, Formularvalidierung und Fokus bei Aktualisierung korrigiert.
- Keine rückwirkenden Aufgaben bei erstmaliger Wochenanlage; keine Neuverteilung bei reinen Personen-Metadatenänderungen.
- Automatisierte Python- und JavaScript-Regressionsprüfungen vorbereitet.

## 0.1.8
- Statistik für 1/4/12 Wochen, geplante und manuell erfasste Zeit, Personenverteilung und Aufgabenhistorie.
- Optionale Ist-Zeit und Erledigungszeitpunkt; keine Schätzung für alte Einträge.
- Budgetrelative automatische Aufgabenverteilung mit historischer Last als Gleichstandskriterium.

## 0.1.7
- Automatische deutsche/englische Oberfläche anhand der HA-Profilsprache.
- Optionale tägliche und abendliche Companion-App-Push-Erinnerungen pro Person, persistente Deduplizierung.

## 0.1.6
- Kalender als Startseite mit Wochenpfeilen, Heute, Tagesauswahl und Wochenagenda.
- Zwölf Wochen vor/zurück, berechnete Vorschau und gespeicherte Historie.
- Überarbeitete helle/dunkle Kontrastpaletten, mobile Kalenderleiste und größere Bedienflächen.

## 0.1.5
- Aufgabenbibliothek ohne Pflichtzuordnung: Name und optionale Beschreibung.
- Eigenständige Planungsverwaltung, Aktivieren und Deaktivieren je Aufgabe.
- Abwärtskompatibel mit vorhandenen Aufgaben; reine Katalogänderungen verändern keine Terminzuordnung.

## 0.1.4
- Responsive Wochenansicht und kompakte HA-Theme-Oberfläche.
- Eigenständige Aufgabenbibliothek und Personenübersicht.
- Getrennte Bearbeitungsbereiche, gemeinsamer Entwurf, sichtbare Speicherleiste.
- Desktop-Drag-and-Drop mit serverseitiger Validierung; Verschiebemenü als mobile Alternative.

## 0.1.3
- Vorschau der nächsten Woche, Hinweis bei leerer aktueller Woche und automatischer Wechsel nach Speichern bei vorhandener Vorschau.
- HA-Personen einzeln übernehmen, Wochenbudgets, datumsbasierte Abwesenheiten und Urlaub.
- Verfügbarkeitsprüfung auch bei direkter Zuweisung und Neuplanung.

## 0.1.2
- Tägliche, monatliche und mehrwöchige Wiederholungen mit Startwoche.
- Offene Aufgaben innerhalb der laufenden Woche verschieben, Zuständigkeiten tauschen und einzelne Vorkommen aussetzen oder reaktivieren.
- Ausgesetzte Aufgaben in Fortschritt, Rückstand und Aufwand getrennt behandeln.
- Bestehende Wochenaufgaben bleiben kompatibel.

## 0.1.1
- Automatische Wochenplanung beim HA-Start und täglich um 00:05 Uhr.
- Gültige manuelle Zuweisungen bei Neuplanung erhalten.
- Überfällige Aufgaben ohne doppelte Darstellung; offene Aufgaben inklusive Rückstand.
- Regressionstests für die Planungslogik.

## 0.1.0
- Erste Testversion des Haushaltsplaners.
