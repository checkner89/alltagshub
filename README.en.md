<p align="center"><img src="https://raw.githubusercontent.com/checkner89/alltagshub/main/custom_components/haushalt_planer/brand/icon@2x.png" width="96" height="96" alt="Alltagshub"></p>

<h1 align="center">Alltagshub</h1>

<p align="center">Plan chores, meals and events together in Home Assistant.</p>

<p align="center">
<img src="https://img.shields.io/badge/Version-0.53.2-115e55" alt="Version 0.53.2">
<img src="https://img.shields.io/badge/Home%20Assistant-2026.11%2B-41BDF5" alt="Home Assistant 2026.11+">
<img src="https://img.shields.io/badge/HACS-Custom-41BDF5" alt="HACS Custom">
</p>

<p align="center"><a href="https://github.com/checkner89/alltagshub/blob/main/docs/USER-GUIDE.en.md">User guide</a> · <a href="https://github.com/checkner89/alltagshub/releases">Releases</a> · <a href="https://github.com/checkner89/alltagshub/blob/main/README.md">Deutsch</a></p>

<p align="center">
<a href="https://my.home-assistant.io/redirect/marketplace_repository/?owner=checkner89&repository=alltagshub&category=integration"><img src="https://my.home-assistant.io/badges/marketplace_repository.svg" alt="Open in Home Assistant Marketplace"></a>
<a href="https://my.home-assistant.io/redirect/config_flow_start/?domain=haushalt_planer"><img src="https://my.home-assistant.io/badges/config_flow_start.svg" alt="Add integration"></a>
</p>

Your household runs on five apps and a lot of “who was supposed to do that?”. Alltagshub puts chores, meals, shopping and the family calendar where your home already is: in Home Assistant. Everyone sees what is due today, chores are shared fairly, and the shopping list fills itself from the meal plan.

<p align="center"><img src="https://raw.githubusercontent.com/checkner89/alltagshub/forum-assets/media/demo-en.gif" width="320" alt="Setup assistant, Today, shopping list and calendar with sample data"></p>

## What you get

- **Today at a glance:** your tasks, today's appointments, what's for dinner and what's missing, ticked off right there.
- **Fair chores:** recurring tasks are shared by availability, absences and a weekly time budget.
- **From recipe to shopping list:** import recipes (also from Mela), plan the week, scale servings, send missing ingredients to the shared list.
- **One calendar:** your HA calendars, meal plan, tasks, and school holidays and public holidays for all 16 German states.
- **Set up in two minutes:** a four-step assistant picks up your HA persons, features, starter chores and calendars.
- **Optional:** pantry, home maintenance, family area with child views, challenges and rewards, finances.

<img src="https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-today-overview-desktop.png" width="900" alt="Today with sample data">

<p align="center">
<img src="https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-recipe-mobile.png" width="250" alt="Adjust servings">
<img src="https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-shopping-mobile.png" width="250" alt="Shopping list">
</p>

## Made for Home Assistant

- `todo.alltagshub_einkaufsliste` and `todo.alltagshub_aufgaben`: shopping list and this week's chores as native to-do lists, for the built-in to-do card and Assist (“Add milk to the shopping list”).
- `calendar.alltagshub_haushaltsplan` and `calendar.alltagshub_essensplan` for any calendar card.
- Actions `haushalt_planer.complete_task` and `haushalt_planer.add_shopping_item`, events `haushalt_planer_task_completed` and `haushalt_planer_shopping_item_added`: NFC tag on the bin, a button at the door, “robot vacuum finished”.
- Uses your HA users, persons, calendars and areas, sensors for your dashboards, reminders through the Companion App.

```yaml
# Tap the NFC tag on the bin and the chore is done
triggers:
  - trigger: tag
    tag_id: trash_bin
actions:
  - action: haushalt_planer.complete_task
    data:
      task: Take out the trash
```

More examples are in the [user guide](https://github.com/checkner89/alltagshub/blob/main/docs/USER-GUIDE.en.md#automation-recipes).

Household data is stored locally in Home Assistant. Optional AI services and external imports may send data to their providers. Screenshots and the animation use sample data.

## Installation

**Requirement:** Home Assistant 2026.11 or newer.

1. Click **Open in Home Assistant Marketplace** above, or open **Settings → Marketplace → Add from link** and add `https://github.com/checkner89/alltagshub` as an integration.
2. Install Alltagshub and restart Home Assistant.
3. Click **Add integration** above, or open **Settings → Devices & services → Add integration → Alltagshub**.
4. Open Alltagshub in the sidebar. The setup assistant starts by itself. Or try the demo household first.

What changed in each version: [CHANGELOG](https://github.com/checkner89/alltagshub/blob/main/CHANGELOG.md).

## Help and support

[Illustrated guide](https://github.com/checkner89/alltagshub/blob/main/docs/USER-GUIDE.en.md) · [Report a bug or suggest an idea](https://github.com/checkner89/alltagshub/issues/new/choose) · [Community thread](https://community.home-assistant.io/t/alltagshub-a-shared-household-planner-for-home-assistant-with-chores-meal-planning-and-shopping-lists/1038085) · [Buy Me a Coffee](https://buymeacoffee.com/christophht)
