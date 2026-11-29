# Alltagshub für Home Assistant

<img src="https://raw.githubusercontent.com/checkner89/haushalt-planer/main/assets/alltagshub.svg" alt="Alltagshub" width="120" height="120" />

**Dein Alltag. Dein Zuhause. Alles an einem Ort.**

[![Quality checks](https://github.com/checkner89/haushalt-planer/actions/workflows/quality.yml/badge.svg)](https://github.com/checkner89/haushalt-planer/actions/workflows/quality.yml)
![Version](https://img.shields.io/badge/Version-0.4.1-115e55)
![Home Assistant](https://img.shields.io/badge/Home%20Assistant-2026.11%2B-41BDF5)
![Languages](https://img.shields.io/badge/Sprachen-DE%20%7C%20EN-52766c)

Alltagshub ist dein zentraler Organisationsbereich direkt in Home Assistant. Plane Aufgaben, verteile Verantwortung fair und behalte im Blick, was zu Hause ansteht. Die Integration verbindet deinen Alltag mit deinem Smart Home – lokal, übersichtlich und ohne zusätzliche Anmeldung.

**Aktuell: Version 0.4.1.** Alltagshub hieß zuvor Haushalt Planer. Einkaufsliste, Vorratsverwaltung, Rezeptbibliothek und Essensplanung mit optionaler Mela-Kalenderanbindung sind verfügbar. Zutatenabgleich und Raumverwaltung sind verfügbar.

## ✨ Funktionen

| Bereich | Was du damit machen kannst |
| --- | --- |
| Essensplan | Gemeinsamer Wochenplan mit Rezeptzuordnung, Portionen, Freitext und optionalem externen Kalender (nur Lesen). |
| Rezepte | Eigene Rezeptbibliothek, Favoriten, Suche, Bilder, einfache Portionsumrechnung und Mela-Dateiaustausch. |
| Vorrat | Bestände, Mindestmengen, Lagerorte, Einheiten, Datumsangaben und Fehlmengen zur lokalen Einkaufsliste. |
| Einkauf | Gemeinsame lokale Liste mit Mengen, Kategorien und Notizen; optional direkte HA-To-do-Liste. |
| Kalender | Wochenübersicht mit Tagesauswahl, Heute-Sprung und bis zu zwölf Wochen vor/zurück. |
| Aufgabenbibliothek | Aufgaben mit Name und optionaler Beschreibung anlegen, auch ohne Termin, Dauer oder Person. |
| Automatische Planung | Täglich, wöchentlich, alle 1–52 Wochen oder monatlich; flexible Wochentage und Zuständigkeiten. |
| Faire Verteilung | Individuelle Wochenbudgets, Verfügbarkeiten und historische Belastung berücksichtigen. |
| Personen | HA-Personen übernehmen, Urlaub, Abwesenheiten und Homeoffice-Tage hinterlegen. |
| Smart Home | Aufgaben durch einen ausdrücklich konfigurierten Zustandswechsel automatisch abschließen. |
| Kalenderanbindung | Bereits in HA integrierte Kalender als Verfügbarkeitsinformation nutzen. |
| Erinnerungen | Individuelle Tagesübersicht und optionale Abend-Pushs über die Companion App. |
| Statistik | Geplanter Aufwand, freiwillig erfasste Ist-Zeit und Historie für 1, 4 oder 12 Wochen. |
| Einstellungen | Start-Guide, unabhängige Zeiterfassungsoptionen, optionaler Passwortschutz und bestätigter Datenreset. |
| Design | Responsive Oberfläche mit dezenter Petrol-/Salbeipalette, automatischem Hell-/Dunkelmodus und DE/EN. |

## 🚀 Installation & Einrichtung

### 1. Über den Marketplace (empfohlen)

1. Öffne in Home Assistant **Einstellungen → Marketplace**.
2. Füge das öffentliche Repository `checkner89/haushalt-planer` als benutzerdefiniertes Repository vom Typ **Integration** hinzu.
3. Wähle Alltagshub (bei älteren Installationen Haushalt Planer) und lade es herunter.
4. Starte Home Assistant neu.
5. Öffne **Einstellungen → Geräte & Dienste → Integration hinzufügen** und suche nach **Alltagshub**.
6. Optional kannst du bei der Einrichtung ein zusätzliches Passwort für die Einstellungen setzen.
7. Öffne **Alltagshub** in der Seitenleiste.

Keine manuellen Helfer oder Einträge in der configuration.yaml erforderlich. Die Integration ist derzeit als Custom Repository verfügbar; eine Aufnahme in den offiziellen Standardkatalog wird nicht behauptet.

### 2. Bestehende Installation aktualisieren

Vor einem Update empfiehlt sich eine HA-Sicherung. Lade die neue Version über den Marketplace herunter und starte HA neu. Das Repository, die Integrations-ID `haushalt_planer`, die Panel-URL und der lokale Datenspeicher bleiben unverändert. Eine Neuinstallation ist nicht nötig. Ein individuell vergebener Integrationstitel wird nicht überschrieben.

### 3. Manuelle Installation

Alternativ kannst du den Ordner `custom_components/haushalt_planer` aus diesem Repository nach `/config/custom_components/haushalt_planer` kopieren. Danach HA neu starten und die Integration hinzufügen.

## 📖 Bedienungsanleitung

### Start-Guide

Beim ersten Öffnen führt dich der Assistent als HA-Administrator durch vier Schritte: Allgemein, Personen, Aufgaben und Planung. Du kannst ihn überspringen, später erneut starten und vorhandene Daten weiterverwenden. Passwortänderungen werden separat gespeichert.

### Demo & Aufgabenvorlagen

Im Einrichtungsassistenten (Allgemein) oder später unter Einstellungen → Allgemein kannst du die Demo starten. Sie zeigt einen separaten interaktiven Beispielkalender, Aufgaben und Statistiken. Alle Demo-Änderungen bleiben ausschließlich im Browser-Arbeitsspeicher; echte Daten, Entwürfe, Geräte und Erinnerungen bleiben unberührt. Beim Verlassen oder Neuladen endet die Demo. Unter Aufgaben → Bearbeiten findest du 63 Vorlagen aus acht Kategorien, mit Suche, Kategorienfilter und Dropdown. Eine gewählte Vorlage übernimmt nur Name und Beschreibung in den Entwurf; sie ist zunächst nicht eingeplant. Bereits vorhandene Vorlagen sind deaktiviert. Speichere anschließend wie gewohnt.

### Einkaufsliste

Unter Einkauf kannst du Artikel mit Menge, Kategorie und optionaler Notiz anlegen, bearbeiten, abhaken und löschen. Zehn Kategorien sorgen für eine sortierte Liste. Erledigte Artikel können gesammelt entfernt werden. Die lokale Liste wird gemeinsam in Alltagshub gespeichert. Alternativ wählst du eine vorhandene HA-To-do-Liste im Dropdown: Artikel hinzufügen, abhaken und löschen wirkt direkt auf diese Liste über die nativen todo-Aktionen mit deinem HA-Konto. Die externe Ansicht nutzt die von HA bereitgestellten Artikel; lokale Kategorien und Mengen stehen dort nicht separat zur Verfügung. Die Listen bleiben getrennt, es gibt keine automatische Kopie oder Synchronisierung. Unter Allgemein kann das Modul ausgeblendet werden, ohne interne Daten zu löschen. Der bestätigte Alltagshub-Datenreset entfernt auch interne Einkaufsartikel, jedoch niemals externe HA-Listen.

### Vorratsverwaltung

Das Modul verwaltet bis zu 500 lokale Vorratsartikel mit Bestand, Mindestmenge, Einheit, Kategorie, Lagerort, optionalem Haltbarkeitsdatum und Notiz. Suche und Filter zeigen niedrige Bestände oder Datumsangaben bis sieben Tage im Voraus einschließlich vergangener Daten. Die Anzeige ist keine Beurteilung der Genießbarkeit. Fehlmengen können ausdrücklich zur internen Einkaufsliste hinzugefügt werden; ein bereits offener gleichnamiger Artikel verhindert doppelte Übernahme. Keine automatische Änderung externer HA-Listen oder Bestände. Einheiten werden strukturiert gespeichert, als Grundlage für späteren Zutatenabgleich. Das Modul kann ohne Datenverlust deaktiviert werden; der bestätigte Datenreset löscht auch Vorräte. Der Zutatenabgleich nutzt die gespeicherten Bestände.

### Rezepte & Mela

Rezepte manuell anlegen, bearbeiten, suchen und als Favoriten markieren. Mela-Dateien (.melarecipe JSON / .melarecipes ZIP) bis 500 MiB importieren; maximal 2.000 Rezepte, 1 GiB entpackte Rezeptdaten und 64 MiB je Rezept. Die Übertragung erfolgt blockweise, die Verarbeitung zeigt die Anzahl bearbeiteter Rezepte. Fehlerhafte Einzelrezepte werden übersprungen und im Bericht ausgewiesen. Bereits vorhandene Mela-IDs behalten ihre Texte, fehlende Bilder können beim erneuten Import ergänzt werden. JPEG/PNG-Bilder werden separat im privaten Konfigurationsordner alltagshub_media gespeichert, mit maximal 1600 Pixeln Kantenlänge als JPEG optimiert und kleinen 240-Pixel-Vorschaubildern. Maximal 10 Bilder je Rezept, 20 MiB Eingangsbild, 1 GiB Medienbudget; mindestens 128 MiB freier Speicher bleiben reserviert. Bilder werden nur über authentifizierte HA-Websocket-Aufrufe geliefert. Die Übersicht lädt jeweils 24 Rezepte; Detailbilder werden erst beim Öffnen nachgeladen. Export einzelner Rezepte enthält die optimierten Bilder. Die lokale HA-Sicherung sollte den privaten Medienordner einschließen. Keine Live-Synchronisation mit Mela. Der bestätigte Datenreset entfernt die lokalen Rezepte und zugehörigen Medien. Die Mengenanzeige skaliert nur einfache Zahlen mit bekannten Einheiten bei eindeutig numerischer Portionsangabe; andere Angaben bitte prüfen.

### Essensplanung & Mela-Kalender

Unter Küche → Essensplan kannst du Mahlzeiten für sieben Tage planen, Wochen wechseln, eigene Gerichte eintragen oder Rezepte aus der durchsuchbaren Bibliothek auswählen. Vier Mahlzeitentypen (Frühstück, Mittagessen, Abendessen, Snack), 1–100 Portionen und eine optionale Notiz pro Eintrag; mehrere Gerichte pro Mahlzeit sind möglich. Die Einträge sind für angemeldete HA-Nutzer gemeinsam verfügbar und lassen sich bearbeiten oder löschen. Es werden höchstens 3.000 lokale Einträge gespeichert. Die Wochenansicht erlaubt ungefähr ein Jahr vor und zurück. Wird ein verknüpftes Rezept gelöscht, bleibt der gespeicherte Gerichtstitel im Essensplan erhalten; die Verknüpfung kann beim Bearbeiten gelöst werden. Unter Allgemein lässt sich das Modul ohne Datenverlust deaktivieren.

Optional: Wähle als Administrator unter Einstellungen → Allgemein einen **bereits in HA verfügbaren, dedizierten Essenskalender** aus (z. B. den in Mela ausgewählten Apple-Kalender, sofern dieser über eine geeignete HA-Kalenderintegration verfügbar ist). Speichere die Einstellungen. Alltagshub ruft für die angezeigte Woche `calendar.get_events` mit dem angemeldeten HA-Nutzer auf und zeigt die Titel der Termine an ihrem Starttag in einem separaten, schreibgeschützten Bereich. Startdaten werden in der HA-Zeitzone ausgewertet; ganztägige Termine behalten ihr Kalenderdatum. Bis zu 500 Kalenderereignisse pro Woche werden berücksichtigt. Bei fehlenden Berechtigungen oder einem nicht erreichbaren Kalender erscheint ein Hinweis, lokale Mahlzeiten bleiben nutzbar. Es gibt keine automatische Zuordnung externer Titel zu Rezepten, keine Änderung von Kalenderterminen und keinen direkten iCloud-Zugriff. Kalenderereignisse werden nicht dauerhaft in Alltagshub gespeichert. Ein tatsächlicher Live-Test mit Mela ist erforderlich. Der Zutatenabgleich berücksichtigt lokal geplante, mit Rezepten verknüpfte Mahlzeiten.

### Räume & Aufgaben

Lege unter Verwaltung → Einstellungen → Allgemein bis zu 100 Räume oder Außenbereiche an. Speichere die Einstellungen. Unter Aufgaben kannst du jedem Eintrag optional einen Raum zuordnen. Auch beim Übernehmen einer Aufgabenvorlage ist die Raumwahl möglich: dieselbe Vorlage kann für unterschiedliche Räume separat übernommen und geplant werden. Im Kalender und in der Aufgabenbibliothek sind Räume sichtbar und filterbar. Die Raumverwaltung ist lokal und unabhängig von HA-Bereichen. Umbenennungen verändern keine bestehende Aufgabenverteilung; vergangene und erledigte Einträge behalten ihre bisherige Raumbezeichnung. Beim Entfernen eines Raums bleiben Aufgaben nach Bestätigung ohne Raum erhalten.

### Zutatenabgleich

Unter Küche → Essensplan → Zutatenabgleich berechnest du den Bedarf der angezeigten Woche. Die Berechnung verwendet eindeutig numerische Portionsangaben und Zutatenzeilen wie `250 g Reis`, `1 l Milch` oder `2 Stück Eier`. Massen und Volumen werden jeweils in g bzw. ml umgerechnet, aber nie ineinander. Die Zuordnung erfolgt nach exakten, normalisierten Produktnamen und kompatiblen Einheiten. Unklare Mengen, nicht erkannte Einheiten, fehlende Portionsangaben und Gerichte ohne verknüpftes Rezept erscheinen zur manuellen Prüfung. Externe Kalendertermine werden nicht automatisch Rezepten zugeordnet. Bestände werden nicht verbraucht oder anhand von Haltbarkeitsdaten bewertet. Bestätige die Übernahme eindeutiger Fehlmengen auf die interne Einkaufsliste. Bereits offene gleichnamige Artikel werden nicht verändert oder doppelt angelegt; deren Mengen sowie gleichnamige Zutaten mit unterschiedlichen Einheiten bitte prüfen. Keine externen Listenänderungen. Die Berechnung ist eine Planungshilfe, keine Garantie für vollständige Zutatenlisten.

### Kalender

Die Startseite zeigt den Wochenkalender, Aufgabenfortschritt und offene Aufgaben. Mit den Pfeilen wechselst du zwischen Wochen; mit Heute springst du zum aktuellen Tag. Wähle einen Tag aus oder zeige die gesamte Woche. Vergangene Wochen zeigen gespeicherte Einträge, zukünftige Wochen unverbindliche Vorschauen. Beide sind in der Kalenderansicht schreibgeschützt.

Offene Aufgaben der laufenden Woche können Administratoren auf erlaubte verbleibende Tage verschieben, Zuständigkeiten tauschen oder einzelne Vorkommen aussetzen und reaktivieren. Am Desktop funktioniert Verschieben auch über den Ziehgriff. Auf Touch-Geräten steht das Aufgabenmenü zur Verfügung.

### Aufgaben & Planung

Unter Aufgaben kannst du mit einem Namen und einer optionalen Beschreibung eine Aufgabe anlegen. Erst im separaten Bereich Planung entscheidest du, ob sie in den Wochenplan aufgenommen wird. Dort stellst du Wiederholung, erlaubte Tage und – sofern aktiviert – die geplante Dauer ein. Die Zuständigkeit kann automatisch verteilt oder fest vorgegeben werden.

Neue Wochen werden beim HA-Start, täglich um 00:05 Uhr und beim Abrufen erzeugt. Eine erstmalig mitten in der Woche angelegte Woche enthält nur verbleibende Tage; dadurch können weniger Vorkommen als vorgesehen entstehen. Vergangene und erledigte Aufgaben bleiben bei einer Neuplanung erhalten. Nicht zuweisbare Aufgaben bleiben sichtbar.

### Personen & Verfügbarkeit

Lege Personen selbst an oder übernimm bereits vorhandene HA-Personen. Konfiguriere verfügbare Wochentage, Wochenbudget (0 = unbegrenzt), Abwesenheitszeiträume und optional Homeoffice-Tage. Das Budget ist bei automatischer Zuweisung eine Obergrenze; manuelle Änderungen können davon abweichen. Die Planung nutzt eine Heuristik und garantiert keine mathematisch optimale Verteilung.

### Smart-Home-Verknüpfungen (optional)

Unter Planung kannst du eine HA-Entität mit einer geplanten Aufgabe verbinden und den exakten vorherigen und neuen Zustand hinterlegen. Nur ein entsprechender Zustandswechsel kann eine offene Aufgabe für heute erledigen. Beispiel: Ein geeignetes Erfolgssignal eines Saugroboters für Staubsaugen. `cleaning → docked` bedeutet nicht bei jedem Gerät eine erfolgreiche Reinigung; prüfe daher dein tatsächliches Erfolgssignal. Alltagshub startet keine Geräte.

### Externe Kalender & Homeoffice (optional)

Wähle pro Person einen bereits eingebundenen HA-Kalender. Ganztägige Termine und Tage, deren belegte Minuten die konfigurierte Grenze erreichen, blockieren die automatische Zuweisung. Überlappende Termine werden nicht doppelt gezählt. Homeoffice-Tage werden bei sonst gleichwertiger Planung bevorzugt.

Die Kalender werden beim Start und alle 30 Minuten bis 91 Tage im Voraus ausgelesen. Nur blockierte Tage werden gespeichert, keine Termintitel oder Beschreibungen. Bei Abfragefehlern bleibt der letzte gültige Stand bestehen; ohne gültigen Stand wird keine zusätzliche Kalenderblockade angenommen. Es werden keine Termine erstellt oder verändert.

### Erinnerungen (optional)

Aktiviere unter Personen → Bearbeiten → Erinnerungen ein Companion-App-Gerät und wähle deine Uhrzeiten. Die Tagesübersicht enthält offene Aufgaben für heute, die optionale Abendübersicht auch ältere offene Aufgaben. Bei leerer Liste oder hinterlegter Abwesenheit wird keine Nachricht gesendet. Je Person und Typ gibt es höchstens einen Versandversuch pro Tag; HA muss zur eingestellten Minute laufen. Ausgefallene Erinnerungen werden nicht nachgeholt.

### Statistiken & Zeiterfassung

Sieh geplante Minuten, erledigte Aufgaben, freiwillig erfasste Ist-Zeiten und Personenverteilung für die aktuelle Woche bzw. vier oder zwölf Wochen. Die Auswertung nutzt den geplanten Aufgabentag. Nicht erfasste Ist-Zeiten werden nicht geschätzt. Pro Zeitraum werden bis zu 100 erledigte Einträge angezeigt. Die bisherige Aufbewahrung der gespeicherten Wochen gilt unverändert.

Unter Einstellungen → Allgemein kannst du geplante und tatsächliche Zeiteingabe unabhängig voneinander deaktivieren. Bei ausgeschalteter Planzeiteingabe wird für neue Planaufgaben intern eine Standarddauer von 20 Minuten verwendet. Bereits erfasste Zeiten bleiben erhalten.

### 🔐 Sicherheit & Daten

Alltagshub verwendet deine vorhandene HA-Anmeldung. Alle angemeldeten HA-Nutzer dürfen die gemeinsamen Aufgaben sehen und abhaken. Änderungen an Stammdaten und Einstellungen erfordern HA-Administratorrechte; optional schützt ein zusätzliches Passwort die Einstellungen. Es wird gesalzen und gehasht gespeichert, nicht im Klartext. Die Freigabe läuft nach 15 Minuten ab; wiederholte Fehlversuche werden begrenzt.

Unter Allgemein → Alle Daten löschen kannst du den Haushaltsbereich nach ausdrücklicher Eingabe von `RESET` zurücksetzen. Aufgaben, Personen, Historie, Zeiten und Verknüpfungen werden gelöscht, Funktionsoptionen zurückgesetzt. Passwortschutz, HA-Integration, Geräte, Kalendertermine und externe Sicherungen bleiben erhalten. Die Wiederherstellung erfordert eine vorherige Sicherung.

### 🎨 Erscheinungsbild & Sprache

Die Oberfläche nutzt ruhige Petrol- und Salbeitöne, warme neutrale Flächen und sparsame Akzente. Der Hell-/Dunkelmodus folgt Home Assistant (mit System-Fallback). Die Sprache folgt dem HA-Benutzerprofil automatisch (Deutsch oder Englisch; andere Sprachen nutzen Englisch). Eigene Namen, Aufgaben und Beschreibungen werden nicht übersetzt.

## 🧩 Roadmap

Alltagshub wächst schrittweise über die Haushaltsorganisation hinaus. Folgende Module sind **geplant und noch nicht verfügbar**:

- Erweiterte Zutatenzuordnung und Einheiten
- Hauswartung und wiederkehrende Erinnerungen
- Individuelle Dashboards, native HA-Entitäten und Automatisierungen
- Datenexport, Import und Sicherungsfunktionen

## Support & Entwicklung

Alltagshub befindet sich in aktiver Entwicklung. Fehler oder Ideen gerne über [GitHub Issues](https://github.com/checkner89/haushalt-planer/issues) melden. Details zu Änderungen stehen im [Changelog](CHANGELOG.md). Die automatisierte Testpipeline prüft Python und JavaScript; sie ersetzt keine Live-Abnahme in deiner individuellen HA-Installation.

[English overview](README.en.md) · [Changelog](CHANGELOG.md) · [Quality checks](https://github.com/checkner89/haushalt-planer/actions)

## ☕ Projekt unterstützen

Alltagshub ist kostenlos. Wenn dir die Integration den Alltag erleichtert und du die weitere Entwicklung unterstützen möchtest, freue ich mich über einen Kaffee. Jede Unterstützung ist freiwillig – alle Funktionen bleiben kostenlos.

[![Buy me a coffee](https://img.shields.io/badge/Buy%20me%20a%20coffee-FFDD00?style=flat&logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/christophht)

[Jetzt einen Kaffee spendieren](https://buymeacoffee.com/christophht)

Die Hauptnavigation ist auf vier Gruppen reduziert: Haushalt, Einkauf (inkl. Vorrat), Küche (Rezepte und Essensplan) und Verwaltung (Personen, Statistik, Einstellungen). Deaktivierte Module werden ausgeblendet.

### Stabilität & Performance (0.2.9)

Automatische Aktualisierungen pausieren während aktiver Bearbeitungen. Ein berechneter Zutatenbericht bleibt bei unverändertem Datenstand erhalten; bei zwischenzeitlichen Änderungen muss neu berechnet werden. Die Übernahme prüft die Revision auch serverseitig. Die Rezeptwahl im Essensplan lädt keine Vorschaubilder. Mobile Layouts, lange Namen, Fokusmarkierungen und Touch-Flächen wurden gezielt überarbeitet. Ein Sprachwechsel unterbricht keinen laufenden Import. Die automatisierten Tests ersetzen keine vollständige Browser- oder Live-HA-Prüfung.

### Hauswartung (0.3.0)

Unter Haushalt → Hauswartung verwaltest du wiederkehrende Wartungen und einmalige Fristen. Acht optionale Vorlagen, sieben Kategorien, nächste Fälligkeit, Intervall in Tagen/Wochen/Monaten/Jahren, Raum, optionale HA-Entität und Notiz. Fristen sind selbst festzulegen, etwa nach Herstellerangaben. Die Übersicht zeigt überfällige, innerhalb von 30 Tagen fällige und geplante Wartungen. Filter nach Status und Raum. Erledigung mit tatsächlichem Datum und optionaler Notiz dokumentieren; das nächste Intervall beginnt am Erledigungsdatum (Monatsende wird angepasst). Einmalige Fristen werden abgeschlossen. Archivieren statt Löschen erhält die Historie; Wiederherstellen reaktiviert nur nicht abgeschlossene Einträge. Bis zu 200 Wartungen einschließlich archivierter Einträge und die letzten 200 Erledigungen pro Wartung werden gespeichert. Die Historie zeigt Datum, ursprüngliche Fälligkeit, Bezeichnung, Raum, Entität und HA-Benutzername als Dokumentation. Alle angemeldeten HA-Nutzer können das gemeinsame Modul nutzen. Geräteverknüpfungen sind rein informativ; keine Steuerung, automatische Erledigung oder Push-Erinnerung. Entfernte Räume werden bei Wartungen gelöst; historische Raumbezeichnungen bleiben erhalten. Modul unter Allgemein deaktivierbar, ohne Daten zu löschen. Der bestätigte Datenreset löscht auch Wartungsdaten.

### Datensicherung (0.3.1)

Unter Verwaltung → Einstellungen → Allgemein steht die Datensicherung für HA-Administratoren mit entsperrten Einstellungen bereit. Gesamtsicherung oder einzeln Einkauf, Vorrat, Küche (Rezepte und Essensplan zusammen) und Hauswartung als ZIP herunterladen. Die Sicherung enthält gespeicherte lokale Daten inklusive vorhandener Rezeptbilder, keine Passwort-Hashes, externen Kalenderereignisse oder externen Einkaufslisten. Dateien sind nicht verschlüsselt; bitte sicher aufbewahren. Nicht gespeicherte Entwürfe sind nicht enthalten. Vor einer Wiederherstellung den aktuellen Stand separat sichern. ZIP auswählen, blockweise übertragen und prüfen; Vorschau zeigt Umfang und Anzahl der Einträge. Erst die explizite Eingabe RESTORE ersetzt die enthaltenen Module (kein Merge); bei zwischenzeitlicher Änderung muss erneut geprüft werden. Der bestehende Passwortschutz und der externe Essenskalender bleiben erhalten. Bei einer Gesamtsicherung werden importierte Benachrichtigungen, persönliche Kalenderverknüpfungen und automatische Geräte-Erledigungen deaktiviert; bitte bei Bedarf neu konfigurieren. Bei einer einzelnen Wartungssicherung werden nicht vorhandene Raumverknüpfungen gelöst. Rezeptbilder werden validiert und Vorschaubilder wieder erzeugt. Maximal 1280 MiB ZIP/entpackte Daten, 128 MiB JSON, abhängig von freiem Speicher und Browser-Speicher. Große Downloads vorzugsweise am Desktop. Sitzungen verfallen nach 15 Minuten Inaktivität; die zusätzliche Passwortfreigabe gilt weiterhin 15 Minuten. Keine automatische Sicherung oder native HA-Wiederherstellung. Es werden nur Alltagshub-Daten zurückgespielt.

### Persönliche Startseite (0.3.2)

Alltagshub öffnet standardmäßig die Tagesübersicht unter Haushalt → Startseite. Sechs Karten zeigen offene Aufgaben des heutigen Tages, überfällige Aufgaben, lokal geplante Mahlzeiten, überfällige bzw. innerhalb von 30 Tagen fällige Wartungen, offene interne Einkaufsartikel und Vorräte unter Mindestbestand. Jede Karte enthält die Gesamtzahl, bis zu fünf Einträge und einen direkten Einstieg in das jeweilige Modul. Externe Kalender- und Einkaufslisteneinträge werden auf der Startseite nicht aggregiert. Deaktivierte Module werden ausgeblendet. Unter Ansicht anpassen lassen sich Karten ein-/ausblenden, mit Pfeiltasten sortieren, Aufgaben auf eine Person filtern und die Startansicht (Startseite oder Kalender) festlegen. Jede HA-Anmeldung besitzt ihre eigene serverseitig gespeicherte Ansicht; sie gilt auf allen Geräten mit demselben Konto. Keine Administratorrechte nötig. Der Personenfilter ist eine Darstellungshilfe, keine Zugriffsbeschränkung. Persönliche Ansichten liegen getrennt vom gemeinsamen Datenbestand und sind nicht Bestandteil der Alltagshub-ZIP-Sicherung; ein Haushaltsreset verändert sie nicht. Nicht mehr vorhandene Personen werden automatisch als Alle Personen behandelt.

### Native Home-Assistant-Entitäten (0.3.3)

Nach dem Neustart findest du unter Einstellungen → Geräte & Dienste → Alltagshub neun Sensoren und drei Binärsensoren. Die Entitäten sind schreibgeschützt, besitzen stabile Unique-IDs und werden bei gespeicherten Änderungen sowie beim Tageswechsel aktualisiert. Die vorgeschlagenen Entity-IDs können bei Namenskonflikten abweichen; HA-Umbenennungen bleiben erhalten. Keine Automatisierungen, Helfer oder Lovelace-Karten werden automatisch erstellt.

| Vorgeschlagene Entity-ID | Bedeutung |
|---|---|
| `sensor.alltagshub_offene_aufgaben` | Offene Aufgaben der aktuellen Woche und nicht erledigte ältere Aufgaben |
| `sensor.alltagshub_aufgaben_heute` | Heute fällige offene Aufgaben |
| `sensor.alltagshub_uberfallige_aufgaben` | Offene Aufgaben vor dem heutigen Datum |
| `sensor.alltagshub_einkaufsartikel` | Offene interne Einkaufsartikel |
| `sensor.alltagshub_niedrige_vorrate` | Vorratsartikel unter Mindestbestand |
| `sensor.alltagshub_fallige_wartungen` | Heute fällige und überfällige aktive Wartungen |
| `sensor.alltagshub_nachste_mahlzeit` | Erstes geplantes lokales Gericht ab heute; standardmäßig deaktiviert (Rezeptname in HA-Historie) |
| `sensor.alltagshub_nachste_mahlzeit_datum` | Datum dieses Gerichts |
| `sensor.alltagshub_erledigungsquote` | Anteil erledigter nicht übersprungener Aufgaben der aktuellen Woche, einschließlich geplanter zukünftiger Aufgaben |
| `binary_sensor.alltagshub_aufgaben_uberfallig` | Mindestens eine überfällige Aufgabe |
| `binary_sensor.alltagshub_vorrate_niedrig` | Mindestens ein Artikel unter Mindestbestand |
| `binary_sensor.alltagshub_wartung_fallig` | Mindestens eine heute fällige oder überfällige Wartung |

Die Mahlzeiten haben keine Uhrzeiten oder Erledigungsstatus; der erste Mahlzeitentyp des aktuellen Tages bleibt bis zum Tageswechsel maßgeblich. Wenn keine Mahlzeit geplant ist oder keine Aufgabe zur Berechnung der Quote vorhanden ist, lautet der Wert unbekannt. Deaktivierte Module liefern nicht verfügbar statt Null. Die Sensoren bilden den gemeinsamen Haushalt ab, nicht den persönlichen Dashboard-Filter. Keine externen Kalender oder Einkaufslisten und keine personenbezogenen Listenattribute. Zahlen und aktivierte Rezeptnamen können im HA-Recorder gespeichert werden; der Rezeptname lässt sich in der Entitätenverwaltung aktivieren oder deaktivieren. Die drei Binärsensoren und numerischen Sensoren können in eigenen Automatisierungen verwendet werden. Die IDs in der tatsächlichen Entitätenverwaltung prüfen.

### Native HA-Räume und Etagen (0.3.4)

Unter Verwaltung → Einstellungen → Allgemein → Räume → HA-Bereiche laden können Administratoren mit entsperrten Einstellungen vorhandene HA-Bereiche einschließlich Etagen anzeigen und einzeln übernehmen. Gleichnamige Räume bitte über den HA-Bereich-Selektor verknüpfen, nicht neu anlegen. Ein HA-Bereich kann nur einem lokalen Raum zugeordnet werden. Lokale IDs, Aufgaben und Wartungsverknüpfungen bleiben beim Verknüpfen erhalten. Namen können explizit aus HA übernommen werden; Etagenmetadaten werden beim Speichern anhand der Registry aktualisiert. Nicht mehr vorhandene HA-Bereiche bleiben lokal bestehen und können gelöst oder neu verknüpft werden. Kein automatischer Import oder Löschabgleich. Unter Aufgabenplanung und Hauswartung können passende Entitäten über Geräte nach Raum sortieren gruppiert werden; eine explizite Entitätszuordnung hat Vorrang vor der Gerätezuordnung. Nur lesbare, aktive HA-Entitäten werden vorgeschlagen. Andere Entitäten bleiben auswählbar. Bestehende Geräteverknüpfungen werden nicht verändert. HA-Registries werden ausschließlich gelesen. Gesamtsicherungen enthalten die lokalen HA-Bereichsreferenzen; auf einem anderen HA-System müssen sie gegebenenfalls neu zugeordnet werden.

### Benachrichtigungszentrale (0.3.5)

Unter Verwaltung → Einstellungen → Allgemein → Benachrichtigungszentrale sind alle persönlichen Push-Einstellungen zusammengefasst. HA-Administratoren wählen pro Person das Companion-App-Gerät, Sprache, tägliche Versandzeit und optional eine Abenderinnerung für offene eigene Aufgaben. Die Tagesnachricht kann eigene heutige Aufgaben, heute fällige/überfällige Wartungen, Vorräte unter Mindestbestand, MHD-Prüfhinweise (positive Bestände, Datum abgelaufen oder in den nächsten drei Tagen) und eine Zusammenfassung der eigenen offenen Aufgaben, internen Einkaufsartikel und lokalen Mahlzeiten des Tages enthalten. Haushaltsweite Inhalte können persönliche Daten enthalten. Deaktivierte Module werden ausgelassen. MHD-Hinweise sind keine Aussage zur Lebensmittelsicherheit. Neue Inhalte sind standardmäßig aus; vorhandene Erinnerungen behalten ihre Einstellungen. Ruhezeiten optional, auch über Mitternacht; innerhalb der Ruhezeit oder einer hinterlegten Abwesenheit entfällt der Versand, ohne Nachholen. Pro Person und Meldungstyp maximal ein Versandversuch am Tag; gleiche Versandzeit fasst beide Typen zusammen. Der Versuch wird vor Aufruf der Notify-Aktion gespeichert, damit Neustarts keine Wiederholung auslösen. Fehlgeschlagene oder verpasste Versuche werden nicht automatisch nachgeholt. Bei mehreren Personen mit demselben Gerät können separate persönliche Meldungen eintreffen. Keine automatisch angelegten HA-Automatisierungen; Gesamtrestore deaktiviert importierte Erinnerungen weiterhin.

### Modulübergreifender Demo-Modus (0.3.6)

Über „Demo ausprobieren“ direkt unter der Navigation (auch ohne Administratorrechte) oder in den allgemeinen Einstellungen öffnest du einen unabhängigen Beispielhaushalt mit Alex und Sam. Zehn Ansichten: Startseite, Kalender, Aufgaben, Statistik, Einkauf, Vorräte, Rezepte, Essensplan, Hauswartung und Verwaltung. Probiere Aufgaben abhaken, Einkaufsartikel hinzufügen/entfernen, Bestände anpassen, Rezeptfavoriten und Portionsskalierung, Mahlzeiten planen und Zutatenfehlmengen auf die Beispiel-Einkaufsliste übernehmen. Wartungen lassen sich als erledigt dokumentieren; eine vereinfachte Historie und Folgetermine werden angezeigt. In der Beispielverwaltung kannst du Räume hinzufügen, Dashboard-Karten ein-/ausblenden sowie Benachrichtigungs- und Sicherungsvorschauen öffnen. Diese Ansichten sind vereinfachte Simulationen, nicht sämtliche produktiven Bearbeitungsfunktionen. Echte Dateiimporte, Exporte, HA-Kalender, Geräteaktionen, native Sensoren und Push-Versand bleiben außerhalb der Demo. Alle Änderungen liegen ausschließlich im Arbeitsspeicher der Browser-Komponente. Zurücksetzen stellt die Beispieldaten wieder her; Verlassen verwirft sie und zeigt die vorherige Ansicht einschließlich bestehender Entwürfe. Keine Demo-Daten werden an HA übertragen. Die Demo benötigt eine geladene Alltagshub-Integration.

### Einmalige Aufgaben (0.4.1)

In der Planung kann die Wiederholung auf Einmalig mit festem Datum eingestellt werden. Verpasste Fälligkeiten werden nach einem HA-Ausfall nachgeholt. Erledigte einmalige Aufgaben wiederholen sich nicht. Eine neue Fälligkeit für einen offenen Termin wird in den Einstellungen gespeichert; dabei beginnt die Checkliste des ersetzten Termins neu. Für eine erneut auszuführende abgeschlossene Aufgabe eine neue Aufgabe anlegen.

### Erweiterte Haushaltsorganisation (0.4.0)

Aufgaben haben eine niedrige, normale oder hohe Priorität. Die Aufgabenbibliothek lässt sich danach filtern. Je Aufgabe können bis zu 30 eindeutige Checklistenpunkte definiert werden. Jeder geplante Termin besitzt seinen eigenen Fortschritt; die Gesamtaufgabe wird weiterhin separat abgeschlossen. Die Priorität verändert nicht die automatische Aufgabenverteilung. Ältere Daten und Sicherungen bleiben kompatibel.

### Speicherbestätigung (0.3.19)

Nach erfolgreichem Speichern der Einstellungen erscheint ein Dialog mit Häkchen und OK. Bei einem Fehler bleiben Änderungen zur Korrektur erhalten.

### Kochmodus, Essensplanung und HA-Integration (0.3.18)

Kumulatives Release der Funktionspakete 0.3.16–0.3.18. Der Kochmodus zeigt vorhandene Zubereitungsabsätze einzeln und lässt Zutaten abhaken. Bildschirm aktiv halten funktioniert nur, wenn der Browser die Screen Wake Lock API erlaubt. Offene Zutaten können nach Bestätigung gesammelt auf die interne Einkaufsliste übertragen werden. Exakt gleiche offene Artikel werden übersprungen; abweichende Mengen bleiben getrennt. Rezepte direkt in den Essensplan übernehmen, geplante Portionen wieder öffnen und fehlende Originalportionen optional je Mahlzeit für den konservativen Vorratsabgleich hinterlegen.

Neue native Entitäten: sensor.alltagshub_rezepte, sensor.alltagshub_mahlzeiten_heute, sensor.alltagshub_abgelaufene_vorrate, binary_sensor.alltagshub_einkauf_offen und binary_sensor.alltagshub_vorrate_abgelaufen. Abgelaufen bedeutet Datum vor heute, nicht automatisch ungenießbar. Keine automatische Geräteaktion. Deaktivierte Module liefern keine Werte.

### Rezeptansicht (0.3.15)

Rezeptdetails erhalten ein kompaktes Aktionsmenü, eine abhakbare Zutatenliste und einen Portionsregler. Fehlt die Originalportionenzahl, muss diese für die aktuelle Ansicht eingegeben werden. Änderungen der Portionszahl und Häkchen werden nicht gespeichert; unklare Mengen und Zubereitung bleiben unverändert.

### Aufgabenbibliothek (0.3.14)

Die Aufgabenbibliothek unterstützt Live-Suche nach Name, Beschreibung und Raum sowie kombinierbare Raum- und Planungsstatusfilter. Die Kalenderfilter bleiben unabhängig.

### Einheitliche Dialoge (0.3.13)

Bestätigungen und Ist-Zeit-Eingaben erscheinen im App-Design. Abbrechen und Escape führen keine Änderung aus. RESET und RESTORE erfordern weiterhin die exakte Texteingabe.

### Transfersicherheit (0.3.12)

Einstellungen zeigen den Speicherbereich nur bei tatsächlichen Änderungen; zurückgenommene Änderungen sind wieder sauber. Auf Smartphones sind alle vier Einstellungsreiter ohne horizontales Scrollen sichtbar.

Mela-Importe und Datensicherungen laufen nicht gleichzeitig. Abgelaufene Transfers werden vor dem nächsten Start bereinigt; nur gültige Blöcke verlängern die Sitzung. Der Speicherbedarf großer Backup-Downloads im Browser bleibt unverändert.

### Transfermanagement (0.3.11)

Backup-Uploads können wie Mela-Importe im selben Tab fortgesetzt oder verworfen werden. Fortschritt enthält übertragene und verbleibende MiB. Sitzungen laufen nach 15 Minuten Inaktivität ab; der Download bleibt speichergebunden. Nach erfolgreicher Qualitätssicherung auf `main` werden versionierte GitHub-Releases automatisch veröffentlicht. Der Marketplace übernimmt diese für das Custom Repository beim nächsten Abruf; keine automatische Installation.

### Fortsetzbare Mela-Importe (0.3.10)

Bei unterbrochenen Uploads kann die Übertragung im selben Tab vom zuletzt bestätigten Block fortgesetzt oder verworfen werden. Die Sitzung läuft nach 15 Minuten Inaktivität ab. Ein Neuladen oder Schließen des Tabs verliert die lokale Datei. Bei unbestätigtem Abschluss bitte zuerst die Rezeptliste prüfen.

### Datensicherheit und Importstabilität (0.3.9)

Bei unterbrochener Blockübertragung ist ein einmaliger Wiederholungsversuch möglich, solange dieselbe Sitzung verfügbar ist. Der letzte identische Block wird nicht doppelt gespeichert. Kein automatischer Neuversuch für Importabschluss oder Wiederherstellung.

### Performance und Stabilität (0.3.8)

Weniger Hintergrundaktualisierungen und DOM-Neuaufbauten; ausgeblendete Tabs pausieren. Die UX-Verbesserungen aus 0.3.7 bleiben vollständig erhalten.

### UX- und Designreview (0.3.7)

Acht aufklappbare Gruppen in den allgemeinen Einstellungen: Module und Zeiterfassung, Räume, Benachrichtigungen, Datensicherung, Passwort/Sicherheit, HA-Integration, Einrichtung/Demo und Datenlöschung. Gruppen bleiben bei internen Neudarstellungen geöffnet. Ungültige Eingaben werden auch in geschlossenen Gruppen sichtbar gemacht. Kompakte Navigation auf schmalen Displays, lesbare Eingaben, verbesserte Touch-Bedienung, Fokuswiederherstellung und Schutz von ungespeicherten Vorrats-/Einkaufsangaben. Demo-Einstieg auf der Startseite und in den Einstellungen; ausstehende Rezept-Suchanfragen werden bei Demo-Start verworfen. Die Qualitäts-Pipeline enthält zusätzlich einen Chromium-Browsertest mit simuliertem HA-Backend, DE/EN, hell/dunkel und 320/390/768/1440 px. Er ersetzt keinen Live-HA- oder Safari-Test.
