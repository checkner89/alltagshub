# Haushalt Planer 0.1.1 – Testversion

Lokaler Haushaltsplaner für Home Assistant.

## Marketplace-Installation

In Home Assistant unter Einstellungen > Marketplace das öffentliche Repository `checkner89/haushalt-planer` als Integration hinzufügen, installieren und Home Assistant neu starten. Anschließend unter Geräte & Dienste die Integration hinzufügen.

## Manuelle Installation und Hinweise

1. Sicherung von Home Assistant erstellen.
2. ZIP entpacken; den Ordner `custom_components/haushalt_planer` nach `/config/custom_components/haushalt_planer` kopieren. Der Ordner `/config` ist das Verzeichnis mit `configuration.yaml`.
3. Home Assistant neu starten.
4. Einstellungen > Geräte & Dienste > Integration hinzufügen > Haushalt Planer. Bestätigen.
5. Menü Haushalt öffnen. Unter Einstellungen Personen und Aufgaben anlegen, verfügbare und erlaubte Wochentage angeben und speichern.

Alle angemeldeten HA-Nutzer sehen die gemeinsame Liste und dürfen Aufgaben abhaken. Nur HA-Administratoren ändern Stammdaten oder Zuweisungen. Die Daten bleiben lokal in HA Storage. Keine externen Dienste. Neue Wochen werden beim Start der Integration, täglich um 00:05 Uhr (HA-Zeitzone) und beim Öffnen/Abfragen der Übersicht erstellt. Gültige manuelle Zuweisungen bleiben bei einer Neuplanung erhalten. Bei erstmaliger Einrichtung mitten in der Woche wird nur der Rest der Woche geplant; wenn nicht genügend erlaubte Tage verbleiben, können weniger Vorkommen erscheinen. Nicht zuweisbare Vorkommen werden als solche angezeigt. Die automatische Zuweisung ist eine heuristische Verteilung nach Minuten, Tagesverfügbarkeit und vergangenen Wochen als Gleichstandsentscheidung; manuelle Änderungen dürfen hiervon abweichen. Noch keine Push-Nachrichten, HA-Entitäten, individuellen Benutzerrechte, Kalenderanbindung oder Intervalle länger als eine Woche. Vollständig verpasste Wochen während eines HA-Ausfalls werden nicht nachträglich erstellt. Beim Entfernen der Integration bleiben lokale Daten für eine spätere Neuinstallation erhalten. Version 0.1.0 wurde in einer HA-Instanz geladen und ihre API geprüft. Version 0.1.1 ist eine Testversion.
