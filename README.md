# Alltagshub – Smart Household Manager for Home Assistant

![Alltagshub](https://raw.githubusercontent.com/checkner89/haushalt-planer/main/assets/alltagshub.svg)

**Dein Alltag. Dein Zuhause. Alles an einem Ort.**

[![Quality checks](https://github.com/checkner89/haushalt-planer/actions/workflows/quality.yml/badge.svg)](https://github.com/checkner89/haushalt-planer/actions/workflows/quality.yml)
![Version](https://img.shields.io/badge/Version-0.9.1-115e55)
![Home Assistant](https://img.shields.io/badge/Home%20Assistant-2026.11%2B-41BDF5)
[English](README.en.md)

Alltagshub macht Home Assistant zur zentralen Organisation deines Haushalts: Aufgaben fair verteilen, Einkäufe und Vorräte planen, Rezepte sammeln, Mahlzeiten koordinieren und Wartungen im Blick behalten. Gemeinsam, lokal und ohne zusätzliches Konto.

![Dashboard mit Beispieldaten](https://raw.githubusercontent.com/checkner89/haushalt-planer/main/assets/screenshots/de-dashboard.png)

## Ein Haushalt. Ein Überblick.

| Funktion | Das kannst du tun |
| --- | --- |
| Dashboard & Suche | Persönliche Startseite, Schnellaktionen, globale Suche und offene Aufgaben. |
| Aufgaben & Kalender | Wiederkehrende und einmalige Aufgaben, Räume, Prioritäten, Checklisten, faire Verteilung. |
| Einkauf & Vorräte | Gemeinsame Listen, Mindestbestände, Lagerorte und Vorratsabgleich. |
| Rezepte & Essensplanung | Mela-Import/-Export, Favoriten, Kochmodus, flexible Portionsregler mit Brüchen und Wochenplan. |
| Hauswartung & Projekte | Wartungsintervalle, Fälligkeiten, Verlauf und Projektfortschritt. |
| Gamification (optional) | Alltagspunkte, Stufen, Erfolge, gemeinsame Challenges und persönlicher Belohnungsshop. |
| Familie & Baby (optional) | Kinderprofile, Pflege, Stillen, Schlaf, Entwicklung, Termine und Packlisten. |
| Finanzen (optional) | Haushaltsbuch in EUR, Monatsbudgets, Verträge, Sparziele und Auswertungen. |
| Home Assistant | Sensoren, optionale Erinnerungen, HA-Räume und explizit konfigurierte automatische Aufgabenerledigung. |
| Benutzer & Geräte | Rollen, eigene Aufgabenrechte, persönliche Sitzungen, Gerätefreigaben und geschützter gemeinsamer Bildschirm. |
| Einrichtung & Datenschutz | Assistent, isolierte Demo, Deutsch/Englisch, Hell/Dunkel, Passwortschutz und ZIP-Backups. |

## Einblicke in Alltagshub

### Aufgaben und Wochenplanung

![Kalender mit Beispieldaten](https://raw.githubusercontent.com/checkner89/haushalt-planer/main/assets/screenshots/de-calendar.png)

### Gemeinsam Ziele erreichen

![Challenges und XP](https://raw.githubusercontent.com/checkner89/haushalt-planer/main/assets/screenshots/de-challenges.png)

### Persönliche Belohnungen

![Belohnungsshop](https://raw.githubusercontent.com/checkner89/haushalt-planer/main/assets/screenshots/de-rewards.png)

### Rezepte auf dem Smartphone

![Rezept mit Portionsregler](https://raw.githubusercontent.com/checkner89/haushalt-planer/main/assets/screenshots/de-recipe-mobile.png)

*Alle Aufnahmen zeigen die tatsächliche Oberfläche mit fiktiven Beispieldaten.*

## Installation

[![Open in Home Assistant Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=checkner89&repository=haushalt-planer&category=integration)

Voraussetzung: Home Assistant 2026.11 oder neuer.

1. Einstellungen → Marketplace → Über Link hinzufügen. Repository: `checkner89/haushalt-planer`.
2. Integration installieren und unter Geräte & Dienste hinzufügen. Bei Updates Home Assistant neu starten.
3. Alltagshub in der Seitenleiste öffnen und Einrichtung starten oder die isolierte Demo ausprobieren.

Alltagshub ist derzeit als Custom Repository verfügbar. Die Aufnahme in den Standardkatalog ist noch nicht bestätigt.

## Lokal und transparent

Haushaltsdaten und Rezeptbilder bleiben lokal. Konfiguration erfordert Administratorrechte; persönliche Zuordnungen sind an HA-Konten gebunden. Externe Essenskalender sind schreibgeschützt, Mela wird per Datei ausgetauscht (keine Live-Synchronisation). Backups sind unverschlüsselt und sollten sicher aufbewahrt werden. Die Integration steuert keine Geräte eigenständig.

### Private Module

Familie und Finanzen sind zunächst deaktiviert. Aktiviere sie in den Einstellungen; erstelle danach eigene Bereiche und erteile Zugriffe einzeln an aktive HA-Benutzer. Die Daten bleiben lokal und sind nicht Bestandteil der normalen Haushalts-ZIP. Eigentümer können private JSON-Sicherungen und CSV-Dateien exportieren. Diese Dateien sind unverschlüsselt; beim Import wird ein neuer privater Bereich ohne alte Freigaben erstellt. Keine Bankanbindung, keine medizinische Bewertung. HA-Schnellaktionen erfordern eine authentifizierte Benutzerkennung und explizite Aktivierung; sensible Werte erscheinen nicht in gemeinsamen HA-Sensoren.

## Feedback und Unterstützung

[Fehler und Ideen](https://github.com/checkner89/haushalt-planer/issues) · [Versionen](https://github.com/checkner89/haushalt-planer/releases)

Alltagshub ist kostenlos. Wenn es deinen Alltag erleichtert, kannst du einen GitHub-Star hinterlassen oder die Weiterentwicklung freiwillig unterstützen.

[![Buy me a coffee](https://img.shields.io/badge/Buy%20me%20a%20coffee-FFDD00?style=flat&logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/christophht)

## Benutzer, Geräte und Sicherheit (0.9.1)

Unter **Einstellungen → Allgemein → Benutzer & Geräte** verwalten HA-Administratoren die Alltagshub-Rollen. Bestehende aktive Konten behalten ohne ausdrückliche Zuweisung ihre bisherigen Rechte. HA-Administratoren bleiben Administratoren. Die persönliche Zuordnung für eigene Aufgaben erfolgt über die bereits verknüpfte HA-Person.

- Mitglied: gemeinsame Module; eigene Aufgaben oder optional Aufgaben anderer Personen bearbeiten.
- Kind: eigene heutige Aufgaben und gemeinsame Einkaufsliste.
- Gast: befristeter Zugang zur gemeinsamen Einkaufsliste.
- Kiosk: heutige Aufgaben lesen, gemeinsame Einkaufsliste bearbeiten.
- Anzeige: heutige Aufgaben ausschließlich lesen.
- Gesperrt: kein Zugriff auf Haushaltsdaten.

Für verwaltete Konten zuerst ein persönliches Passwort setzen, anschließend die gewünschte Rolle mit Gerätepflicht speichern. Das Gerät meldet sich mit seinem eigenen HA-Konto an und beantragt die Freigabe. Nach der Freigabe öffnet das persönliche Passwort die Sitzung. Die Sitzung läuft nach 15 Minuten Inaktivität oder spätestens 12 Stunden ab. Sperren, Passwortänderung oder Gerätewiderruf beenden entsprechende Sitzungen. Gerätekennungen sind auf das HA-Konto beschränkt, keine HA-Zugangstoken. Das persönliche Sitzungstoken verbleibt im Arbeitsspeicher; die gerätespezifische Kennung liegt lokal im Browser. Bei einem Benutzerwechsel muss das HA-Konto gewechselt werden.

Alltagshub-Rollen schützen ausschließlich Alltagshub. Für Wandtablets ein separates, nicht administratives HA-Konto verwenden; Kiosk-Design oder ausgeblendete HA-Menüs ersetzen keine HA-Berechtigungen. Familien- und Finanzbücher bleiben zusätzlich einzeln freigegeben und sind in eingeschränkten Rollen nicht zugänglich. Rollen und Geräte sind separat gespeichert und werden weder durch Haushalts-ZIP-Importe noch durch einen Haushaltsreset zurückgesetzt. Sichere die HA-Installation einschließlich dieses Speichers mit den nativen HA-Backups.

## Technischer Status und Verlauf (0.9.1)

Unter Einstellungen → Allgemein → Home-Assistant-Integration steht die Systemdiagnose mit Live-Verbindungsstatus, Backend-/Frontend-Version und Änderungsverlauf zur Verfügung (HA-Administrator, bei Passwortschutz entsperrte Einstellungen). Der Verlauf enthält bis zu 300 gemeinsame Schreibvorgänge aus maximal 30 Tagen, keine privaten Familien- oder Finanzdaten. Nur unveränderte Einkaufslistenstatus lassen sich rückgängig machen. Die Wiederholungs-ID schützt ausgewählte gemeinsame Aktionen; keine automatische Offline-Warteschlange. Die Geräteansicht und erste Lovelace-Karte sind ab 0.9.1 verfügbar.

## Einkauf, Vorräte und Küche

Benannte Einkaufslisten stehen für Geschäfte oder andere Einkaufszwecke. Bestehende Artikel befinden sich in der Standardliste; die Reihenfolge der Standardkategorien lässt sich je Geschäft ändern. Eigene Kategorien werden als separate Gruppen angezeigt. Beim Löschen einer Liste bleiben Artikel erhalten und wechseln zur Standardliste.

Produktstammsätze speichern Name, Standardmenge, Kategorie, bevorzugte Liste, optionalen Barcode und Referenzpreis in EUR. Favoriten sind keine Bestellungen. Barcode-Fotos werden lokal erkannt, sofern der Browser BarcodeDetector unterstützt. Manuelle Eingabe bzw. Tastaturscanner bleiben verfügbar. Die optionale Abfrage bei [Open Food Facts](https://world.openfoodfacts.org/) sendet nach ausdrücklicher Bestätigung ausschließlich den Barcode an den Anbieter (IP-Adresse ist technisch sichtbar). Die vorgeschlagenen Daten stammen aus der Open Food Facts Datenbank (ODbL), können unvollständig sein und müssen vor dem Speichern geprüft werden. Keine automatische externe Synchronisierung.

Vorräte können separate Warn-, Einkaufs- und Zielbestände haben. Automatisches Ergänzen erfolgt beim Speichern oder Verbrauchsbuchen nur nach ausdrücklicher Aktivierung; bereits offene gleichnamige Artikel werden nicht dupliziert. Verbrauch und Bestandskorrektur werden unterschieden. Im Essensplan lassen sich Wochen speichern, ohne Überschreiben ergänzen und Personen zum Kochen zuordnen. Drei editierbare Rezeptideen ergänzen die bestehende Mela-Bibliothek.

Neue Daten werden in passenden ZIP-Sicherungen mitgeführt. Alte Sicherungen bleiben lesbar. Fehlende Listenverknüpfungen werden der Standardliste zugeordnet; automatische Nachbestellung wird bei Wiederherstellung von Vorräten deaktiviert. 

## Geräteansicht und Lovelace

Im Menü **Weitere Aktionen → Geräteeinstellungen** lassen sich Tablet-/Kiosk-Ansicht, optionale Browser-Vollbildanzeige, Startseite, Akzent, Schriftgröße und Schnellnavigation lokal pro HA-Konto einstellen. Die Kiosk-Ansicht ist kein Ersatz für die serverseitige Kiosk-Rolle. Die Schnellnavigation lässt sich per Ziehen oder Pfeiltasten sortieren.

Als JavaScript-Modul-Ressource `/haushalt_planer_static/overview-card.js?v=0.9.1` hinzufügen. Karte: `type: custom:alltagshub-overview-card`, `view: tasks` (alternativ `shopping` oder `calendar`), optional `entity: sensor.<eigene_entitaet>` und `title`. Die Kalenderkarte zeigt das Datum der nächsten geplanten Mahlzeit, keine externen Kalendertermine. Die Karte nutzt ausschließlich die bestehenden HA-Sensorberechtigungen.

## Gemeinsame Kalenderansicht

Unter **Haushalt → Kalender** können bis zu fünf native HA-Kalender ausgewählt und für die dargestellte Woche geladen werden. Automatisches Laden ist optional. Zeiten werden in der HA-Zeitzone angezeigt. Die Auswahl wird lokal pro HA-Konto gespeichert; Termintexte werden nicht dauerhaft gespeichert. Die Kalenderansicht ist rein lesend und erfordert sowohl gültigen Alltagshub-Zugriff als auch HA-Leseberechtigung für alle ausgewählten Entitäten. Private Beschreibungen und Orte werden nicht übertragen. Müllabfuhr-Automatik, Inventar, Benachrichtigungscenter und wiederkehrende Finanzbuchungen sind noch nicht Bestandteil dieses Releases.

## Müllabfuhr und Abholtermine

Unter **Haushalt → Kalender → Müllabfuhr & Abholtermine** können Administratoren einen vorhandenen HA-Abholkalender auswählen und nach ausdrücklicher Bestätigung automatisch einmalige Aufgaben anlegen lassen. Vorlauf: 0–2 Tage, Dauer: 1–60 Minuten, Vorschau: 14 Tage. Termintitel werden dabei zu gemeinsamen Aufgabennamen. Doppelte Aufgaben werden vermieden; bestehende Aufgaben werden nicht automatisch gelöscht. Die allgemeine Aufgabenobergrenze von 100 gilt weiterhin. Die Automatik wird bei Wiederherstellung nicht automatisch aktiviert.

## Design & Farben

Unter **Einstellungen → Allgemein → Design & Farben** oder **Weitere Aktionen → Geräteeinstellungen** kann das Farbschema mit einem Klick geändert werden: Salbei, Ozean, Lavendel, Sand, Terrakotta oder Graphit. Hell, Dunkel und System sind separat wählbar. Die Einstellung ist lokal pro HA-Konto und Browser; Haushaltsdaten werden nicht verändert.

## Inventar & Benachrichtigungen

Unter **Haushalt → Inventar** werden Gegenstände, Kauf- und Garantiedaten, Räume, Seriennummern und Dokumentenverweise verwaltet. Dokumentenverweise sind Textangaben zum Ablageort, keine Datei-Uploads. Wartungen können ausdrücklich aus Vorlagen angelegt werden. Das Benachrichtigungscenter bündelt fällige und kommende Aufgaben, Vorratsabläufe, Wartungen, Garantien und gemeinsame Erinnerungen. Zeitgenaue Erinnerungen nutzen die HA-Zeitzone; optionale Tablet-Hinweise erscheinen nur bei geöffnetem Alltagshub, nicht als Push. Gemeinsame Inventar- und Erinnerungsdaten sind im vollständigen Haushalt-ZIP enthalten und für eingeschränkte Rollen nicht zugänglich.

## Finanzen & Verträge

Private Finanzbücher bieten Buchungsvorlagen, optional automatische geplante Wiederholungen, Jahresübersichten sowie Anbieter, Vertragsreferenzen und Kündigungsfristen. Automatik erfordert die Zustimmung des Eigentümers und erzeugt ausschließlich lokale geplante Einträge. Keine Bankverbindung oder Zahlungen. Wiederhergestellte Finanzvorlagen bleiben zunächst ohne Automatik.

## Stabilität & Performance (0.9.1)

Kalendertermine werden in Blöcken zu 30 angezeigt. Kalenderinhalte werden nach fünf Minuten verworfen und bei aktivierter Automatik erneut geladen. Nicht verfügbare Kalender bleiben in der Auswahl gespeichert, ohne abgerufen zu werden. Die Schnellnavigation unterstützt nun auch Inventar, Wartungen und Benachrichtigungen. Das Benachrichtigungscenter berücksichtigt die kommende Woche und entfernt veraltete Erinnerungshinweise.

## Smartphone- und Wandtablet-Ansicht (0.9.1)

Auf Smartphones steht eine optionale untere Navigation mit bis zu vier individuell sortierbaren Schnellzugriffen und **Mehr** zur Verfügung. Unter **Weitere Aktionen → Geräteeinstellungen** kann sie deaktiviert oder angepasst werden. Im Tablet-/Kiosk-Modus lässt sich optional eine Bildschirm-Wachhaltefunktion aktivieren, sofern der Browser dies unterstützt. Sie gilt nur bei sichtbarer, berechtigter Ansicht und wird beim Ausblenden oder Verlassen freigegeben. Keine Änderung der HA-Berechtigungen oder Betriebssystem-Einstellungen.

Das Logo im Alltagshub-Header passt sich automatisch dem aktiven Farbtheme an. Die Designauswahl enthält passende Logovorschauen für Hell- und Dunkelmodus. Das Marketplace-Icon bleibt unverändert.

Die Rezeptübersicht ist kompakt und mobiloptimiert: Rezeptbild oder Titel antippen, um ein Rezept zu öffnen; der Stern daneben bleibt eine eigenständige Favoritenaktion. Suche und Favoritenfilter stehen in einer Zeile.
