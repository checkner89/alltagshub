<p align="center"><img src="https://raw.githubusercontent.com/checkner89/alltagshub/main/assets/readme/banner-en.png" width="900" alt="Alltagshub: chores, meals, shopping and family calendar in one place, built into Home Assistant"></p>

<p align="center">
<img src="https://img.shields.io/badge/Version-0.62.1-115e55" alt="Version 0.62.1">
<img src="https://img.shields.io/badge/Home%20Assistant-2026.11%2B-41BDF5" alt="Home Assistant 2026.11+">
<img src="https://img.shields.io/badge/HACS-Custom-41BDF5" alt="HACS Custom">
<img src="https://img.shields.io/badge/License-Apache%202.0-6b6157" alt="License Apache 2.0">
</p>

<p align="center"><a href="https://github.com/checkner89/alltagshub/blob/main/docs/USER-GUIDE.en.md">User guide</a> · <a href="https://github.com/checkner89/alltagshub/releases">Releases</a> · <a href="https://github.com/checkner89/alltagshub/blob/main/README.de.md">Deutsch</a></p>

<p align="center">
<a href="https://my.home-assistant.io/redirect/marketplace_repository/?owner=checkner89&repository=alltagshub&category=integration"><img src="https://my.home-assistant.io/badges/marketplace_repository.svg" alt="Open in Home Assistant Marketplace"></a>
<a href="https://my.home-assistant.io/redirect/config_flow_start/?domain=haushalt_planer"><img src="https://my.home-assistant.io/badges/config_flow_start.svg" alt="Add integration"></a>
</p>

<h3 align="center">The family hub for Home Assistant</h3>
<p align="center">Like a family wall display or a family organizer app, but on the tablet you already own.<br>Private, local and free.</p>

Your household runs on five apps and a lot of “who was supposed to do that?”. Alltagshub puts chores, meals, shopping and the family calendar where your home already is: in Home Assistant. Everyone sees what is due today, chores are shared fairly, and the shopping list fills itself from the meal plan.

<p align="center"><img src="https://raw.githubusercontent.com/checkner89/alltagshub/main/assets/readme/showcase-today-en.jpg" width="900" alt="Today page with tasks, appointments, meals and shopping"></p>
<p align="center"><b>Today.</b> Open Alltagshub and you see what matters right now: who does which chore, what is on the calendar, what is for dinner and what is missing. Tick things off right there.</p>

<p align="center"><img src="https://raw.githubusercontent.com/checkner89/alltagshub/main/assets/readme/showcase-wall-en.jpg" width="900" alt="Wall display on a tablet with chores per person and a photo frame"></p>
<p align="center"><b>Wall display.</b> Turn an old tablet into a family display: one column per person, appointments, meals and shopping, a photo frame from your HA media and a child lock. No extra device, no subscription.</p>

<p align="center"><img src="https://raw.githubusercontent.com/checkner89/alltagshub/main/assets/readme/showcase-kitchen-en.jpg" width="900" alt="Meal plan, recipe and shopping list on phones"></p>
<p align="center"><b>Kitchen.</b> Plan the week with lunch and dinner per day, import recipes, scale servings and send only the missing ingredients to the shared list.</p>

<p align="center"><img src="https://raw.githubusercontent.com/checkner89/alltagshub/main/assets/readme/showcase-shopping-en.jpg" width="900" alt="Shopping list on a laptop and in shopping mode on a phone"></p>
<p align="center"><b>Shopping.</b> One list for everyone, sorted by aisle, with a shopping mode for the store. It keeps working without Wi-Fi and knows what is already in the pantry.</p>

<p align="center"><img src="https://raw.githubusercontent.com/checkner89/alltagshub/main/assets/readme/showcase-calendar-en.jpg" width="900" alt="Family calendar with appointments, meals and holidays"></p>
<p align="center"><b>Calendar.</b> Your Home Assistant calendars, tasks and meals in one week view, with school holidays and public holidays for all 16 German states.</p>

<p align="center"><img src="https://raw.githubusercontent.com/checkner89/alltagshub/main/assets/readme/showcase-family-en.jpg" width="900" alt="Child and teen views"></p>
<p align="center"><b>Kids.</b> Children get picture routines and small steps, teens get their own list. Points, goals and rewards keep everyone on board.</p>

<p align="center"><img src="https://raw.githubusercontent.com/checkner89/alltagshub/main/assets/readme/showcase-home-en.jpg" width="900" alt="Maintenance list and projects"></p>
<p align="center"><b>House.</b> Filters, heating service and smoke alarm tests come up on time, also by operating hours. Projects have steps, the inventory keeps receipts and warranties.</p>

<p align="center"><img src="https://raw.githubusercontent.com/checkner89/alltagshub/main/assets/readme/showcase-finance-en.jpg" width="900" alt="Finance page with budget, savings goal and statement import"></p>
<p align="center"><b>Money.</b> Budgets, fixed costs and savings goals, private per person. Import bank statements as CSV or CAMT, or fetch them read only through Enable Banking.</p>

<p align="center"><img src="https://raw.githubusercontent.com/checkner89/alltagshub/main/assets/readme/showcase-design-en.jpg" width="900" alt="Design studio in light and dark mode"></p>
<p align="center"><b>Your look.</b> Colours, type, light or dark mode and nine languages that follow your Home Assistant.</p>

<p align="center"><img src="https://raw.githubusercontent.com/checkner89/alltagshub/main/assets/readme/showcase-ha-en.jpg" width="900" alt="Assist answers, native entities and an NFC automation"></p>
<p align="center"><b>Made for Home Assistant.</b> Native to-do lists and calendars, actions and events for automations, and questions by voice through Assist.</p>

## Why Alltagshub

| | Alltagshub | Family wall displays | Family organizer apps |
|---|---|---|---|
| Hardware | any tablet, phone or browser | their own device | your phone |
| Price | free | device plus subscription for extras | often a subscription |
| Your data | stays in your Home Assistant | vendor cloud | vendor cloud |
| Smart home | robot vacuum, washer or NFC tag tick chores off | no | no |

## What you get

- **Dashboard Studio:** optionally arrange the available Today widgets, choose S/M/L/XL sizes and save separate phone, tablet and desktop layouts to your HA account. Changes require confirmation. The searchable widget library includes empty states for enabled modules. Five optional layout presets give you a starting point without saving changes automatically. Copy saved device layouts or import and export layout-only JSON files. A wall-display preset keeps the kiosk clock and avoids duplicate overview cards. Unpaired small phone widgets fill their row, and import controls use the selected language.
- **Today at a glance:** your tasks, today's appointments, what's for dinner and what's missing, ticked off right there.
- **Wall display:** fullscreen view for a wall tablet with chores per person, appointments, meals and the shopping list. Photo frame from your Home Assistant media folder, dimmer at night, child lock with a PIN. Leaving the wall display checks the lock status again; a connection error does not unlock it. The lock dialog supports keyboard entry and small landscape screens. Exiting browser fullscreen does not unlock the wall display.
- **Fair chores:** recurring tasks are shared by availability, absences and a weekly time budget.
- **From recipe to shopping list:** plan the week or let it be suggested from your own recipes, no AI needed, scale servings, send missing ingredients to the shared list. Import recipes from Mela or Mealie.
- **One calendar:** your HA calendars, meal plan, tasks, and school holidays and public holidays for all 16 German states. Filter already loaded native events by calendar or title without changing connected calendars. Choose the inline week plan, a dated agenda or a list grouped by calendar. Family profiles also offer temporary event filters; stale previews cannot be copied into a draft.
- **Move in easily:** take over lists from Bring!, Mealie, Grocy, Google Tasks, Microsoft To Do or any other HA to-do list, or paste a list copied out of Cozi.
- **In your language:** German, English, French, Dutch, Polish, Danish, Spanish, Italian and Swedish, following your Home Assistant language. Assist answers and push reminders too.
- **Set up in two minutes:** a four-step assistant picks up your HA persons, features, starter chores and calendars.
- **Works when the Wi-Fi doesn't:** keep adding and ticking off shopping items without a connection; they are sent once it is back. A monthly shopping budget from amounts you type in, no bank link.
- **Optional:** pantry, home maintenance (also by operating hours), family area with child views and picture routines, pets, appointments pasted from an email, challenges and rewards, finances with bank statement import and optional bank sync.

## Made for Home Assistant

- `todo.alltagshub_einkaufsliste` and `todo.alltagshub_aufgaben`: shopping list and this week's chores as native to-do lists, for the built-in to-do card and Assist.
- `calendar.alltagshub_haushaltsplan` and `calendar.alltagshub_essensplan` for any calendar card.
- **Assist answers out of the box:** “What's for dinner today?”, “What does Mia have to do today?”, “What's on the shopping list?”, “Take out the trash is done”. In German too.
- Actions `haushalt_planer.complete_task` and `haushalt_planer.add_shopping_item`, events `haushalt_planer_task_completed` and `haushalt_planer_shopping_item_added`: NFC tag on the bin, a button at the door, “robot vacuum finished”.
- Uses your HA users, persons, calendars, areas and media, sensors for your dashboards, reminders through the Companion App.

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

## Installation

**Requirement:** Home Assistant 2026.11 or newer.

1. Click **Open in Home Assistant Marketplace** above, or open **Settings → Marketplace → Add from link** and add `https://github.com/checkner89/alltagshub` as an integration.
2. Install Alltagshub and restart Home Assistant.
3. Click **Add integration** above, or open **Settings → Devices & services → Add integration → Alltagshub**.
4. Open Alltagshub in the sidebar. The setup assistant starts by itself. Or try the demo household first.

**Wall tablet:** sign in on the tablet with its own HA account, open Alltagshub and tap **Wall display**. For a fixed wall tablet, open the address with `?wall=1` at the end. Details are in the [guide](https://github.com/checkner89/alltagshub/blob/main/docs/USER-GUIDE.en.md#wall-display).

<details><summary>More screenshots</summary>

<img src="https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-wall.png" width="900" alt="Wall display with sample data">
<img src="https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-today-overview-desktop.png" width="900" alt="Today with sample data">
<p align="center">
<img src="https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-recipe-mobile.png" width="250" alt="Adjust servings">
<img src="https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-shopping-mobile.png" width="250" alt="Shopping list">
</p>
</details>

Household data is stored locally in Home Assistant. Optional AI services and imports you start yourself (Mealie, product lookup) contact those services. Screenshots and the animation use sample data. What changed in each version: [CHANGELOG](https://github.com/checkner89/alltagshub/blob/main/CHANGELOG.md).

## Help and support

[Illustrated guide](https://github.com/checkner89/alltagshub/blob/main/docs/USER-GUIDE.en.md) · [Report a bug or suggest an idea](https://github.com/checkner89/alltagshub/issues/new/choose) · [Community thread](https://community.home-assistant.io/t/alltagshub-a-shared-household-planner-for-home-assistant-with-chores-meal-planning-and-shopping-lists/1038085) · [Buy Me a Coffee](https://buymeacoffee.com/christophht) · [GitHub Sponsors](https://github.com/sponsors/checkner89)

## License

Apache License 2.0, see [LICENSE](LICENSE). The license covers the code, not the name: “Alltagshub” and the logo may not be used for other products.
