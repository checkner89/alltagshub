<p align="center"><img src="https://raw.githubusercontent.com/checkner89/alltagshub/main/custom_components/haushalt_planer/brand/icon@2x.png" width="96" height="96" alt="Alltagshub"></p>

<h1 align="center">Alltagshub</h1>

<p align="center">Plan chores, meals and events together in Home Assistant.</p>

<p align="center">
<img src="https://img.shields.io/badge/Version-0.53.0-115e55" alt="Version 0.53.0">
<img src="https://img.shields.io/badge/Home%20Assistant-2026.11%2B-41BDF5" alt="Home Assistant 2026.11+">
<img src="https://img.shields.io/badge/HACS-Custom-41BDF5" alt="HACS Custom">
</p>

<p align="center"><a href="https://github.com/checkner89/alltagshub/blob/main/docs/USER-GUIDE.en.md">User guide</a> · <a href="https://github.com/checkner89/alltagshub/releases">Releases</a> · <a href="https://github.com/checkner89/alltagshub/blob/main/README.md">Deutsch</a></p>

Consistent cards, calm accent colors, eight palettes and adaptive views. The visual system follows the selected light/dark appearance.

## Interface design

Create a task directly in Tasks or via quick add. A dedicated form replaces bulk editing in this workflow; the library offers search, filters, pages of up to 25 tasks and individual editing. Visible ISO dates use DD.MM.YYYY.

Today prioritizes tasks, appointments and shopping. Collapse desktop navigation to icons and set up calendars directly in the appointments card, which shows up to three relevant events with time ranges. Use **Customize Today cards** to hide optional cards locally.

The family plan has a compact entry on Today, with management in the family area. Task forms use available width and checking shopping items preserves scroll position.

A shared spacing and typography system connects the modules. Household progress, calendar data and recipe photography form the visual hierarchy, while navigation, metrics and controls remain understated. All eight palettes and existing workflows remain available. Age-adapted child dashboards retain their character.

## New in 0.53.0 · Four-step setup, HA lists and calendars

On first open, an assistant asks who lives with you (Home Assistant persons are preselected), which features you want, which chores you start with and which calendars and German state apply. Your weekly plan is ready afterwards; nothing is saved until you tap Done. Adding the integration no longer asks for a password.

Alltagshub now also talks to Home Assistant directly: the shopping list and tasks appear as HA to-do lists, the household and meal plans as HA calendars. Actions such as “complete task” and events let you build automations, NFC tags and voice commands.

## New in 0.52.0 · Calendars on every device, calmer meal plan

Your calendar selection now belongs to your account, so your phone shows the same calendars as your computer. Today lists only today's appointments. The meal plan uses the calendar's week header and keeps empty days slim. More explanatory text is gone.

## New in 0.51.0 · A calmer calendar with school breaks and holidays

The calendar shows the week as a clean date strip with dots for tasks and events, then school breaks and public holidays, then the days with the time on the left and the title on the right. Calendar selection and refresh live together in **Manage calendars** at the end of the page. School breaks and holidays are set once for the whole household in **Settings → Calendar**, for all 16 German states. Explanatory text that did not help with using the app is gone everywhere, and settings are more compact. Since 0.51.1, waste collection dates also live in **Settings → Calendar**.

## New in 0.50.0 · Richer demo and one place for Today settings

The demo now shows a full three-person household with hints on what to try on each page. Set person and start area right under **Customize view**; shopping items on Today can always be ticked off.

## New in 0.49.1 · Today without duplicates

Today now ends with your cards instead of quick add and legacy status cards. Create entries with the **+** at the top; **Customize view** opens the settings right below the title. The bottom bar sits flush with the edge again.

## New in 0.49.0 · Clearer navigation and order

The sidebar and More sheet show the same areas under the same names, and nothing is hidden under "More areas". Every page shows content first and tools second: appointments and tasks lead Today, the week comes before the week generator and the stock list before the form. "Customize view" opens the Today cards directly.

## New in 0.48.1 · Tile design on every page

Every area now shows a large page title on the canvas instead of a header box. Actions are rounded pills, filters share one row on phones and the bottom bar floats above the content. Enabled module switches show the accent color again, and long words on buttons hyphenate cleanly.

## New in 0.48.0 · Tile design

Today shows suggestions first in a slim "Good to know" strip that disappears when nothing needs attention. Cards use round tinted icons, metrics and quick actions are tiles and actions are pills. Meals from a linked meal calendar such as Mela now also appear on Today. Deleting meals and recipes and archiving maintenance work again.

## Designstudio · Linen

The new interface follows the approved Designstudio concept: desktop sidebar, compact three-column Today view and single-column mobile cards. Device/general settings offer eight color palettes and light/dark/system. Existing color selections are retained per HA account and browser. New device preferences start with Linen.


## New in 0.46.11 · Shopping & navigation

A compact status strip and one category-grouped shopping list replace oversized individual cards. Completed items remain separate.

Icon menus and direct mobile routes no longer show redundant arrows; labeled disclosures remain recognizable.

Suggestions appear in one compact, visually unified dropdown without individual button outlines. Tap a suggestion to select it directly. Adjust quantities using minus, plus or decimal input; units and free text remain available. More compact mobile shopping layout. Quantity, category and destination are grouped, with free text, custom category and note under More details.

## New in 0.46.9 · Smart Family & Home

Fortnightly timetables anchored to the start date, manual lesson cancellations, personal absences, optional HA presence checks for reminders, and a manual household push vacation mode. Departure and return checklists and an optional HA binary sensor extend family planning. Development candidate; full CI and device tests not yet confirmed.

## New in 0.46.0 · Smart Family & Home: school holiday pause

Individual timetable entries can opt in to school holiday pauses. Affected occurrences in the next seven days are marked as cancelled during school holidays in the family week and authorized profile overview. The existing regional calendar consent and state selection are reused. Without confirmed holiday data, the status remains unknown. Saved lessons are never deleted.

## New in 0.45.9 · Family life and everyday organization

Shared annual birthdays and anniversaries, holiday planning with packing templates and editable outings including existing Komoot tour links. Authorized family profiles gain timetables, regular activities and holiday childcare, with daily or weekly recurrence and a dedicated seven-day view. Only deliberately shared occasions and trips appear in the shared family week.

## New in 0.44.9 · Household insights and regional calendars

Opt-in regional school and public holiday calendars for all 16 German states, shown in the calendar and dashboard. Public data from [OpenHolidays API](https://www.openholidaysapi.org/) (ODbL 1.0); only state, holiday type and week are sent. Monthly household and personal workload reviews, matched planned/actual time differences, current shopping overview, separate consumption/disposal records, expiry guidance and customizable insights. No invented time savings, purchase prices or mental-load scores.

## New in 0.43.9 · Smart reminders and automation

Recurring shared reminders (daily, weekly or fortnightly), postpone until tomorrow without shifting cadence, notification centre filters and reminder drafts from tasks, maintenance, stock and warranties. Five opt-in push rules supplement the existing daily Companion App notification. Three sensors and one binary sensor provide aggregate signals for user-configured HA automations. No automatic device control.

## New in 0.42.9 · Household intelligence

Weekly suggestions with selectable days, optional grocery needs, dietary matching and shopping impact previews for newly planned recipes. The calendar flags possible overlapping timed events. Task recommendations show daily and weekly workload before confirmed reassignment. The dashboard highlights unassigned work and offers an optional AI daily briefing (explicit confirmation, aggregate counts only). No automatic rescheduling or adoption of AI output.

## New in 0.41.9 · Family & shopping

Optional child dashboard in three age styles, routines, parent-approved reward requests, local pocket money with wishes and savings goals, and shared family activities. Shopping includes 5,000 bilingual offline search terms and a quantity slider with units. Komoot support stores only explicitly added tour links. No bank connection or live location tracking.

## What’s on today?

Today uses distinct cards, task metrics with icons and actual task completion progress.

See which chores are due, what’s next on your calendar and what you still need to buy. Expand weekly goals and the household overview when you need more detail.

<img src="https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-today-overview-desktop.png" width="900" alt="Today with sample data">

## From recipe to shopping list

Import a recipe, adjust the servings and choose a day to cook it. Alltagshub scales the ingredients. Add what you need to your shopping list and check items off in the store.

<p align="center">
<img src="https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-recipe-mobile.png" width="250" alt="Adjust servings">
<img src="https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-shopping-mobile.png" width="250" alt="Shopping list">
</p>

## A shared plan for the week

Assign recurring chores to people and rooms. Use the calendar to see the week as a whole. Create private or shared profiles for school and care.

<img src="https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-calendar.png" width="900" alt="Weekly plan in demo mode">

## Choose modules for your home

- **Household** – Organize projects, inventory, maintenance and finances.
- **Motivation** – Set shared goals, earn points and redeem rewards.
- **Home Assistant** – Connect calendars, sensors and dashboard cards.
- **Appearance** – German or English, light and dark themes, phones and wall tablets.

Household data is stored locally in Home Assistant. Optional AI services and external imports may send data to their providers. Screenshots use sample data.

## Installation and first steps

[![Open in Home Assistant Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=checkner89&repository=alltagshub&category=integration)

**Requirement:** Home Assistant 2026.11 or newer. Alltagshub is available as a custom repository; listing in the default catalogue has not been confirmed.

1. Open **Settings → Marketplace → Add from link**.
2. Add `https://github.com/checkner89/alltagshub` as an integration and install Alltagshub.
3. Restart Home Assistant. Open **Settings → Devices & services → Add integration** and choose Alltagshub.
4. Open Alltagshub in the sidebar. The setup assistant asks in four steps for people, features, first tasks and calendars. Or try the demo first.

## Help and support

[Illustrated guide](https://github.com/checkner89/alltagshub/blob/main/docs/USER-GUIDE.en.md) · [Report a bug or suggest an idea](https://github.com/checkner89/alltagshub/issues/new/choose) · [Buy Me a Coffee](https://buymeacoffee.com/christophht)
