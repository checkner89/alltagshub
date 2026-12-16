# Smart Kitchen 0.80.1 – Entwicklungsbacklog

Basis: Alltagshub 0.80.0, Commit 6f85b476488405ec7c0b11627d14cf3a2d7b87d6. Ziel: alle folgenden 55 Stories in 0.80.1 bündeln. Dieser Branch ist ein Entwicklungsstand, kein Release. Keine automatische Übernahme in main.

Status: **Code** = implementiert, Prüfung noch offen; **Teilweise** = Teilfunktion vorhanden; **Offen** = noch zu entwickeln. Die Einordnung ist kein bestandener Akzeptanztest.

## Rezeptverwaltung (10)

| Priorität | Story | Stand |
|---|---|---|
| P1 | Separate Tags zusätzlich zu Kategorien | Code |
| P1 | Eigene und dynamische Kochbücher | Teilweise: manuelle Sammlungen und kombinierbare Livefilter; speicherbare Regeln offen |
| P1 | Filter nach Kochzeit, Bewertung und Zutaten | Code |
| P2 | 1–5 Sterne | Code: gemeinsame Haushaltsbewertung |
| P2 | Persönliche Kochnotizen und Erfahrungsberichte | Teilweise: gemeinsame Rezeptnotizen bestehen, persönliche Berichte fehlen |
| P2 | Kochhistorie und zuletzt gekocht | Code: Kochtage und explizite Markierung |
| P2 | Mehrere Rezepte gleichzeitig bearbeiten und kategorisieren | Offen |
| P2 | Ähnliche und doppelte Rezepte erkennen | Offen |
| P2 | Rezepte und Kochbücher als PDF exportieren | Offen |
| P3 | Kontrollierter Rezept-Freigabelink | Offen |

## Zutaten und Lebensmittel (10)

| Priorität | Story | Stand |
|---|---|---|
| P1 | Strukturierte Zutaten, Menge, Einheit und Lebensmittel-ID | Teilweise: strukturierte Zeilen, keine stabile Katalog-ID |
| P1 | Synonyme | Offen |
| P1 | Doppelte Lebensmittel zusammenführen | Offen |
| P1 | Kompatible Einheiten umrechnen | Code: g/kg, ml/l, Stück; keine Dichte- oder Packungsannahmen |
| P1 | Optionale Zutaten | Code |
| P2 | Zutatengruppen | Code |
| P2 | Alternativen | Code |
| P2 | Grundvorräte ausschließen | Code |
| P2 | Strukturierte Nährwerte | Teilweise: Werte je Originalportion; separate Gesamtrezeptanzeige offen |
| P3 | Metrische/imperiale Einheiten | Offen |

## Essensplanung (12)

| Priorität | Story | Stand |
|---|---|---|
| P1 | Drag & Drop | Code: Desktop, Entwurf mit explizitem Speichern |
| P1 | Mahlzeiten kopieren | Code |
| P1 | Frühstück und Snacks einblenden | Code |
| P1 | Regeln pro Wochentag | Code: Zeit und Tag je Wochentag, Sitzungsentwurf |
| P1 | Urlaub und Abwesenheit | Teilweise: Haushaltsurlaub; individuelle Abwesenheiten offen |
| P1 | Ganze vorgeschlagene Woche übernehmen | Code: atomarer, revisionsgeprüfter Batch |
| P2 | Mahlzeiten fixieren und übrige neu vorschlagen | Teilweise: gespeicherte Mahlzeiten bleiben geschützt; Fixierung von Entwürfen offen |
| P2 | Wiederholungshäufigkeit | Code |
| P2 | Resteverwertung und Vorkochen | Offen |
| P2 | Lokales Wochenbudget | Offen |
| P2 | Verfügbare Kochzeit | Code |
| P3 | Monatsansicht | Offen |

## Kochmodus (8)

| Priorität | Story | Stand |
|---|---|---|
| P1 | Zutaten pro Zubereitungsschritt | Code |
| P1 | Skalierte Mengen pro Schritt | Code |
| P2 | Parallele Timer | Code: bis zu vier, nur im Kochmodus |
| P2 | Kochfortschritt wiederherstellen | Offen |
| P2 | Bilder und Hinweise je Schritt | Teilweise: Zutatenhinweise; Bilder und separate Schritthinweise offen |
| P2 | Benötigte Geräte anzeigen | Code: Geräte als Textliste |
| P2 | Kochen bestätigen, Vorratsverbrauch prüfen | Teilweise: Kochhistorie; keine Abbuchung |
| P3 | Sprachsteuerung für Schritt und Timer | Offen |

## Import und Integration (8)

| Priorität | Story | Stand |
|---|---|---|
| P1 | Mealie-Fotos und Metadaten | Teilweise: Tags, Werkzeuge, ganzzahlige Bewertung; Fotos offen |
| P1 | Mealie-Tags und Kategorien getrennt | Code |
| P2 | Wiederkehrender Mealie-Abgleich mit Konfliktprüfung | Offen |
| P2 | Paprika-/Tandoor-Import | Offen |
| P2 | Mobile Teilen-Funktion | Offen |
| P2 | Strukturierter Import aus kopiertem Text | Teilweise: bestehende Textfelder, optionale KI und konservative Strukturierung; dedizierter Importworkflow offen |
| P3 | Kochvideo-Import | Offen |
| P3 | Konfigurierbare HA-Aktionen je Rezept | Offen |

## Einkauf und Smart Home (7)

| Priorität | Story | Stand |
|---|---|---|
| P1 | Rezept-Herkunft von Einkaufspositionen | Teilweise: Zutatenabgleich und Notiz beim direkten strukturierten Einkauf; vollständige persistente Verknüpfung offen |
| P1 | Zutaten einzeln auswählen | Teilweise: bestehende Zutaten-Checkboxen; explizite Auswahlvorschau offen |
| P2 | Einkaufsreihenfolge pro Supermarkt | Offen |
| P2 | Küchengeräte mit HA-Geräten verbinden | Offen |
| P2 | Vorbereitungsaufgaben und Auftau-Erinnerung | Offen |
| P2 | Einkaufserinnerung am Supermarkt | Offen |
| P3 | Einkaufs-/Kochstatistiken | Offen |

## Abnahmekriterien vor jeder Freigabe

- Kompletter Backlog fachlich abgeschlossen, nicht nur dokumentiert.
- Bestehende Textrezepte, Mela-Import/Export, Backups, Vorräte und Einkaufslisten bleiben nutzbar.
- Keine automatische Bestandsabbuchung, externe Freigabe oder Geräteaktion ohne klaren Nutzerauftrag.
- Revisions- und Berechtigungsprüfungen, keine Änderungen fremder Haushalte.
- Vollständige Quality-, Android- und Marketplace-Checks; mobile DE/EN-Regressionen, weitere sieben Sprachen, responsive Desktop-/Tablet-/Telefonansichten und Screenshots.
- Live-/E2E-Abnahme mit synthetischen Testdaten. Kein Home-Assistant-Neustart und keine Veröffentlichung ohne ausdrückliche Freigabe.
