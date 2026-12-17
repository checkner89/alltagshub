# Smart Kitchen 0.80.1 – Entwicklungsbacklog

Basis: Alltagshub 0.80.0, Commit 6f85b476488405ec7c0b11627d14cf3a2d7b87d6. Ziel: alle folgenden 55 Stories in 0.80.1 bündeln. Dieser Branch ist ein Entwicklungsstand, kein Release. Keine automatische Übernahme in main.

Status: **Code** = implementiert, Prüfung noch offen; **Teilweise** = Teilfunktion vorhanden; **Offen** = noch zu entwickeln. Die Einordnung ist kein bestandener Akzeptanztest.

## Rezeptverwaltung (10)

| Priorität | Story | Stand |
|---|---|---|
| P1 | Separate Tags zusätzlich zu Kategorien | Code |
| P1 | Eigene und dynamische Kochbücher | Code: gespeicherte Filterregeln und manuelle Sammlungen |
| P1 | Filter nach Kochzeit, Bewertung und Zutaten | Code |
| P2 | 1–5 Sterne | Code: gemeinsame Haushaltsbewertung |
| P2 | Persönliche Kochnotizen und Erfahrungsberichte | Code: getrenntes serverseitiges Journal je authentifiziertem HA-Konto, mehrere Berichte pro Rezept, Bearbeiten/Löschen mit Versionsprüfung, kein Export in geteilte Rezepte |
| P2 | Kochhistorie und zuletzt gekocht | Code: Kochtage und explizite Markierung |
| P2 | Mehrere Rezepte gleichzeitig bearbeiten und kategorisieren | Code: revisionsgeprüfte Stapelbearbeitung |
| P2 | Ähnliche und doppelte Rezepte erkennen | Code: Titel- und Inhaltsübereinstimmung; keine automatische Löschung |
| P2 | Rezepte und Kochbücher als PDF exportieren | Code: Druckansicht / Browser-PDF |
| P3 | Kontrollierter Rezept-Freigabelink | Code: interner authentifizierter Link; kein öffentlicher Zugriff |

## Zutaten und Lebensmittel (10)

| Priorität | Story | Stand |
|---|---|---|
| P1 | Strukturierte Zutaten, Menge, Einheit und Lebensmittel-ID | Code: stabile Lebensmittel-ID mit Katalogzuordnung |
| P1 | Synonyme | Code |
| P1 | Doppelte Lebensmittel zusammenführen | Code: explizite Zusammenführung ohne Verlust von Vorratschargen |
| P1 | Kompatible Einheiten umrechnen | Code: g/kg, ml/l, Stück; keine Dichte- oder Packungsannahmen |
| P1 | Optionale Zutaten | Code |
| P2 | Zutatengruppen | Code |
| P2 | Alternativen | Code |
| P2 | Grundvorräte ausschließen | Code |
| P2 | Strukturierte Nährwerte | Code: je Portion, Gesamtmenge und gewählte Portionszahl |
| P3 | Metrische/imperiale Einheiten | Code: explizite Gewichts- und US/UK-Volumeneinheiten in strukturierten Zutaten, alternative Anzeige, konservativer Vorratsabgleich; keine Annahmen bei mehrdeutigen Einheiten |

## Essensplanung (12)

| Priorität | Story | Stand |
|---|---|---|
| P1 | Drag & Drop | Code: Desktop, Entwurf mit explizitem Speichern |
| P1 | Mahlzeiten kopieren | Code |
| P1 | Frühstück und Snacks einblenden | Code |
| P1 | Regeln pro Wochentag | Code: Zeit und Tag je Wochentag, Sitzungsentwurf |
| P1 | Urlaub und Abwesenheit | Code: Haushaltsurlaub und ausgewählte abwesende Personen |
| P1 | Ganze vorgeschlagene Woche übernehmen | Code: atomarer, revisionsgeprüfter Batch |
| P2 | Mahlzeiten fixieren und übrige neu vorschlagen | Code: einzelne Vorschlagsentwürfe sperren, alternative Vorschläge bevorzugen, fixierte Mahlzeiten zuerst bei Budget und Vorräten berücksichtigen; Konflikte werden abgelehnt |
| P2 | Wiederholungshäufigkeit | Code |
| P2 | Resteverwertung und Vorkochen | Code: zusätzliche Kochportionen und verknüpfte Restemahlzeiten, Prüfung verfügbarer Portionen/Datum, keine doppelte Zutaten- oder Kostenberechnung, Backup-Validierung |
| P2 | Lokales Wochenbudget | Code: selbst gepflegte Rezeptkostenschätzung, unbekannte Kosten blockieren Budgetvorschläge |
| P2 | Verfügbare Kochzeit | Code |
| P3 | Monatsansicht | Code: lesende Monatsübersicht mit Desktop-Raster, mobiler Tagesliste und Wechsel zur bearbeitbaren Woche; externe Kalender und Teilfehler berücksichtigt |

## Kochmodus (8)

| Priorität | Story | Stand |
|---|---|---|
| P1 | Zutaten pro Zubereitungsschritt | Code |
| P1 | Skalierte Mengen pro Schritt | Code |
| P2 | Parallele Timer | Code: bis zu vier, nur im Kochmodus |
| P2 | Kochfortschritt wiederherstellen | Code: innerhalb der aktuellen Panel-Sitzung |
| P2 | Bilder und Hinweise je Schritt | Code |
| P2 | Benötigte Geräte anzeigen | Code: Geräte als Textliste |
| P2 | Kochen bestätigen, Vorratsverbrauch prüfen | Code: serverseitige Mengen-/Chargenvorschau, Auswahl einzelner Chargen, ausdrückliche Bestätigung und revisionsgeprüfte atomare Verbrauchsbuchung samt Kochhistorie; mehrdeutige Einheiten manuell prüfen |
| P3 | Sprachsteuerung für Schritt und Timer | Code: explizite Mikrofonaktivierung, begrenzte DE/EN-Befehle für vor/zurück und Timer starten/stoppen (1–60 Minuten), Browser-Fallback auf Tasten |

## Import und Integration (8)

| Priorität | Story | Stand |
|---|---|---|
| P1 | Mealie-Fotos und Metadaten | Code: optionaler Abruf des Mealie-Originalbilds vom festgelegten API-Endpunkt, lokale Bildnormalisierung, fehlende Cover ergänzen ohne eigene Bilder oder Rezeptänderungen zu überschreiben; Tags, Werkzeuge, Bewertung gerundet, Nährwerttext und letzter Kochtag |
| P1 | Mealie-Tags und Kategorien getrennt | Code |
| P2 | Wiederkehrender Mealie-Abgleich mit Konfliktprüfung | Code: explizite Admin-Aktivierung, 6/12/24 h, getrennt gespeicherter Token, manuelle Ausführung, Fingerprint-Konfliktprüfung, lokale Änderungen/Löschungen bleiben erhalten; keine automatische Löschung, Konfliktbericht |
| P2 | Paprika-/Tandoor-Import | Code: JSON/GZIP, einzelne Rezepte, Rezeptlisten und verschachtelte ZIP-Exporte (bis zwei Ebenen), explizit referenzierte lokale Bilder, Deduplizierung und Größenlimits; reale Exportdateien noch zur Abnahme erforderlich |
| P2 | Mobile Teilen-Funktion | Code: Android-Eingangs-Share-Target mit Vorschau, expliziter Zwischenablage-Übergabe in Rezeptbereich, Text-/Link-Import nach Benutzerprüfung; ausgehende interne Links |
| P2 | Strukturierter Import aus kopiertem Text | Code: lokaler Entwurf aus Text mit Zutaten-/Anleitungsüberschriften |
| P3 | Kochvideo-Import | Code: öffentlicher Video-Link, vorhandene Recipe-/VideoObject-Metadaten oder manuell eingefügtes Transkript, prüfbarer Entwurf; keine automatische Audio-Transkription |
| P3 | Konfigurierbare HA-Aktionen je Rezept | Code: explizite Skript-/Automationsauswahl durch Administrator, Bestätigung je Ausführung, Revisions- und HA-Berechtigungsprüfung |

## Einkauf und Smart Home (7)

| Priorität | Story | Stand |
|---|---|---|
| P1 | Rezept-Herkunft von Einkaufspositionen | Code: persistente Herkunft für neue und wochenbezogene Positionen; vorhandene manuelle Positionen unverändert |
| P1 | Zutaten einzeln auswählen | Code: explizite Vorschau mit Auswahl |
| P2 | Einkaufsreihenfolge pro Supermarkt | Code: getrennte persistente Supermarktprofile mit eigener Kategorienreihenfolge, Auswahl je Liste |
| P2 | Küchengeräte mit HA-Geräten verbinden | Code: benannte HA-Entitäten je Rezept, Zustandsanzeige im Rezept und Kochmodus |
| P2 | Vorbereitungsaufgaben und Auftau-Erinnerung | Code: aus gespeicherter Mahlzeit eigenständige gemeinsame Vorbereitung-/Auftau-Erinnerung mit Datum, Uhrzeit und Notiz; Benachrichtigungszentrum und bestehender Reminder-Kanal |
| P2 | Einkaufserinnerung am Supermarkt | Code: explizite Admin-Konfiguration von HA-Zone, Person und Liste, Übergangserkennung, offene Artikel, Ruhezeiten, einmal täglich; nach Restore deaktiviert |
| P3 | Einkaufs-/Kochstatistiken | Code: Kochhäufigkeit und erfasste Rezept-Kochtage über die gesamte Rezeptbibliothek, Einkaufsstatus und Rezeptbezug je aktiver lokaler Liste; keine unbelegten Ausgaben oder gelöschten Historien |

## Aktueller Prüfstand

Die neuen Codepfade sind noch nicht vollständig in CI und Live-E2E abgenommen. Importadapter sind bewusst begrenzt (insbesondere keine automatische Audio-Transkription); Android-Share-Target, Mealie-Abgleich und HA-Aktionen benötigen separate Sicherheits- und Funktionstests. Der Pull Request bleibt Entwurf.

## Abnahmekriterien vor jeder Freigabe

- Kompletter Backlog fachlich abgeschlossen, nicht nur dokumentiert.
- Bestehende Textrezepte, Mela-Import/Export, Backups, Vorräte und Einkaufslisten bleiben nutzbar.
- Keine automatische Bestandsabbuchung, externe Freigabe oder Geräteaktion ohne klaren Nutzerauftrag.
- Revisions- und Berechtigungsprüfungen, keine Änderungen fremder Haushalte.
- Vollständige Quality-, Android- und Marketplace-Checks; mobile DE/EN-Regressionen, weitere sieben Sprachen, responsive Desktop-/Tablet-/Telefonansichten und Screenshots.
- Live-/E2E-Abnahme mit synthetischen Testdaten. Kein Home-Assistant-Neustart und keine Veröffentlichung ohne ausdrückliche Freigabe.

## Zusatzumfang: Hilfe-Center

- Code: lokal durchsuchbares FAQ in Hilfe & Tutorials (19 Fragen, DE/EN, Themenfilter, Verfügbarkeitsfilter, aufklappbare Antworten). Weitere Sprachen verwenden englische FAQ-Inhalte. Browserprüfung und Screenshot-Capture ergänzt; Ausführung und Live-Abnahme offen.

CI-Fix: Browser-Testserver liefert die beiden neuen Module kitchen-studio.js und faq-center.js explizit aus. Der vorherige Browserlauf scheiterte beim dynamischen Import; erneute Ausführung erforderlich.

CI-Fix: Mindesthöhe der neuen Küchen-Details (inkl. Lebensmittelkatalog) auf 44 px vereinheitlicht, nachdem der mobile Gesamttest ein 20 px hohes Summary gemeldet hatte. Monatsansicht mit Unit-, Browser- und Capture-Abdeckung ergänzt; erneute Ausführung offen.

CI-Fix: Monats-Handler wird nur bei Monatsaktionen asynchron aufgerufen, damit bestehende Rezeptauswahl synchron bleibt.

CI-Fix: Mealie-Foto-Checkbox bleibt quadratisch (20 × 20 px), mit großem anklickbaren Label.
