# Alltagshub für Home Assistant

<img src="https://raw.githubusercontent.com/checkner89/haushalt-planer/main/assets/alltagshub.svg" alt="Alltagshub" width="100" height="100" />

**Dein Alltag. Dein Zuhause. Alles an einem Ort.**

[![Quality checks](https://github.com/checkner89/haushalt-planer/actions/workflows/quality.yml/badge.svg)](https://github.com/checkner89/haushalt-planer/actions/workflows/quality.yml)
![Version](https://img.shields.io/badge/Version-0.5.5-115e55)
![Home Assistant](https://img.shields.io/badge/Home%20Assistant-2026.11%2B-41BDF5)
[English](README.en.md)

Alltagshub verbindet Haushaltsorganisation und Smart Home direkt in Home Assistant – lokal, gemeinsam und ohne zusätzliches Konto.

## Funktionen

| Bereich | Möglichkeiten |
| --- | --- |
| Dashboard | Persönliche Karten, kompakter Header, zentraler Plus-Button, modulübergreifende Suche, Schnellzugriffe, offene und überfällige Aufgaben, Prioritäten und Projektfortschritt. |
| Aufgaben & Kalender | Vorlagen, Räume, Prioritäten, Checklisten, einmalige und wiederkehrende Termine; Wochenübersicht, Meine Aufgaben und Historie. |
| Belohnungsshop (optional) | Eigene Belohnungen mit XP-Kosten, Guthaben und Einlösehistorie; keine realen Käufe. |
| Challenges (optional) | XP, Level, persönliche Profile, Erfolge, gemeinsame Wochen-Challenges und Teamfortschritt. |
| Haushaltsprojekte (optional) | Aufgaben über gemeinsame Projektnamen bündeln und ihren Fortschritt verfolgen. |
| Personen & Planung | Faire Verteilung nach Verfügbarkeit, Wochenbudget und Abwesenheit; freie Aufgaben mit verknüpfter HA-Person übernehmen und eigene flexible Aufgaben freigeben. |
| Einkauf & Vorräte | Gemeinsame Einkaufsliste, optional HA-To-do-Liste, Mindestbestände, Lagerorte und Datumsangaben. |
| Rezepte | Mela-Dateiimport und -export, Favoriten, Bilder, Portionsrechner, Zutatencheckliste und Kochmodus. |
| Essensplanung | Wochenplan mit Portionen, Rezepten, optionalem externen Kalender und Vorratsabgleich. |
| Hauswartung | Wartungstermine, Intervalle, Räume und Verlauf. |
| Smart Home | Native Sensoren einschließlich Gamification, optionale Erinnerungen, HA-Räume und -Etagen, explizit konfigurierte automatische Aufgabenerledigung. |
| Einstellungen | Einrichtungsassistent, isolierte Demo mit Projekten und Checklisten, Deutsch/Englisch, Hell-/Dunkelmodus, optionaler Passwortschutz und ZIP-Datensicherung. |

## Installation

1. Im Home-Assistant-Marketplace (HACS) das Repository `checkner89/haushalt-planer` als benutzerdefinierte **Integration** hinzufügen.
2. Alltagshub herunterladen und Home Assistant neu starten.
3. Unter Einstellungen → Geräte & Dienste → Integration hinzufügen nach Alltagshub suchen.
4. Alltagshub über die Seitenleiste öffnen und den Einrichtungsassistenten nutzen.

Voraussetzung: Home Assistant ab 2026.11.0. Alltagshub ist als Custom Repository verfügbar, nicht automatisch Teil des Standardkatalogs. Bestehende Installationen einfach aktualisieren und neu starten; Integrations-ID, lokale Daten und Panel-URL bleiben unverändert. Vor Updates empfiehlt sich eine Sicherung.

## Bedienung

- **Aufgaben:** Unter Einstellungen Aufgaben anlegen, Raum, Projekt und Priorität zuweisen, Checkliste definieren und optional einplanen. Für ein Projekt mehreren Aufgaben denselben Projektnamen geben. Die Projektansicht zählt bei wiederkehrenden Aufgaben die aktuelle Woche, bei einmaligen Aufgaben den gespeicherten Termin. Einmalige Aufgaben bleiben bei verpasster Fälligkeit überfällig.
- **Personen:** HA-Personen verknüpfen, Verfügbarkeit und Budget festlegen. Selbstübernahme erfordert eine eindeutig mit dem angemeldeten HA-Konto verknüpfte Person; fremde und fest zugeteilte Aufgaben bleiben geschützt.
- **Küche:** Mela-Dateien bis 500 MiB importieren, Portionen wählen, kochen und offene Zutaten ausdrücklich zur internen Einkaufsliste hinzufügen. Mela-Kalender können über bereits in HA eingebundene Kalender gelesen werden; keine direkte Live-Synchronisation mit Mela.
- **Sicherung:** Unter Einstellungen → Allgemein als entsperrter Administrator ZIP-Sicherungen erstellen oder prüfen und nach ausdrücklicher RESTORE-Bestätigung wiederherstellen. Große Downloads möglichst am Desktop. Sicherungen sind nicht verschlüsselt.

## Datenschutz & Sicherheit

Haushaltsdaten und Rezeptbilder bleiben lokal in Home Assistant. Die Anmeldung und Berechtigungen basieren auf dem HA-Konto; Konfiguration erfordert Administratorrechte. Externe Kalender werden nur gelesen, externe Einkaufslisten nicht automatisch synchronisiert. Die Integration startet keine Geräte. Demo-Daten bleiben vom echten Haushalt getrennt.

## Support

[Fehler melden und Ideen vorschlagen](https://github.com/checkner89/haushalt-planer/issues) · [Aktuelle Releases](https://github.com/checkner89/haushalt-planer/releases)

Alltagshub ist kostenlos. Wenn es deinen Alltag erleichtert, kannst du die Weiterentwicklung freiwillig unterstützen.

[![Buy me a coffee](https://img.shields.io/badge/Buy%20me%20a%20coffee-FFDD00?style=flat&logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/christophht)
