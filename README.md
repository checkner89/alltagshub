# Haushalt Planer 0.1.9 – Testversion

Lokaler Haushaltsplaner für Home Assistant.

## Marketplace-Installation

In Home Assistant unter Einstellungen > Marketplace das öffentliche Repository `checkner89/haushalt-planer` als Integration hinzufügen, installieren und Home Assistant neu starten. Anschließend unter Geräte & Dienste die Integration hinzufügen.

## Manuelle Installation und Hinweise

1. Sicherung von Home Assistant erstellen.
2. ZIP entpacken; den Ordner `custom_components/haushalt_planer` nach `/config/custom_components/haushalt_planer` kopieren. Der Ordner `/config` ist das Verzeichnis mit `configuration.yaml`.
3. Home Assistant neu starten.
4. Einstellungen > Geräte & Dienste > Integration hinzufügen > Haushalt Planer. Bestätigen.
5. Menü Haushalt öffnen. Unter Einstellungen Personen und Aufgaben anlegen, verfügbare und erlaubte Wochentage angeben und speichern.

Alle angemeldeten HA-Nutzer sehen die gemeinsame Liste und dürfen Aufgaben abhaken. Nur HA-Administratoren ändern Stammdaten oder Zuweisungen. Die Daten bleiben lokal in HA Storage. Keine externen Dienste. Neue Wochen werden beim Start der Integration, täglich um 00:05 Uhr (HA-Zeitzone) und beim Öffnen/Abfragen der Übersicht erstellt. Gültige manuelle Zuweisungen bleiben bei einer Neuplanung erhalten. Bei erstmaliger Einrichtung mitten in der Woche wird nur der Rest der Woche geplant; wenn nicht genügend erlaubte Tage verbleiben, können weniger Vorkommen erscheinen. Nicht zuweisbare Vorkommen werden als solche angezeigt. Die automatische Zuweisung ist eine heuristische Verteilung nach Minuten, Tagesverfügbarkeit und vergangenen Wochen als Gleichstandsentscheidung; manuelle Änderungen dürfen hiervon abweichen. Noch keine Push-Nachrichten, HA-Entitäten, individuellen Benutzerrechte, Kalenderanbindung. Vollständig verpasste Wochen während eines HA-Ausfalls werden nicht nachträglich erstellt. Beim Entfernen der Integration bleiben lokale Daten für eine spätere Neuinstallation erhalten. Version 0.1.0 wurde in einer HA-Instanz geladen und ihre API geprüft. Version 0.1.1 ist eine Testversion.

## Flexible Planung (0.1.2)

Wöchentlich (1–7 Vorkommen pro aktiver Woche, alle 1–52 Wochen mit Startwoche), täglich an erlaubten Wochentagen oder monatlich am gewählten Kalendertag (bei Bedarf nächster erlaubter Wochentag im Monat, sonst letzter erlaubter davor; 29–31 werden in kürzeren Monaten begrenzt). Änderungen wirken auf den Rest der aktuellen Woche. Über das Aufgabenmenü können Administratoren offene Vorkommen innerhalb der laufenden Woche auf verbleibende erlaubte Tage verschieben, Zuständigkeiten zweier offener Aufgaben tauschen oder einmalig aussetzen und wieder aktivieren. Ein Tausch ändert nur die Personen, nicht die Termine. Ausgesetzte Aufgaben zählen nicht zur offenen oder geplanten Arbeitslast. Bestehende Aufgaben ohne Intervallangabe bleiben wöchentlich. Monatsaufgaben werden nicht in einen anderen Monat verschoben. Die Testversion muss nach dem Update in HA neu geladen werden.

## Personen und Wochenvorschau (0.1.3)

Nächste Woche zeigt eine unverbindliche, schreibgeschützte Vorschau auf Basis der aktuellen Aufgaben und Personen. Beim Speichern wird bei leerem aktuellem Plan und vorhandener Vorschau direkt diese geöffnet. HA-Personen können einzeln in den Einstellungen übernommen werden; die Verknüpfung speichert die Entitäts-ID, nicht den Live-Anwesenheitsstatus. Wochenbudgets (0 = unbegrenzt) begrenzen die automatische Zuweisung; übersteigt eine Aufgabe das verfügbare Budget aller geeigneten Personen, bleibt sie sichtbar als nicht zugeteilt. Datumsbasierte Abwesenheiten gelten einschließlich Anfangs- und Endtag. Manuelle Zuweisungen können das Budget überschreiten. Bereits vergangene oder erledigte Aufgaben bleiben unverändert. Eine gültige manuelle Zuweisung kann bei neuer Abwesenheit neu geplant werden. Vorschau ist keine gespeicherte Folgewoche. Keine personenbezogenen Daten werden im Repository abgelegt.

## Oberfläche (0.1.4)

Eigenständige Aufgabenbibliothek (alle gespeicherten Aufgaben, auch ohne Termin), Personenübersicht, getrennte Bearbeitungsbereiche mit gemeinsamem Entwurf und Speichern, responsives Wochenraster, HA-Theme-Unterstützung. Administratoren können offene Aufgaben am Desktop über den Ziehgriff auf einen verbleibenden Tag der aktuellen Woche ziehen; dieselben serverseitigen Prüfungen wie beim Verschieben über das Menü gelten. Auf Touch-Geräten steht das Aufgabenmenü zur Verfügung. Die Folgewoche bleibt eine Vorschau. Die Planungslogik selbst ist unverändert.

## Aufgabenbibliothek und getrennte Planung (0.1.5)

Neue Aufgaben benötigen nur einen Namen; die Beschreibung (maximal 4000 Zeichen) ist optional. Ohne aktive Planung werden weder Zuständigkeit, Dauer, Wochentage noch Wiederholung gespeichert oder validiert. Unter Aufgaben > Planung kann eine Aufgabe später in den Haushaltsplan aufgenommen werden. Bestehende Aufgaben mit Planungsdaten bleiben aktiv. Beim Deaktivieren werden ihre Planungsparameter entfernt; vergangene, erledigte und ausgesetzte Vorkommen bleiben erhalten, zukünftige offene Vorkommen entfallen bei der Neuplanung. Reine Katalogänderungen lösen keine Neuverteilung bestehender Termine aus. Beispielaufgaben werden ebenfalls ohne Planung angelegt. Erinnerungen sind auf eine spätere Version verschoben.

## Kalender und Kontrast (0.1.6)

Startseite ist der Kalender. Wochenpfeile navigieren jeweils bis zwölf Wochen zurück oder voraus; Heute springt zur aktuellen Woche und wählt den heutigen Tag. Tage antippen filtert die Agenda, Ganze Woche hebt den Tagesfilter auf. Zukünftige Wochen sind unverbindliche Vorschauen auf Basis des aktuellen Plans, historische Wochen zeigen vorhandene Einträge und sind hier schreibgeschützt. Die Berechnung speichert keine zukünftigen Wochen. Alle Eingaben und Texte nutzen abgestimmte helle/dunkle Farbpaletten entsprechend HA-Darkmode (System-Fallback). Aufgabenverwaltung und Personen bleiben getrennt. Erinnerungen sind noch nicht enthalten.

## Sprache und Erinnerungen (0.1.7)

Deutsch und Englisch entsprechend der HA-Profilsprache (andere Sprachen: Englisch). Die Sidebar richtet sich nach der HA-Systemsprache. Benutzereingaben bleiben unverändert. Unter Personen > Bearbeiten > Erinnerungen je Person die Push-Funktion einschalten, Companion-App-Aktion wählen und Uhrzeiten speichern. Standard: aus. Tagesübersicht enthält offene Aufgaben für heute, optionale Abendübersicht auch ältere offene Aufgaben. Keine Meldungen bei leerer Liste oder hinterlegter Abwesenheit. Versand erfolgt nur bei laufendem HA zur eingestellten Minute in dessen Zeitzone; kein Nachholen bei Ausfall. Pro Person und Typ höchstens ein Versandversuch am Tag, persistent vor Versand markiert (auch bei Fehlern kein automatischer erneuter Versuch). Benachrichtigungen folgen der HA-Systemsprache oder der gewählten Sprache pro Person. Aufgabeninhalte werden nicht übersetzt. Keine Testnachricht automatisch versendet.

## Statistik und Aufgabenverteilung (0.1.8)

Statistik für aktuelle Kalenderwoche oder 4/12 Kalenderwochen einschließlich der aktuellen Woche. Grundlage ist der geplante Aufgabentag, nicht der Erledigungszeitpunkt. Geplante Minuten enthalten offene und erledigte, nicht ausgesetzte Vorkommen. Ist-Zeit wird bei erledigten Aufgaben freiwillig manuell eingetragen (1–1440 Minuten; leer = nicht erfasst), nie geschätzt. Wiederöffnen entfernt Ist-Zeit und Erledigungszeitpunkt. Alle angemeldeten Haushaltsnutzer können wie beim Abhaken die Ist-Zeit ändern. Die Historie zeigt bis zu 100 erledigte Vorkommen je Zeitraum; vorhandene Aufbewahrung der Wochen bleibt unverändert. Die automatische Verteilung minimiert die projizierte relative Auslastung anhand Wochenbudgets; ohne Budget gilt für den Vergleich der Durchschnitt der gesetzten Budgets bzw. gleiche Gewichtung ohne Budgets. Bei Gleichstand zählt die relative historische Last (vier Wochen; erfasste Ist-Zeit bei erledigten Aufgaben, sonst Planzeit), danach zeitlicher Abstand. Wochenbudgets bleiben Obergrenzen für automatische Zuweisung. Bestehende Pläne werden durch das Update nicht automatisch neu verteilt. Festzuordnung, Verfügbarkeit und manuelle Änderungen bleiben maßgeblich.

## Qualitätssicherung (0.1.9)

ISO-Kalenderwochen auch zum Jahreswechsel korrigiert. Eine erstmals erzeugte Woche wird ab heute geplant, nicht rückwirkend. Reine Personen-Namensänderungen, HA-Verknüpfungen und Erinnerungseinstellungen verteilen keine bestehenden Termine neu. Offene zukünftige Einträge erhalten aktualisierte Namen. Bei konkurrierenden Änderungen bleibt der Entwurf erhalten; er kann nach ausdrücklicher Bestätigung neu geladen werden. Die Formularprüfung umfasst auch ausgeblendete Bearbeitungsbereiche. Automatisches Aktualisieren pausiert bei fokussierten Steuerelementen. Kein neuer Datenbankaufbau; bisherige Daten bleiben kompatibel. Tests: `python -m unittest discover -s tests -v`, `node --test tests/ui.test.mjs`.
