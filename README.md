<p align="center"><img src="https://raw.githubusercontent.com/checkner89/alltagshub/main/assets/readme/banner-en.png" width="900" alt="Alltagshub. One home. One plan. Chores, meals, shopping and the family calendar in one place, built into Home Assistant"></p>

<p align="center">
<img src="https://img.shields.io/badge/Version-0.81.1-115e55" alt="Version 0.81.1">
<img src="https://img.shields.io/badge/Home%20Assistant-2026.11%2B-41BDF5" alt="Home Assistant 2026.11+">
<img src="https://img.shields.io/badge/HACS-Custom-41BDF5" alt="HACS Custom">
<img src="https://img.shields.io/badge/License-Apache%202.0-6b6157" alt="License Apache 2.0">
<a href="https://github.com/sponsors/checkner89"><img src="https://img.shields.io/badge/Sponsor-GitHub%20Sponsors-ea4aaa?logo=githubsponsors&logoColor=white" alt="Support Alltagshub on GitHub Sponsors"></a>
</p>

<p align="center"><a href="https://github.com/checkner89/alltagshub/blob/main/docs/USER-GUIDE.en.md">User guide</a> · <a href="https://github.com/checkner89/alltagshub/releases">Releases</a> · <a href="https://github.com/checkner89/alltagshub/blob/main/README.de.md">Deutsch</a></p>

<p align="center">
<a href="https://my.home-assistant.io/redirect/marketplace_repository/?owner=checkner89&repository=alltagshub&category=integration"><img src="https://my.home-assistant.io/badges/marketplace_repository.svg" alt="Open in Home Assistant Marketplace"></a>
<a href="https://my.home-assistant.io/redirect/config_flow_start/?domain=haushalt_planer"><img src="https://my.home-assistant.io/badges/config_flow_start.svg" alt="Add integration"></a>
</p>

<h3 align="center">One home. One plan.</h3>
<p align="center"><b>The family hub for Home Assistant.</b> Like a family wall display or a family organizer app, but on the tablet you already own.<br>Private, local and free.</p>

Your household runs on five apps and a lot of “who was supposed to do that?”. Alltagshub puts chores, meals, shopping and the family calendar where your home already is: in Home Assistant. Everyone sees what is due today, chores are shared fairly, and the shopping list fills itself from the meal plan.

<p align="center"><img src="https://raw.githubusercontent.com/checkner89/alltagshub/main/assets/readme/showcase-today-en.jpg" width="100%" alt="Today page with tasks, appointments, meals and shopping"></p>

**Today.** The start page greets you by name and sums up the day in one line: the date, how many tasks are open and what is for dinner. Below it you tick off your chores directly, see today's appointments from your Home Assistant calendars and what is still missing in the kitchen. Hints such as low stock or a due filter change are collected in one quiet card instead of scattered banners. Every household member sees their own tasks first, and a progress ring shows how far the day has come. Optional rotations, skill matching, substitutes and a voluntary task pool extend fair planning.

<p align="center"><img src="https://raw.githubusercontent.com/checkner89/alltagshub/main/assets/readme/showcase-studio-en.jpg" width="100%" alt="Start page in edit mode with widgets on a laptop and a phone"></p>

**Your start page.** Put the start page together yourself from seventeen widgets, from tasks and calendar to weather, waste collection, shopping budget and notes. Each widget comes in four sizes and changes its content with it: a single number, the next item, a list to tick off or the full width. Desktop, tablet, phone and wall tablet each keep their own layout in your Home Assistant account, so the phone stays short while the wall tablet shows more. Nothing changes until you tap Done, and templates like "My day" or "Family hub" give you a quick start. On phones and touch tablets, the optional bottom navigation keeps shortcut labels readable even at narrow widths.

<p align="center"><img src="https://raw.githubusercontent.com/checkner89/alltagshub/main/assets/readme/showcase-wall-en.jpg" width="100%" alt="Wall display on a tablet with chores per person and a photo frame"></p>

**Wall display.** An old tablet becomes the family display in the hallway or kitchen. Every person gets a column with their chores, next to appointments, meals and the shopping list, and the clock stays readable from across the room. When nobody is looking, it turns into a photo frame from your Home Assistant media folder and dims at night. A PIN child lock keeps the kids in the wall view, checked by Home Assistant, and it never opens on a connection error. Choose the visible contents, current weather and named layouts for different tablets in the wall tablet settings. Named profiles support configurable card sizes, layout preview, optional daily forecasts and circular member photos. Add screensavers with photos, video, camera streams or compatible HTTPS websites, configurable shortcuts and PIN-protected local guest Wi-Fi QR codes or notes. Discreet calendar, PIN display privacy, personal sign-in and accessibility options including e-ink and large text are configurable per display.

<p align="center"><img src="https://raw.githubusercontent.com/checkner89/alltagshub/main/assets/readme/showcase-kitchen-en.jpg" width="100%" alt="Meal plan, recipe and shopping list on phones"></p>

**Kitchen.** Plan the week with a row per day and fixed places for lunch and dinner. Recipes come from websites, PDFs, photos or Mela files, scale to any number of servings and open in a cooking mode with large steps. One tap sends only the missing ingredients to the shared list, already sorted into the right aisle, and skips what is in the pantry. If you like, the optional AI suggests meals for the week from your own recipes and the season. Ingredients can be structured with quantities, groups and cooking steps. Tags, cookbooks and ratings help you find recipes; time and weekday rules guide weekly planning. Structured ingredients support explicit metric and imperial units. Cooking and shopping statistics show recorded cooking days and the status of the current local shopping list. The meal plan offers a responsive month overview. Individual weekly drafts can be locked while the remaining suggestions are regenerated. Optional voice commands control cooking steps and timers in supported browsers. Paprika and Tandoor exports can also be imported as nested recipe archives. Personal cooking notes are kept separate from shared recipes. Review and explicitly confirm pantry consumption in cooking mode. Batch cooking and linked leftovers avoid double-counting ingredients. Optional allergen declarations, nutrition sources, shared comments and step timer suggestions complement recipe planning. Weekly suggestions and cooking stock previews use eligible lots in earliest recorded date order, without counting lots past their recorded date.

<p align="center"><img src="https://raw.githubusercontent.com/checkner89/alltagshub/main/assets/readme/showcase-shopping-en.jpg" width="100%" alt="Shopping list on a laptop and in shopping mode on a phone"></p>

**Shopping.** There is one list for the whole household, sorted by aisle so you walk through the store once. The shopping mode shows large rows and keeps working without Wi-Fi; changes sync when you are back online. Quantities, several lists for different stores and favourites are included, and an optional monthly budget shows what is left. After shopping, the pantry is updated in one step. Product favourites retain a local history of manually saved catalog prices, with date, quantity and preferred list. Replenishment uses combined date-eligible stock across lots with matching names and compatible units. Mark frozen lots with their storage type and freezing date, filter the freezer and create shared thaw reminders. An expiring HA guest account can be limited to a single list; rejected offline changes are reported instead of silently overwriting changed items.

<p align="center"><img src="https://raw.githubusercontent.com/checkner89/alltagshub/main/assets/readme/showcase-calendar-en.jpg" width="100%" alt="Family calendar with appointments, meals and holidays"></p>

**Calendar.** The week view brings together your Home Assistant calendars, household tasks and the meal plan. School holidays and public holidays for all 16 German states are already built in. You can filter appointments by calendar or title and switch between week, list and a view per calendar. Every account chooses its own calendars, and appointments are never copied into Alltagshub.

<p align="center"><img src="https://raw.githubusercontent.com/checkner89/alltagshub/main/assets/readme/showcase-family-en.jpg" width="100%" alt="Child and teen views"></p>

**Kids.** Children get their own playful view with picture routines like brushing teeth, split into small steps they can do on their own. Teens get a calmer list with the same points. Shared weekly goals, levels and a reward shop that you fill yourself keep everyone motivated without turning chores into a fight. Parents decide which profiles exist and what each child can see.

<p align="center"><img src="https://raw.githubusercontent.com/checkner89/alltagshub/main/assets/readme/showcase-home-en.jpg" width="100%" alt="Maintenance list and projects"></p>

**House.** Recurring upkeep like filters, heating service or smoke alarm tests comes up on time, by date or by operating hours of a device. Bigger plans become projects with steps and progress. The inventory keeps receipts, serial numbers and warranty dates, and reminds you before a warranty runs out. Pet profiles keep care logs and recurring reminders for authorized household members. Inventory items can also link to HA entities and track spare parts with minimum stock levels. Everything links to rooms, so you see at a glance what belongs where.

<p align="center"><img src="https://raw.githubusercontent.com/checkner89/alltagshub/main/assets/readme/showcase-finance-en.jpg" width="100%" alt="Finance page with budget, savings goal and statement import"></p>

**Money.** Household books with budgets per category, fixed costs, contracts and savings goals, private for each person unless you share a book. Bank statements come in as CSV or CAMT files, duplicates are recognised, and category rules like "REWE" to groceries sort the bookings for you. If you want, bookings can be fetched read only through Enable Banking with your own free account; your bank login never touches Alltagshub. Shared household books can track expense shares and recorded settlements. Financial planning shows possible recurring expenses and planned cash flow.

<p align="center"><img src="https://raw.githubusercontent.com/checkner89/alltagshub/main/assets/readme/showcase-design-en.jpg" width="100%" alt="Design studio in light and dark mode"></p>

**Your look.** Choose from eight colour themes, light or dark mode or following the system, and the look carries through every page. Alltagshub speaks nine languages and follows the language of your Home Assistant user. Children's views have their own colourful style, and the interface stays readable with large text and clear contrast.

<p align="center"><img src="https://raw.githubusercontent.com/checkner89/alltagshub/main/assets/readme/showcase-seasons-en.jpg" width="100%" alt="Five phones with the Christmas, New Year’s Eve, Winter, Easter and Summer themes"></p>

**Seasonal themes.** Christmas with a waving Santa and a light chain, New Year’s Eve with fireworks, Winter with snowy firs, Easter with a bunny and painted eggs, Summer with sun, sea and a sailing boat. Choose subtle, festive or playful and switch the small animations off if you like. Everything works in light and dark, and with reduced motion the motifs stay still.

<p align="center"><img src="https://raw.githubusercontent.com/checkner89/alltagshub/main/assets/readme/showcase-ha-en.jpg" width="100%" alt="Assist answers, native entities and an NFC automation"></p>

**Made for Home Assistant.** Alltagshub is a real Home Assistant integration, not an add-on website. Shopping list, tasks and meal plan appear as native to-do lists and calendars, and actions and events let automations tick off chores, for example when the robot vacuum finishes or an NFC tag is scanned. Assist answers questions like "What is for dinner?" by voice, and push notifications go to the Home Assistant app. All data stays in your Home Assistant, with backups you can download.

<p align="center"><img src="https://raw.githubusercontent.com/checkner89/alltagshub/main/assets/readme/showcase-tour-en.jpg" width="100%" alt="Guided tour with a practice task on a laptop and the tutorial center on a phone"></p>

**Guided tour.** New to Alltagshub, or someone new in the household? The guided tour walks you through the real interface step by step and highlights what matters on each page. You create and tick off a practice task, and your real lists, finances and points stay exactly as they are. Back, Skip and Pause are always there, and next time the tour picks up where you left off. More tours cover the kitchen, tasks and home, family, finances, the wall display and what is new in each version, and only show up for features you actually use. Kids get their own small practice mission. Open everything again any time through the ellipsis menu → Help & tutorials. Help & tutorials also includes a locally searchable FAQ with topics and keywords.

## Why Alltagshub

*Alltag* is German for everyday life. Alltagshub is the hub for yours: one home, one plan, and everyone knows what is next.

| | Alltagshub | Family wall displays | Family organizer apps |
|---|---|---|---|
| Hardware | any tablet, phone or browser | their own device | your phone |
| Price | free | device plus subscription for extras | often a subscription |
| Your data | stays in your Home Assistant | vendor cloud | vendor cloud |
| Smart home | robot vacuum, washer or NFC tag tick chores off | no | no |

## What you get

- **Your start page:** put it together from seventeen widgets including weather, waste collection, notes and a tile back to your Home Assistant dashboards in four sizes, with options per widget, templates, undo and a separate layout for desktop, tablet, phone and wall tablet, stored in your HA account.
- **Today at a glance:** your tasks, today's appointments, what's for dinner and what's missing, ticked off right there.
- **Every page your way:** rearrange the start page and every other page with "Customize page", hide sections and add widgets. Create your own pages with a name, icon and widgets.
- **Seasonal themes:** Christmas, New Year’s Eve, Winter, Easter and Summer, subtle, festive or playful with small animations.
- **Wall display:** fullscreen view for a wall tablet with chores per person, appointments, meals and the shopping list. Photo frame from your Home Assistant media folder, dimmer at night, child lock with a PIN.
- **Fair chores:** recurring tasks are shared by availability, absences and a weekly time budget. Tasks like changing a filter can repeat a set time after they were last done.
- **From recipe to shopping list:** plan the week or let it be suggested from your own recipes, no AI needed, scale servings, send missing ingredients to the shared list. Import recipes from Mela or Mealie, optionally with Mealie recipe photos.
- **One calendar:** your HA calendars, meal plan, tasks, and school holidays and public holidays for all 16 German states. Filter appointments by calendar or title, as a week plan, a list or by calendar.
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

## Support Alltagshub

Alltagshub is free and stays free, with no subscription and no locked features. If it saves you time every day, you can support its development on [GitHub Sponsors](https://github.com/sponsors/checkner89), monthly or once, or [buy me a coffee](https://buymeacoffee.com/christophht). In Home Assistant both links are under Settings → General → Support Alltagshub.

## License

Apache License 2.0, see [LICENSE](LICENSE). The license covers the code, not the name: “Alltagshub” and the logo may not be used for other products.

The start page editor protects open drafts. Calendar errors offer Retry. Shopping previews identify ambiguous recipe ingredients for individual review.

A task for today needs only a title. The global plus menu and the Tasks module open the same task editor. Calendar task filters distinguish people, rooms and focus. Projects group tasks with search, status filters and task creation in the right project. Templates remain available in the task library. The user guide explains quick creation and scheduling.


**Kitchen devices and actions:** Administrators link recipes to HA entities (read-only status) and scripts/automations. Every execution requires explicit confirmation.


**Recipe sharing and cooking videos:** Android share sheet → Copy recipe and open → Import shared recipe. Clipboard access is explicit. Video import uses public structured metadata or pasted recipe text/transcripts; no automatic audio transcription.


**Manage calendars:** Configure sources and regional holidays under Settings → General → Calendar (also linked from Integrations → Calendar sources). Non-administrators choose their personal sources in device settings. The calendar retains a direct settings shortcut and manual refresh.

**Mobile views:** Meal entries place their actions below the title when space is limited. Personal reward points are distinguished from shared goals.

**Supermarket profiles:** Administrators manage profiles under **Settings → General → Shopping**. Select aisle order directly on the shopping list. Independent aisle ordering per store, selectable per list. Administrators may opt in to an arrival reminder using a HA zone and a person with mobile notifications enabled. Only on entry with open items, once daily; no location history.


**Preparation and thawing:** Create a shared reminder with date, time and note from a saved meal. It is independently editable in the notification center. Mobile delivery uses the existing reminder settings.


**Recurring Mealie sync:** Administrators can enable a one-way sync every 6, 12 or 24 hours, run it manually or disable it. The token is stored separately in HA. Local changes, deletions and conflicts are not overwritten; missing remote recipes are not deleted locally. Images remain part of the manual import.

Family plan includes a noticeboard with expiry and explicit child visibility.

Children can read tasks aloud using a local device voice and, if enabled, request help from an adult through Users & devices.

Homework supports study dates and estimated minutes, and the authorized family overview shows seven days of recorded appointments and absences.

Shared goals support flexible progress units and optional family rewards with one-time confirmation.

School calendars can be connected through supported HA calendar integrations and copied as homework drafts. Task points can be configured individually; aggregate task counts work with HA Companion watch complications.

Connected household services provide a local aggregate overview and explicit task completion previews for authorized HA accounts.

Optional AI weekly suggestions use aggregate counts only, with your explicit consent.

Authenticated Assist requests support local weekly counts and explicit task confirmation.

An optional development adapter supports a confirmed, read-only Tandoor recipe import.

Under **Settings → Integrations**, optional Tandoor recipe and Grocy stock imports offer explicit previews without upstream writes.

Optional native HA to-do imports, calendar counts and a separate read-only MCP tool set extend Connected Household.

The daily task overview uses a compact progress bar. Pantry storage options are grouped under additional details.

Quick task creation lets you choose the assignee directly after the due date, without opening More details.

The detailed task editor keeps due/start date, assignee and effort visible. Open the labelled sections for recurrence and scheduling, description and checklist, room/project/priority, and automatic completion.

Calendar event views and Filters share a compact toolbar. Expand Filters to search events or choose a calendar; the number shows how many criteria are active.

Recipe search and filters lead directly to results. Cooking statistics, cookbook management and food aliases are below the recipe list; active bulk-edit controls remain beside the results.

The optional AI daily briefing shows concise planning ideas on request. Weekly planning is in a separate expandable section. The exact aggregate counts remain visible before consent, and no household changes are made automatically.

General settings are grouped by everyday life, household setup, data and security, help, and reset data. Notifications and vacations are near the top; destructive actions remain at the end.

Search the local FAQ from Help & tutorials. Selected answers now include step-by-step instructions and a related tutorial when available.

The finance overview distinguishes booked and projected balances. Open Filter bookings to search or filter by direction and status; active criteria are counted. The top Add booking action remains primary.

In demo mode, assign sample tasks to Alex, Sam or Mia and filter tasks by person on the dashboard and task views. Changes stay in the demo and are discarded on reset.
