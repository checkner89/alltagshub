# Alltagshub – Smart Household Manager für Home Assistant

![Alltagshub](assets/alltagshub.svg)

**Ein Zuhause, ein gemeinsamer Plan.**

[![Quality checks](https://github.com/checkner89/haushalt-planer/actions/workflows/quality.yml/badge.svg)](https://github.com/checkner89/haushalt-planer/actions/workflows/quality.yml)
![Version](https://img.shields.io/badge/Version-0.27.9-115e55)
![Home Assistant](https://img.shields.io/badge/Home%20Assistant-2026.11%2B-41BDF5)
[English](README.en.md) · [Ausführliche Bedienungsanleitung](docs/USER-GUIDE.de.md) · [Releases](https://github.com/checkner89/haushalt-planer/releases)

Alltagshub verbindet Haushaltsorganisation und Smart Home direkt in Home Assistant. Plane Aufgaben und Mahlzeiten, verwalte Einkauf und Vorräte, koordiniere die Familie und behalte Wartungen sowie Ausgaben im Blick. Die gemeinsame Oberfläche passt sich Smartphone, Tablet und Desktop an. Du benötigst kein zusätzliches Cloud-Konto.

![Startseite mit fiktiven Beispieldaten](https://raw.githubusercontent.com/checkner89/haushalt-planer/documentation-assets/assets/screenshots/de-dashboard.png)

**So nutzt du Alltagshub:** Öffne morgens die Heute-Übersicht, erfasse Einkauf und Aufgaben direkt und verbinde Rezepte, Essensplan und Vorratsabgleich. Optionale Bereiche wie Familie, Finanzen und KI schaltest du nur bei Bedarf frei.

**0.27.9 – Verbindungs- und Release-Stabilität (Entwicklungskandidat):** Verbesserte Sitzungstrennung, abgesicherte Wiederverbindung, explizite Konfliktprüfung für einen flüchtigen Einkaufsentwurf im Standalone-Prototyp sowie robustere lokale Android-Erinnerungen und Drehungswechsel. Native HA-Anmeldung, dauerhafte Offline-Synchronisation und Remote-Push sind nicht aktiviert. Endgeräteabnahme bleibt offen. [Entwicklungsumfang](docs/ROADMAP-0.27.md).

## Funktionen auf einen Blick

**Verbindungsstabilität und Kalender (0.20.9):** Wochen- und Familienkalender aktualisieren nach erkannter Wiederverbindung automatisch, bei ausgewählten Kalendern. Bereits geladene Termine bleiben während der Abfrage sichtbar; bei Berechtigungs- oder Quellenwechsel werden sie verworfen.

 Nach einer Unterbrechung wird der gemeinsame Datenstand bei wiederhergestellter Verbindung aktualisiert, sofern kein aktiver Entwurf dies verhindert. Keine automatische Offline-Übertragung von Änderungen.

**Platform & Product Experience:** Die Tagesagenda führt berechtigte HA-Termine, Haushaltsaufgaben und Mahlzeiten aus dem lokalen Essensplan zusammen. Die Startseite zeigt bis zu drei priorisierte Hinweise ohne doppelte Einkaufs-/Aufgabenkennzahlen; Kalender-Vorschau nur nach Aktivierung. Einkaufsmodus mit erreichbarer Schnelleingabe und Artikelmenü, kompaktere Familienprofile, freiwillige KI-Rezeptalternative und geführte Geräte-Zustandsübernahme. Ein neuer Transportadapter ist die Grundlage für weitere Plattformen. Der getrennte [Android-Verbindungsprototyp](android-connect/README.md) öffnet HA extern; eine native App mit eigener Anmeldung ist noch nicht verfügbar.

**Intelligent Household:** Die Startseite zeigt lokale, regelbasierte Hinweise zu überfälligen Aufgaben und Wartung, niedrigen Vorräten, Datumsangaben, Essensplanung und offenen Einkäufen. Direkte Wege zu den passenden Modulen, optionale KI-Textvorlagen und Smart-Home-Einstiegshilfen erleichtern die Organisation. Es werden keine privaten Profile ausgewertet oder automatisch KI-Anfragen, Geräteverknüpfungen oder Automatisierungen erstellt.

**Product Experience:** Die ruhigere Oberfläche priorisiert die täglichen Aufgaben, Mahlzeiten und Einkaufsartikel. Der optionale Einkaufsmodus blendet Kennzahlen, Listenverwaltung und den Vorratsübergang aus, ohne Daten oder Eingaben zu verändern. Die Rezeptansicht, Familienwoche und KI-Eingabe sind kompakter bzw. verständlicher. Alle vorhandenen Berechtigungs- und Bestätigungsregeln bleiben bestehen.

| Bereich | Funktionen |
| --- | --- |
| Startseite | Persönliche Heute-Übersicht, direkte Schnellaktionen, konfigurierbare Kacheln und globale Suche. |
| Aufgaben & Kalender | Einmalige und wiederkehrende Aufgaben, Räume, Zuständigkeiten, Prioritäten, Checklisten, geplante und tatsächliche Zeiten, Wochenplanung. |
| Einkauf & Vorrat | Listenorientierte Schnelleingabe, Mehrfacheingabe mit Bestätigung, mehrere Einkaufslisten, eigene Kategorien, Produktfavoriten, Barcode-Eingabe, optionale Open-Food-Facts-Abfrage, Mindest-/Zielbestand und Verbrauch. |
| Rezepte & Küche | Mela-Dateiimport und -export, HTTPS-Website-, HTML-/JSON-LD- und PDF-Rezeptimport, optional lokale Foto-Texterkennung (Tesseract), kompakte Rezeptbibliothek, Favoriten, Mengenanpassung einschließlich Brüchen, küchenübliche Brüche, nummerierte Zubereitungsschritte, separater Importdialog, Kategorienfilter, Kochmodus mit lokalem Timer und Wochen-Essensplan. |
| Wartung & Inventar | Geräte, Räume, Seriennummern, Garantie, Dokumentenverweise, Wartungsvorlagen und Verlauf. |
| Kalender & Abholung | Bis zu fünf HA-Kalender lesen; optional Abholtermine aus einem bestehenden HA-Kalender in Aufgaben überführen. |
| Benachrichtigungen | Fällige und bevorstehende Aufgaben, Wartungen, Vorratsabläufe, Garantien und gemeinsame Erinnerungen. |
| Motivation (optional) | XP, Level, Erfolge, gemeinsame Challenges und persönlicher Belohnungsshop. |
| Familie & Organisation (optional) | Geschützte Baby-, Schulkind-, Erwachsenen-, Angehörigen-, Familien- und persönliche Profile; Pflege und Entwicklung, Noten, Klassenarbeiten, Elternabende, Termine, Hausaufgaben, To-dos und automatische HA-Kalendervorschau je Profil, Familienwoche, berechtigungsgeprüfter Familienüberblick auf Abruf, Notiz-, Packlisten- und Übergabeentwürfe. |
| KI-Assistent (Beta, optional) | Rezepttexte aufbereiten, Gerichte vorschlagen, Einkaufsartikel und persönliche oder gemeinsame Aufgaben als Entwurf erstellen. Zentrale haushaltsweite Text- und optionale Bildanbieter-Auswahl, kontextbezogene Aktionen, Verbindungstest und bestätigte Anfragevorschau; keine automatische Übertragung privater Daten. |
| Finanzen (optional) | Private Finanzbücher in EUR, Einnahmen/Ausgaben, Budgets, Sparziele, Verträge, Buchungsvorlagen und Jahresübersichten. |
| Benutzer & Geräte | HA-Konten, Rollen, persönliche Passwörter, Gerätefreigaben, Gast- und Kiosk-Zugänge. |
| Personalisierung | Sechs Farbthemes mit passenden Logos, Hell/Dunkel/System, Schriftgröße, Schnellnavigation, Smartphone-Leiste und optionaler Bildschirm-Wachhaltefunktion. |
| Home Assistant | Sensoren, konfigurierbare Erinnerungen, HA-Räume, Lovelace-Übersichtskarte und ausdrücklich aktivierte automatische Aufgabenerledigung. |
| Datenschutz | Lokale Speicherung, getrennte private Module, isolierte Demo, ZIP-Sicherungen und optional verschlüsselte private JSON-Sicherungen. |

## Einblicke

### Aufgaben und Wochenplanung
![Wochenplanung im Demo-Modus](https://raw.githubusercontent.com/checkner89/haushalt-planer/documentation-assets/assets/screenshots/de-calendar.png)

### Einkauf und Vorräte
![Einkaufsliste auf dem Smartphone](https://raw.githubusercontent.com/checkner89/haushalt-planer/documentation-assets/assets/screenshots/de-shopping-mobile.png)

### Rezepte auf dem Smartphone
![Kompakte Rezeptbibliothek mit Smartphone-Navigation](https://raw.githubusercontent.com/checkner89/haushalt-planer/documentation-assets/assets/screenshots/de-recipe-list-mobile.png)
![Rezeptdetail mit Portionsanpassung](https://raw.githubusercontent.com/checkner89/haushalt-planer/documentation-assets/assets/screenshots/de-recipe-mobile.png)
![Kompakte Importauswahl für Mela, Website, PDF und Foto](https://raw.githubusercontent.com/checkner89/haushalt-planer/documentation-assets/assets/screenshots/de-recipe-import-mobile.png)

### Familie und Schule
![Geschützte Schulkind-Organisation mit Terminen und Aufgaben](https://raw.githubusercontent.com/checkner89/haushalt-planer/documentation-assets/assets/screenshots/de-family-school-mobile.png)

### Design und Wandtablet
![Farbthemes und Logovorschauen in den Einstellungen](https://raw.githubusercontent.com/checkner89/haushalt-planer/documentation-assets/assets/screenshots/de-themes.png)

*Aufnahmen der echten App-Oberfläche mit fiktiven Beispieldaten. Demo-Ansichten sind vereinfacht; die ausführliche Anleitung zeigt weitere Bereiche. Die Bilder werden für Releases automatisch neu aufgenommen.*

### KI-Assistent (Beta)
![KI-Rezeptvorschau auf dem Smartphone, fiktives Testergebnis](https://raw.githubusercontent.com/checkner89/haushalt-planer/documentation-assets/assets/screenshots/de-ai-recipe-mobile.png)

### Neue Smartphone-Navigation
![Gruppiertes Mehr-Menü mit fiktiven Daten](https://raw.githubusercontent.com/checkner89/haushalt-planer/documentation-assets/assets/screenshots/de-navigation-mobile.png)

Die Tastaturnavigation behält bei einer Aktualisierung der Ansicht ihren Fokus. Wird ein Menü durch die Aktualisierung geschlossen, bleibt die zugehörige Menüsteuerung fokussiert.

## Installation und erste Schritte

[![Open in Home Assistant Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=checkner89&repository=haushalt-planer&category=integration)

**Voraussetzung:** Home Assistant 2026.11 oder neuer. Alltagshub ist als Custom Repository verfügbar; die [Aufnahme in den Standardkatalog ist beantragt](https://github.com/hacs/default/pull/15330), aber noch nicht bestätigt.

1. Öffne **Einstellungen → Marketplace → Über Link hinzufügen**.
2. Füge `https://github.com/checkner89/haushalt-planer` als Integration hinzu und installiere Alltagshub.
3. Starte Home Assistant neu. Öffne **Einstellungen → Geräte & Dienste → Integration hinzufügen** und wähle Alltagshub.
4. Öffne Alltagshub in der Seitenleiste. Nutze den Einrichtungsassistenten oder probiere zuerst die isolierte Demo.
5. Lege Haushaltsmitglieder, Räume, Aufgaben und gewünschte Module fest. Private Bereiche aktivierst du bei Bedarf gesondert.

Bei Updates installiere die neue Version über den Marketplace, starte Home Assistant neu und lade gegebenenfalls die Browser-/App-Ansicht neu. Sichere wichtige Daten vorher.

Die Smartphone-Navigation bleibt auch in den regulären Einstellungen verfügbar. KI-Vorschläge verwenden strukturierte, vor der Übernahme geprüfte Antworten; Berechtigungen bleiben unverändert.

Rezeptlisten tolerieren fehlende Vorschaubilder und lesen identische Vorschauen pro Anfrage nur einmal. Fehlerhafte oder mehrdeutige Sicherungsdateien werden vor der Importfreigabe abgewiesen.

## Bedienungsanleitung

Die [ausführliche deutsche Anleitung](docs/USER-GUIDE.de.md) erklärt alle Module, Schritt für Schritt, mit Bildschirmaufnahmen, Rollenübersicht, Einrichtung von HA-Kalendern und Lovelace-Karten, Datenschutz, Sicherung und Fehlerbehebung. Die [englische Fassung](docs/USER-GUIDE.en.md) enthält dieselben Themen.

## Gut zu wissen

- Persönliche Anmeldung erfolgt über Home Assistant; Alltagshub-Rollen ersetzen keine HA-Berechtigungen. Für ein Wandtablet empfiehlt sich ein eigenes nicht administratives HA-Konto.
- Familien- und Finanzbücher sind optional, zusätzlich freigabegeschützt und nicht Teil des normalen Haushalts-ZIP. Keine Bankverbindung oder Zahlungen, keine medizinische Bewertung.
- HA-Kalender sind lesend; Mela ist ein Dateiaustausch, keine Live-Synchronisation. Dokumente im Inventar sind Ablageverweise, keine Datei-Uploads.
- Open Food Facts ist optional und wird erst nach Bestätigung angefragt. Tablet-Hinweise funktionieren nur in der geöffneten App; ein Push-Dienst ist nicht enthalten.
- Haushalts-ZIP, normale JSON- und CSV-Exporte sind unverschlüsselt. Private Familien- und Finanzprofile können optional im sicheren Browserkontext (HTTPS) mit einem separaten Passwort verschlüsselt exportiert werden. Sichere das Passwort separat; es ist nicht wiederherstellbar. Verwende zusätzlich native HA-Backups.

Die Qualitätsabnahme umfasst auch Sitzungswechsel, mobile Tastaturnavigation, Datensicherung und reale Endgeräte. Siehe [Qualitätscheckliste](docs/QUALITY-0.21.9.md).

## Produktentwicklung

[Produktstrategie und USP](docs/PRODUCT-STRATEGY.md) · [Android-Architektur (geplant)](docs/ANDROID-ARCHITECTURE.md) · [Beta-Abnahme](docs/BETA-TEST.md) · [Marketplace-Releaseprozess](docs/MARKETPLACE-RELEASE.md)

## Feedback & Unterstützung

In Alltagshub: **Drei-Punkte-Menü → Feedback geben (GitHub)**. Das öffentliche Formular übernimmt nur die Frontend-Version. GitHub-Anmeldung und ausdrückliches Absenden erforderlich; bitte Screenshots anonymisieren.

[Fehler melden und Ideen teilen](https://github.com/checkner89/haushalt-planer/issues/new?template=beta-feedback.yml) · [Versionshistorie](https://github.com/checkner89/haushalt-planer/releases) · [Changelog](CHANGELOG.md)

Alltagshub ist kostenlos. Ein GitHub-Star oder eine freiwillige Unterstützung hilft bei der Weiterentwicklung.

[![Buy me a coffee](https://img.shields.io/badge/Buy%20me%20a%20coffee-FFDD00?style=flat&logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/christophht)

### 0.20.9 – Stabilität und Produktqualität

Kalenderberechnungen wurden optimiert, die mobile Navigation erhält den Tastaturfokus bei Aktualisierung und wichtige mobile Bedienelemente sind mindestens 44 CSS-Pixel groß. Die Küchenbereiche sind stärker miteinander verknüpft; die Schnellzugriffe führen nur zu vorhandenen, freigegebenen Bereichen und speichern nichts automatisch. Erkannte Offline-Verbindungen verhindern neue Transportanfragen. Der Android-Verbindungsprototyp erhält einen gemeinsamen HTTPS/WSS-Endpunktvertrag, bleibt aber ein Prototyp ohne native HA-Anmeldung. Details in der [Release-Checkliste](docs/RELEASE-CHECKLIST.md) und im [Produktreview](docs/PRODUCT-STRATEGY.md).

**Plattformvertrag:** Der berechtigte Plattformstatus meldet einen unabhängigen Protokollbereich. Künftige Connect-Clients können die Kompatibilität vor Schreibvorgängen prüfen; die bestehende HA-Oberfläche bleibt unverändert. Noch keine native Android-Anmeldung.

### 0.20.9 – Android Connect & Plattformvorbereitung

Der versionierte, autorisierte Schnittstellenvertrag enthält Modulhinweise; ein separater Connect-Sitzungsbaustein prüft Kompatibilität und Sitzungswechsel. Android-Entwicklung: OAuth-Vertragsprototyp, Keystore-Experiment, gebündelte Web-Assets, Hardware-Erkennung und Dokumentauswahl-Vertrag. Der Debug-Launcher öffnet weiterhin lediglich die vorhandene HA-Oberfläche extern. **Keine native Anmeldung, kein Standalone-Modus, keine öffentliche Android-App.** [Architektur](docs/ANDROID-ARCHITECTURE.md) · [Sicherheitsgrenzen](docs/CONNECT-SECURITY.md) · [Gerätefunktionen](docs/CONNECT-DEVICE-CAPABILITIES.md).


### Einstellungen (0.20.9)

Unter Einstellungen → Allgemein sind die Module als gleich große Schalter-Kacheln angeordnet. Den externen Essenskalender wählst du in der separaten Zeile darunter. Räume und Benachrichtigungen werden nebeneinander angeordnet, auf schmalen Geräten untereinander. Raumname, HA-Verknüpfung und Benachrichtigungseinstellungen bearbeitest du weiterhin direkt; Änderungen werden erst mit den Einstellungen gespeichert. Bei der Datensicherung nutzt die modern gestaltete Dateiauswahl den nativen Dateidialog. Der Passwortstatus zeigt An (grün) bzw. Aus (rot); Passwortänderungen bleiben separat und erfordern weiterhin zwei übereinstimmende Eingaben. Die Systemdiagnose findest du im entzerrten Integrationsbereich.

![Aktive Module](https://raw.githubusercontent.com/checkner89/haushalt-planer/documentation-assets/assets/screenshots/de-settings-modules.png)


### Heute-Übersicht auf Desktop und Tablet (0.20.9)

Die persönliche Heute-Übersicht nutzt ab 680 CSS-Pixel verfügbarer Kartenbreite klar getrennte Inhaltskarten. Auf breiten Ansichten erhalten Aufgaben mehr Platz, während Termine, Einkäufe und bei vorhandenen Mahlzeiten der Speiseplan eigene Karten bilden. Hinweise stehen kompakt unterhalb. Die Breite des Inhalts statt der Fensterbreite entscheidet über das Raster; die HA-Seitenleiste wird dadurch berücksichtigt. Auf schmalen Ansichten bleibt die bisherige einspaltige Anordnung erhalten. Die Kalendervorschau bleibt freiwillig und Zugriffsrechte ändern sich nicht.

![Heute-Übersicht · desktop](https://raw.githubusercontent.com/checkner89/haushalt-planer/documentation-assets/assets/screenshots/de-today-overview-desktop.png)


### Einkauf und Vorräte (0.20.9)

Wähle die Einkaufsliste und starte den Abhakmodus mit **Einkaufen**; **Planen** kehrt zur normalen Ansicht zurück. Erfasse einzelne Artikel direkt oder mehrere zeilenweise ohne KI. Der getrennte KI-Assistent erklärt seine Funktion und erzeugt nach ausdrücklicher Freigabe prüfbare Vorschläge aus deinem Text. Beim Einkauf werden Verwaltungs- und KI-Hilfen ausgeblendet. In Vorräte sind Artikel, Bestand, Einheit und Kategorie direkt sichtbar; unter **Erweiterte Optionen** findest du Bestandsregeln, Einkaufsliste, automatische Nachbestellung auf die Liste, Lagerung und Notizen. Einkaufsgrenze bestimmt das Nachkaufen, Warngrenze die Warnung und Zielbestand die gewünschte Menge. Bestandsverlauf ist aufklappbar. Auf breiten Ansichten stehen die Kernbereiche nebeneinander, auf schmalen untereinander. Nach dem Einkauf aktualisierst du Vorräte bei Bedarf manuell; nichts wird automatisch aus erledigten Artikeln übernommen.

![shopping-desktop](https://raw.githubusercontent.com/checkner89/haushalt-planer/documentation-assets/assets/screenshots/de-shopping-desktop.png)

![pantry-desktop](https://raw.githubusercontent.com/checkner89/haushalt-planer/documentation-assets/assets/screenshots/de-pantry-desktop.png)


### Heute – kompakte Übersicht (0.20.9)

Ab 680 CSS-Pixel Inhaltsbreite stehen Aufgaben und direkt sichtbare Schnellaktionen links, Termine, geplante Mahlzeiten, Einkauf und relevante Hinweise rechts. Die Spalten haben unabhängige Höhen; ein einzelner Hinweis nutzt die gesamte Breite seiner Karte. Auf schmalen Geräten bleibt die einspaltige Ansicht mit aufklappbarer Schnellerfassung erhalten; die Schnellerfassung folgt nun direkt auf die Aufgaben. Termine bleiben freiwillig, es werden keine neuen Daten automatisch abgefragt.


### Rezepte, Essensplan und KI-Einstellungen (0.20.9)

Die Rezeptdetailseite richtet Zurück und das Aktionsmenü an der Rezeptbreite aus. Auf größeren Inhaltsflächen stehen Bild und Titel sowie Zutaten und Zubereitung nebeneinander. Der Kochmodus und die Portionsberechnung bleiben erhalten. Im Essensplan steht die Woche im Mittelpunkt; Zutatenabgleich, Wochenvorlagen und KI-Hilfe folgen auf schmalen Geräten darunter und stehen auf breiten Geräten daneben. KI-Hilfe erklärt ihren Zweck und bleibt freiwillig. Verwaltung → KI & Integrationen öffnet eine eigene Ansicht mit KI-Konfiguration und HA-Integration. Verwaltung → Einstellungen öffnet die Haushalts- und Systemeinstellungen. Beide verwenden weiterhin den gemeinsamen Einstellungsentwurf und dieselben Zugriffs- und Passwortprüfungen.

![recipe-detail-desktop](https://raw.githubusercontent.com/checkner89/haushalt-planer/documentation-assets/assets/screenshots/de-recipe-detail-desktop.png)

![meal-plan-desktop](https://raw.githubusercontent.com/checkner89/haushalt-planer/documentation-assets/assets/screenshots/de-meal-plan-desktop.png)


### Personalisierte Essensplanung (0.20.9)

Unter Einstellungen → Personen → Ernährung & Vorlieben kannst du mit Zustimmung der jeweiligen Person Zutaten-Ausschlüsse, Abneigungen, Lieblingszutaten und Ernährungsweise erfassen. Diese Angaben liegen lokal im Haushaltsspeicher (und in vollständigen Administratorsicherungen); nur entsperrte Admin-Ansichten erhalten sie. Der KI-Assistent lässt dich Personen auswählen und ausschließlich die zusammengefassten Zutatenregeln in einen bearbeitbaren Text kopieren. Erst nach ausdrücklicher Sendebestätigung erhält der gewählte KI-Anbieter den Text; auch solche Regeln können Gesundheitsinformationen offenbaren. Vor der KI-Generierung kannst du die lokale Bibliothek durchsuchen und ein vorhandenes Rezept auswählen. Neue KI-Vorschläge enthalten Originalportionen, Zutaten, Zubereitung, Beschreibung, geschätzte Zeiten und Kategorien. Übernimm einen Vorschlag als Mahlzeitenentwurf, prüfe die Zutaten und wähle Datum, Portionen und optional Mitessende. Mit „Rezept & Mahlzeit speichern“ und Bestätigung speichert Alltagshub beide Datensätze gemeinsam, nutzt ein identisches Rezept wieder und verlinkt es. KI-Rezepte sind generiert, keine recherchierten Quellen; sie garantieren keine Allergensicherheit. Die bestehende Wochenberechnung gleicht die verknüpften Rezeptmengen mit den Vorräten ab. Nicht eindeutig interpretierbare Zutaten werden zur manuellen Prüfung angezeigt. Fehlmengen kommen erst auf deinen Befehl auf die Einkaufsliste. Vorschläge werden einzeln übernommen; es gibt noch keine automatische vollständige Wochenübernahme.


### Visuelle Essensplanung (0.20.9)

Heute zeigt lokale Rezeptbilder, Zeiten (falls im Rezept vorhanden) und geplante Portionen. Ein Gericht erhält eine große Vorschau, mehrere Gerichte kompakte Karten. Rezept und Kochmodus lassen sich direkt öffnen. Im Wochenplan erscheinen kleine lokale Vorschaubilder. Der Tagesabgleich meldet nur eindeutig berechenbare Zutaten; manuelle Mengen und Einheiten müssen geprüft werden. Der Wochenabgleich bleibt separat. Für ein optionales KI-Rezeptbild im Rezepteditor muss ein Administrator eine bildfähige AI Task in HA bereitstellen, den Anbieter wählen und den Versand des Gerichtstitels bestätigen. Anbietergebühren möglich; das Ergebnis ist eine Illustration, kein echtes Gerichtsfoto. Erst Übernahme und Speichern ändern das Rezept. HA kann zusätzlich eine Kopie im Medienverzeichnis ablegen. Keine automatischen externen Bildabrufe.


### Haushaltsmitglieder und Familienorganisation (0.20.10)

**Haushaltsmitglieder** sind Personen für die gemeinsame Aufgabenplanung, Verfügbarkeit, Wochenbudgets, Abwesenheiten und Ernährungswünsche. Die Einstellungen zeigen jedes Mitglied in einer eigenen Karte. **Familienorganisation** enthält separate private oder ausdrücklich freigegebene Profile für Babys, Kinder und Schule, Erwachsene, Angehörige, gemeinsame Familienaufgaben oder persönliche Aufgaben. Ein Familienprofil wird nicht automatisch zu einem Haushaltsmitglied. **Inventar** verwaltet Geräte, Möbel, Garantien und Wartungen; die Suche kann bei fehlenden Treffern zurückgesetzt werden. Bestehende Daten und Berechtigungen bleiben unverändert.
