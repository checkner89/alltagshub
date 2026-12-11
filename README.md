<p align="center"><img src="https://raw.githubusercontent.com/checkner89/alltagshub/main/custom_components/haushalt_planer/brand/icon@2x.png" width="96" height="96" alt="Alltagshub"></p>

<h1 align="center">Alltagshub</h1>

<p align="center">Aufgaben, Mahlzeiten und Termine gemeinsam planen. Direkt in Home Assistant.</p>

<p align="center">
<img src="https://img.shields.io/badge/Version-0.53.0-115e55" alt="Version 0.53.0">
<img src="https://img.shields.io/badge/Home%20Assistant-2026.11%2B-41BDF5" alt="Home Assistant 2026.11+">
<img src="https://img.shields.io/badge/HACS-Custom-41BDF5" alt="HACS Custom">
</p>

<p align="center"><a href="https://github.com/checkner89/alltagshub/blob/main/docs/USER-GUIDE.de.md">Bedienungsanleitung</a> · <a href="https://github.com/checkner89/alltagshub/releases">Releases</a> · <a href="https://github.com/checkner89/alltagshub/blob/main/README.en.md">English</a></p>

Einheitliche Karten, ruhige Akzentfarben, acht Farbpaletten und adaptive Ansichten. Das Design folgt der gewählten Hell-/Dunkel-Einstellung.

## Gestaltung

Neue Aufgaben öffnest du direkt im Aufgabenbereich oder über die Schnellerfassung. Ein einzelnes Formular ersetzt die bisherige Sammelbearbeitung; die Aufgabenbibliothek bietet Suche, Filter, Seiten mit bis zu 25 Aufgaben und individuelle Bearbeitung. Sichtbare ISO-Datumsangaben werden als TT.MM.JJJJ dargestellt.

Heute zeigt zuerst Aufgaben, Termine und Einkauf. Die Desktop-Navigation kann auf Symbole reduziert werden. Die Terminkarte zeigt bis zu drei relevante Termine mit Zeitspanne; Kalender werden direkt dort eingerichtet. Unter **Heute-Karten anpassen** lassen sich optionale Karten lokal ausblenden.

Der Familienplan ist über einen kompakten Einstieg auf Heute erreichbar; die Verwaltung erfolgt im Familienbereich. Aufgabenformulare nutzen die verfügbare Breite, beim Abhaken von Einkaufsartikeln bleibt die Scrollposition erhalten.

Ein gemeinsames Abstands- und Typografiesystem verbindet alle Module. Der Haushaltsfortschritt, Kalenderdaten und Rezeptbilder tragen die visuelle Hierarchie; Navigation, Statuszahlen und Eingaben bleiben zurückhaltend. Alle acht Farbwelten und die bisherige Bedienlogik bleiben erhalten. Die altersgerechten Kinderdashboards behalten ihren eigenen Charakter.

## Neu in 0.53.0 · Einrichtung in vier Schritten, HA-Listen und -Kalender

Beim ersten Öffnen fragt ein Assistent, wer bei euch wohnt (Personen aus Home Assistant sind vorausgewählt), welche Funktionen ihr nutzen wollt, mit welchen Aufgaben ihr anfangt und welche Kalender und welches Bundesland gelten. Danach steht der Wochenplan, gespeichert wird erst mit „Fertig“. Beim Hinzufügen der Integration fragt Alltagshub kein Passwort mehr ab.

Neu ist auch die direkte Verbindung zu Home Assistant: Einkaufsliste und Aufgaben erscheinen als HA-To-do-Listen, Haushalts- und Essensplan als HA-Kalender. Dazu kommen Aktionen wie „Aufgabe erledigen“ und Ereignisse für eigene Automationen, NFC-Tags und Sprachbefehle.

## Neu in 0.52.0 · Kalender auf allen Geräten, ruhiger Essensplan

Deine Kalenderauswahl gilt jetzt für dein Konto auf jedem Gerät, das iPhone zeigt also dieselben Kalender wie der Rechner. Heute zeigt nur noch die heutigen Termine. Der Essensplan bekommt den Wochenkopf des Kalenders, leere Tage sind schmal. Weitere Erklärtexte sind entfernt.

## Neu in 0.51.0 · Ruhiger Kalender mit Ferien und Feiertagen

Der Kalender zeigt die Woche als schlichte Datumsleiste mit Punkten für Aufgaben und Termine, darunter Ferien und Feiertage und dann die Tage mit Uhrzeit links und Titel rechts. Kalenderauswahl und Aktualisieren liegen gesammelt in **Kalender verwalten** am Seitenende. Ferien und Feiertage stellst du einmal für den ganzen Haushalt unter **Einstellungen → Kalender** ein, für alle 16 Bundesländer. Erklärtexte, die nichts zur Bedienung beitragen, sind in der ganzen App entfernt, die Einstellungen sind kompakter. Seit 0.51.1 stehen auch Müllabfuhr und Abholtermine unter **Einstellungen → Kalender**.

## Neu in 0.50.0 · Ausführliche Demo und ein Ort für Startseiten-Einstellungen

Die Demo zeigt jetzt einen vollen Drei-Personen-Haushalt mit Hinweisen, was man auf jeder Seite ausprobieren kann. Person und Startbereich stellst du direkt unter **Ansicht anpassen** ein, Einkaufsartikel lassen sich auf Heute immer abhaken.

## Neu in 0.49.1 · Heute ohne Dopplungen

Die Startseite endet jetzt mit deinen Karten statt mit Schnellerfassung und alten Statuskarten. Neues legst du über das **+** oben an, **Ansicht anpassen** öffnet die Einstellungen direkt unter dem Titel. Die untere Leiste liegt wieder bündig am Rand.

## Neu in 0.49.0 · Aufgeräumte Navigation und Reihenfolge

Seitenleiste und Mehr-Menü zeigen dieselben Bereiche unter denselben Namen, nichts ist mehr unter „Weitere Bereiche“ versteckt. Jede Seite zeigt zuerst den Inhalt und danach Werkzeuge: Termine und Aufgaben stehen oben auf Heute, die Woche vor dem Wochenvorschlag, die Vorratsliste vor dem Formular. „Ansicht anpassen“ öffnet direkt die Heute-Karten.

## Neu in 0.48.1 · Kachel-Design auf allen Seiten

Alle Bereiche haben jetzt große Seitentitel direkt auf dem Hintergrund statt eines Kopf-Kastens. Aktionen sind abgerundete Pillen, Filter teilen sich auf dem Handy eine Zeile, die untere Leiste schwebt über dem Inhalt. Eingeschaltete Modul-Schalter sind wieder klar an der Akzentfarbe zu erkennen, lange Wörter auf Buttons werden sauber getrennt.

## Neu in 0.48.0 · Kachel-Design

Heute zeigt Hinweise zuerst in einer schmalen „Gut zu wissen“-Leiste, die verschwindet, sobald nichts ansteht. Karten nutzen runde, farbig hinterlegte Symbole, Statuszahlen und Schnellaktionen sind Kacheln, Aktionen haben Pillenform. Mahlzeiten aus einem verknüpften Essenskalender wie Mela erscheinen jetzt auch auf Heute. Löschen von Mahlzeiten und Rezepten sowie das Archivieren von Wartungen funktionieren wieder.

## Designstudio · Linen

Die neue Oberfläche orientiert sich am freigegebenen Designstudio-Entwurf: Desktop-Seitenleiste, kompakte dreispaltige Heute-Ansicht und einspaltiger mobiler Kartenaufbau. In den Geräte- bzw. allgemeinen Einstellungen stehen acht Farbwelten und Hell/Dunkel/System zur Auswahl. Die bestehende Farbauswahl bleibt pro HA-Konto und Browser erhalten. Neue Gerätepräferenzen starten mit Linen.


## Neu in 0.46.11 · Einkauf & Navigation

Kompakte Statusleiste und zusammenhängende Einkaufsliste mit Kategorieüberschriften statt einzelner großer Karten. Erledigte Artikel stehen separat.

Symbolmenüs und mobile Direktziele ohne zusätzliche dekorative Pfeile; echte Aufklappbereiche bleiben erkennbar.

Suchvorschläge erscheinen in einer zusammenhängenden, kompakten Liste ohne einzelne Button-Rahmen und werden beim Antippen direkt übernommen. Die Menge lässt sich mit Minus, Plus und direkter Dezimaleingabe einstellen; Einheiten und Freitext bleiben verfügbar. Kompaktere mobile Einkaufsansicht. Menge, Kategorie und Einkaufsziel sind gruppiert; Freitext, eigene Kategorie und Notiz befinden sich unter „Weitere Angaben“.

## Neu in 0.46.9 · Smart Family & Home

Zweiwöchentliche Stundenpläne mit Startdatum als Anker, manuelle Unterrichtsausfälle, personenbezogene Abwesenheiten, optionale HA-Anwesenheitsprüfung für Erinnerungen und ein manueller Urlaubsmodus für Haushalts-Push. Abreise- und Rückkehrchecklisten sowie ein optionaler HA-Binärsensor ergänzen die Familienorganisation. Entwicklungsstand; vollständige CI und Gerätetests noch nicht bestätigt.

## Neu in 0.46.0 · Smart Family & Home: Ferienpause

Stundenplaneinträge können einzeln für die Ferienpause aktiviert werden. In der Familienwoche und der berechtigten Profilübersicht werden betroffene Vorkommen der nächsten sieben Tage als „Entfällt · Schulferien“ gekennzeichnet. Die vorhandene regionale Ferienkalender-Einwilligung und Bundesland-Auswahl werden wiederverwendet; ohne bestätigte Feriendaten bleibt der Status offen. Keine gespeicherten Termine werden gelöscht.

## Neu in 0.45.9 · Familienleben und Alltagsorganisation

Gemeinsame Geburtstage und Jahrestage mit jährlicher Wiederholung, Urlaubsplanung mit Packlistenvorlagen und bearbeitbaren Ausflügen einschließlich vorhandener Komoot-Tourenlinks. In geschützten Familienprofilen: Stundenplan, regelmäßige Aktivitäten und Ferienbetreuung mit täglichen oder wöchentlichen Wiederholungen und eigener Sieben-Tage-Ansicht. Nur ausdrücklich geteilte Anlässe und Reiseinformationen erscheinen in der gemeinsamen Familienwoche.

## Neu in 0.44.9 · Haushaltsanalysen und Ferienkalender

Regionale Schulferien und gesetzliche Feiertage für alle 16 deutschen Bundesländer, getrennt aktivierbar im Kalender und auf der Startseite. Öffentliche Daten von [OpenHolidays API](https://www.openholidaysapi.org/) (ODbL 1.0); ausschließlich Bundesland, Kalenderart und Woche werden übermittelt. Monatsrückblicke, persönliche und gemeinsame Aufgabenanalysen, dokumentierte Plan-Ist-Differenzen, Einkaufsübersicht, getrennte Verbrauchs-/Entsorgungsbuchungen, Vorratshinweise und konfigurierbare Analyseansicht. Keine erfundenen Zeitersparnisse, Preise oder Mental-Load-Scores.

## Neu in 0.43.9 · Intelligente Erinnerungen und Automationen

Wiederkehrende gemeinsame Erinnerungen (täglich, wöchentlich oder zweiwöchentlich), auf morgen verschieben ohne Rhythmuswechsel, Filter im Benachrichtigungscenter und Erinnerungsentwürfe aus Aufgaben, Wartungen, Vorräten und Garantien. Fünf optional aktivierbare Push-Regeln ergänzen die bestehende tägliche Companion-App-Nachricht. Drei neue Sensoren und ein Binärsensor liefern datensparsame Signale für selbst eingerichtete HA-Automationen. Keine automatische Gerätesteuerung.

## Neu in 0.42.9 · Intelligente Haushaltsplanung

Wochenvorschläge mit frei wählbaren Tagen, optionalem Einkaufsbedarf, Ernährungshinweisen und Vorschau für neu geplante Rezepte. Der Kalender markiert mögliche zeitliche Überschneidungen. Aufgabenempfehlungen zeigen Tages- und Wochenbelastung vor einer bestätigten Neuzuweisung. Auf der Startseite erscheinen Hinweise auf offene Zuweisungen und optional ein KI-Tagesbriefing (nur nach Bestätigung, ausschließlich zusammengefasste Anzahlen). Keine automatische Umplanung oder Übernahme von KI-Ergebnissen.

## Neu in 0.41.9 · Familie & Einkauf

Optionales Kinderdashboard in drei Altersstilen, Routinen, Belohnungsanfragen mit Elternfreigabe, lokales Taschengeld mit Wunsch- und Sparzielen sowie gemeinsame Familienaktivitäten. Die Einkaufsliste enthält 5.000 zweisprachige lokale Suchbegriffe und einen Mengenregler mit Einheiten. Die Komoot-Anbindung speichert ausschließlich freiwillig hinterlegte Tourenlinks. Keine Bankanbindung oder Live-Standortverfolgung.

## Was steht heute an?

Die Heute-Ansicht zeigt getrennte Karten, Aufgabenkennzahlen mit Symbolen und den tatsächlichen Erledigungsfortschritt.

Sieh auf einen Blick, welche Aufgaben anstehen, wann der nächste Termin ist und was auf der Einkaufsliste fehlt. Wochenziele und die Übersicht für den ganzen Haushalt klappst du bei Bedarf auf.

<img src="https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-today-overview-desktop.png" width="900" alt="Tagesübersicht mit Beispieldaten">

## Vom Rezept zur Einkaufsliste

Importiere ein Rezept, stelle die Portionen ein und plane das Gericht für einen Wochentag. Alltagshub rechnet die Zutatenmengen um. Übernimm die fehlenden Zutaten auf die Einkaufsliste und hake sie im Laden ab.

<p align="center">
<img src="https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-recipe-mobile.png" width="250" alt="Portionen anpassen">
<img src="https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-shopping-mobile.png" width="250" alt="Einkaufsliste">
</p>

## Ein gemeinsamer Plan für die Woche

Verteile wiederkehrende Aufgaben auf Personen und Räume. Im Kalender siehst du die Woche im Zusammenhang. Für Schule und Betreuung kannst du private oder geteilte Profile anlegen.

<img src="https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-calendar.png" width="900" alt="Wochenplanung im Demo-Modus">

## Wähle die Module für dein Zuhause

- **Haushalt** – Projekte, Inventar, Wartungstermine und Finanzen organisieren.
- **Motivation** – Gemeinsame Ziele verfolgen, Punkte sammeln und Belohnungen einlösen.
- **Home Assistant** – Kalender, Sensoren und Dashboard-Karten einbinden.
- **Darstellung** – Deutsch oder Englisch, helle und dunkle Themes, Smartphone oder Wandtablet.

Haushaltsdaten werden lokal in Home Assistant gespeichert. Optionale KI-Dienste und externe Importe können Daten an den jeweiligen Anbieter übertragen. Die Screenshots zeigen Beispieldaten.

## Installation und erste Schritte

[![Open in Home Assistant Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=checkner89&repository=alltagshub&category=integration)

**Voraussetzung:** Home Assistant 2026.11 oder neuer. Alltagshub ist als Custom Repository verfügbar. Die [Aufnahme in den Standardkatalog ist beantragt](https://github.com/hacs/default/pull/15330), aber noch nicht bestätigt.

1. Öffne **Einstellungen → Marketplace → Über Link hinzufügen**.
2. Füge `https://github.com/checkner89/alltagshub` als Integration hinzu und installiere Alltagshub.
3. Starte Home Assistant neu. Öffne **Einstellungen → Geräte & Dienste → Integration hinzufügen** und wähle Alltagshub.
4. Öffne Alltagshub in der Seitenleiste. Der Einrichtungsassistent fragt in vier Schritten nach Personen, Funktionen, ersten Aufgaben und Kalendern. Oder probiere zuerst die Demo.

## Hilfe und Unterstützung

[Anleitung mit Screenshots](https://github.com/checkner89/alltagshub/blob/main/docs/USER-GUIDE.de.md) · [Fehler melden oder Idee vorschlagen](https://github.com/checkner89/alltagshub/issues/new/choose) · [Buy Me a Coffee](https://buymeacoffee.com/christophht)
