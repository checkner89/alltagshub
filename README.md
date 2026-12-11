<p align="center"><img src="https://raw.githubusercontent.com/checkner89/alltagshub/main/custom_components/haushalt_planer/brand/icon@2x.png" width="96" height="96" alt="Alltagshub"></p>

<h1 align="center">Alltagshub</h1>

<p align="center">Aufgaben, Mahlzeiten und Termine gemeinsam planen. Direkt in Home Assistant.</p>

<p align="center">
<img src="https://img.shields.io/badge/Version-0.53.1-115e55" alt="Version 0.53.1">
<img src="https://img.shields.io/badge/Home%20Assistant-2026.11%2B-41BDF5" alt="Home Assistant 2026.11+">
<img src="https://img.shields.io/badge/HACS-Custom-41BDF5" alt="HACS Custom">
</p>

<p align="center"><a href="https://github.com/checkner89/alltagshub/blob/main/docs/USER-GUIDE.de.md">Bedienungsanleitung</a> · <a href="https://github.com/checkner89/alltagshub/releases">Releases</a> · <a href="https://github.com/checkner89/alltagshub/blob/main/README.en.md">English</a></p>

<p align="center">
<a href="https://my.home-assistant.io/redirect/marketplace_repository/?owner=checkner89&repository=alltagshub&category=integration"><img src="https://my.home-assistant.io/badges/marketplace_repository.svg" alt="Im Home-Assistant-Marketplace öffnen"></a>
<a href="https://my.home-assistant.io/redirect/config_flow_start/?domain=haushalt_planer"><img src="https://my.home-assistant.io/badges/config_flow_start.svg" alt="Integration hinzufügen"></a>
</p>

Euer Haushalt läuft über fünf Apps und viel „Wer wollte das noch mal machen?“. Alltagshub holt Aufgaben, Essen, Einkauf und Familienkalender dorthin, wo euer Zuhause sowieso läuft: in Home Assistant. Jeder sieht, was heute ansteht, Aufgaben werden fair verteilt, und die Einkaufsliste füllt sich aus dem Essensplan.

<p align="center"><img src="https://raw.githubusercontent.com/checkner89/alltagshub/forum-assets/media/demo-de.gif" width="320" alt="Einrichtungsassistent, Heute, Einkaufsliste und Kalender mit Beispieldaten"></p>

## Was du bekommst

- **Heute auf einen Blick:** deine Aufgaben, heutige Termine, was es zu essen gibt und was fehlt. Abhaken direkt dort.
- **Faire Aufgabenverteilung:** Wiederkehrende Aufgaben werden nach Verfügbarkeit, Abwesenheiten und Zeitbudget verteilt.
- **Vom Rezept zur Einkaufsliste:** Rezepte importieren (auch aus Mela), Woche planen, Portionen umrechnen, fehlende Zutaten auf die gemeinsame Liste.
- **Ein Kalender:** HA-Kalender, Essensplan, Aufgaben sowie Schulferien und Feiertage für alle 16 Bundesländer.
- **In zwei Minuten eingerichtet:** Ein Assistent übernimmt HA-Personen, Funktionen, erste Aufgaben und Kalender.
- **Optional:** Vorräte, Hauswartung, Familienbereich mit Kinderansicht, Challenges und Belohnungen, Finanzen.

<img src="https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-today-overview-desktop.png" width="900" alt="Tagesübersicht mit Beispieldaten">

<p align="center">
<img src="https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-recipe-mobile.png" width="250" alt="Portionen anpassen">
<img src="https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-shopping-mobile.png" width="250" alt="Einkaufsliste">
</p>

## Gemacht für Home Assistant

- `todo.alltagshub_einkaufsliste` und `todo.alltagshub_aufgaben`: Einkaufsliste und die Aufgaben dieser Woche als native To-do-Listen, für die eingebaute To-do-Karte und Assist („Setze Milch auf die Einkaufsliste“).
- `calendar.alltagshub_haushaltsplan` und `calendar.alltagshub_essensplan` für jede Kalenderkarte.
- Aktionen `haushalt_planer.complete_task` und `haushalt_planer.add_shopping_item`, Ereignisse `haushalt_planer_task_completed` und `haushalt_planer_shopping_item_added`: NFC-Tag an der Mülltonne, Taster an der Tür, „Saugroboter fertig“.
- Nutzt eure HA-Benutzer, Personen, Kalender und Bereiche, Sensoren für eigene Dashboards, Erinnerungen über die Companion App.

```yaml
# NFC-Tag an der Mülltonne antippen, und die Aufgabe ist erledigt
triggers:
  - trigger: tag
    tag_id: muelltonne
actions:
  - action: haushalt_planer.complete_task
    data:
      task: Müll rausbringen
```

Weitere Beispiele stehen in der [Anleitung](https://github.com/checkner89/alltagshub/blob/main/docs/USER-GUIDE.de.md#automationsrezepte).

Haushaltsdaten werden lokal in Home Assistant gespeichert. Optionale KI-Dienste und externe Importe können Daten an den jeweiligen Anbieter übertragen. Screenshots und Animation zeigen Beispieldaten.

## Installation

**Voraussetzung:** Home Assistant 2026.11 oder neuer. Die [Aufnahme in den Standardkatalog ist beantragt](https://github.com/hacs/default/pull/15330).

1. Oben auf **Im Home-Assistant-Marketplace öffnen** klicken, oder **Einstellungen → Marketplace → Über Link hinzufügen** öffnen und `https://github.com/checkner89/alltagshub` als Integration hinzufügen.
2. Alltagshub installieren und Home Assistant neu starten.
3. Oben auf **Integration hinzufügen** klicken, oder **Einstellungen → Geräte & Dienste → Integration hinzufügen → Alltagshub**.
4. Alltagshub in der Seitenleiste öffnen. Der Einrichtungsassistent startet von selbst. Oder zuerst den Demo-Haushalt ansehen.

Was sich in welcher Version geändert hat: [CHANGELOG](https://github.com/checkner89/alltagshub/blob/main/CHANGELOG.md).

## Hilfe und Unterstützung

[Anleitung mit Screenshots](https://github.com/checkner89/alltagshub/blob/main/docs/USER-GUIDE.de.md) · [Fehler melden oder Idee vorschlagen](https://github.com/checkner89/alltagshub/issues/new/choose) · [Forum-Thema](https://community.home-assistant.io/t/alltagshub-a-shared-household-planner-for-home-assistant-with-chores-meal-planning-and-shopping-lists/1038085) · [Buy Me a Coffee](https://buymeacoffee.com/christophht)
