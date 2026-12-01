# Alltagshub – Smart Household Manager for Home Assistant

![Alltagshub](https://raw.githubusercontent.com/checkner89/haushalt-planer/main/assets/alltagshub.svg)

**Your smart home. Your everyday life. All in one place.**

[![Quality checks](https://github.com/checkner89/haushalt-planer/actions/workflows/quality.yml/badge.svg)](https://github.com/checkner89/haushalt-planer/actions/workflows/quality.yml)
![Version](https://img.shields.io/badge/Version-0.9.1-115e55)
![Home Assistant](https://img.shields.io/badge/Home%20Assistant-2026.11%2B-41BDF5)
Version 0.9.1 · [Deutsch](README.md)

Alltagshub turns Home Assistant into a central hub for everyday life: share chores fairly, manage groceries and pantry stock, collect recipes, plan meals and keep track of home maintenance. Together, local-first and without another account.

![Dashboard with sample data](https://raw.githubusercontent.com/checkner89/haushalt-planer/main/assets/screenshots/en-dashboard.png)

## One household. One overview.

| Feature | What you can do |
| --- | --- |
| Dashboard & search | Personal home screen, quick actions, global search and outstanding chores. |
| Chores & calendar | Recurring and one-off tasks, rooms, priorities, checklists and fair allocation. |
| Shopping & pantry | Shared lists, minimum stock levels, storage locations and ingredient matching. |
| Recipes & meal planning | Mela import/export, favourites, cooking mode, fractional portion sliders and weekly meal plans. |
| Maintenance & projects | Maintenance intervals, due dates, history and project progress. |
| Gamification (optional) | Household points, levels, achievements, shared challenges and a personal reward shop. |
| Family & baby (optional) | Child profiles, care, nursing, sleep, growth, appointments and packing lists. |
| Finance (optional) | EUR ledger, monthly budgets, contracts, savings goals and reports. |
| Home Assistant | Sensors, optional reminders, HA areas and explicitly configured automatic task completion. |
| Users & devices | Roles, own-task permissions, personal sessions, device approval and restricted shared screen. |
| Setup & privacy | Setup guide, isolated demo, German/English, light/dark mode, optional password and ZIP backups. |

## Explore Alltagshub

### Chores and weekly planning

![Sample weekly calendar](https://raw.githubusercontent.com/checkner89/haushalt-planer/main/assets/screenshots/en-calendar.png)

### Reach goals together

![Challenges and XP](https://raw.githubusercontent.com/checkner89/haushalt-planer/main/assets/screenshots/en-challenges.png)

### Personal rewards

![Reward shop](https://raw.githubusercontent.com/checkner89/haushalt-planer/main/assets/screenshots/en-rewards.png)

### Recipes on your phone

![Recipe with portion slider](https://raw.githubusercontent.com/checkner89/haushalt-planer/main/assets/screenshots/en-recipe-mobile.png)

*All screenshots show the actual interface using fictional sample data.*

## Installation

[![Open in Home Assistant Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=checkner89&repository=haushalt-planer&category=integration)

Requires Home Assistant 2026.11 or newer.

1. Settings → Marketplace → Add from link. Repository: `checkner89/haushalt-planer`.
2. Install and add the integration under Devices & services. Restart Home Assistant after updates.
3. Open Alltagshub in the sidebar and follow the setup guide or explore the isolated demo.

Alltagshub is currently available as a custom repository. Inclusion in the default catalog has not yet been confirmed.

## Local and transparent

Household data and recipe images stay local. Configuration requires admin rights; personal assignments are tied to HA accounts. External meal calendars are read-only; Mela uses file exchange, not live sync. Backups are unencrypted and should be stored securely. The integration does not autonomously control devices.

### Private modules

Family and finance are disabled initially. Enable them in settings, create your own spaces and grant access individually to active HA users. Records stay local and are excluded from regular household ZIPs. Owners can export private JSON backups and CSV files. These files are unencrypted; importing creates a new private space without restoring old grants. No bank connection or medical interpretation. HA quick actions require an authenticated user and explicit opt-in; sensitive values do not appear in shared HA sensors.

## Feedback and support

[Issues and ideas](https://github.com/checkner89/haushalt-planer/issues) · [Releases](https://github.com/checkner89/haushalt-planer/releases)

Alltagshub is free. If it helps your household, leave a GitHub star or support development voluntarily.

[![Buy me a coffee](https://img.shields.io/badge/Buy%20me%20a%20coffee-FFDD00?style=flat&logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/christophht)

## Users, devices and security (0.9.1)

HA administrators manage Alltagshub roles in **Settings → General → Users & devices**. Unconfigured active accounts retain their existing rights. HA administrators remain administrators. Own-task permissions use the existing HA person link.

- Member: shared modules; own tasks or optionally others' tasks.
- Child: own tasks due today and shared shopping list.
- Guest: time-limited access to shared shopping.
- Kiosk: read today's tasks and edit shared shopping.
- Display: read today's tasks only.
- Blocked: no household data access.

For managed accounts, set a personal password first and then save the chosen role with device approval required. The device signs in using its own HA account and requests approval. Once approved, the personal password opens a session. Sessions expire after 15 minutes of inactivity or a maximum of 12 hours. Locking, changing the password or revoking a device ends the applicable sessions. Device credentials are tied to the HA account and are not HA access tokens. The personal session token is in memory; the device credential is stored locally in the browser. Switching users requires switching the HA account.

Alltagshub roles restrict Alltagshub only. Use a separate non-admin HA account for wall tablets; hiding menus is not an HA permission boundary. Private family and finance records retain their individual access grants and are unavailable to restricted roles. Policies and device approvals live in a separate store unaffected by household ZIP imports or resets. Include this store in native HA backups.

## Technical status and history (0.9.1)

Settings → General → Home Assistant integration includes system diagnostics, connectivity status and change history (HA administrator, unlocked settings when protected). History includes up to 300 shared writes within 30 days, without private family or finance records. Undo is limited to unchanged shopping status. Retry IDs cover selected shared actions; there is no offline write queue. Device presentation and a first Lovelace card are available from 0.9.1.

## Shopping, pantry and kitchen

Named local shopping lists represent stores or other purposes. Legacy items remain in the default list. Reorder standard categories for each store, and group items using custom categories. Deleting a list moves its items to the default list without deletion.

Product records support favourites, default quantity, category, preferred list, GTIN and optional EUR reference price. Local photo scanning requires browser BarcodeDetector support; manual entry and keyboard scanners remain available. The optional [Open Food Facts](https://world.openfoodfacts.org/) lookup sends only the barcode after explicit confirmation (the provider can see the source IP). Suggestions use Open Food Facts data (ODbL), may be incomplete, and require review before saving. No automatic external synchronization.

Separate warning, reorder and target thresholds, explicit consumption records and optional automatic replenishment on a stock mutation. Existing open items of the same name are not duplicated. Meal-week templates add entries without overwriting existing meals; assign cooks and edit three original starter recipes alongside the existing Mela library.

Matching ZIP backup scopes include new data and accept older backups. Missing list references are assigned to the default list; restoring pantry data disables automatic replenishment until re-enabled. 

## Device view and Lovelace

Under **More actions → Device settings**, configure tablet/kiosk presentation, optional browser fullscreen, startup page, accent, text size and quick navigation locally per HA account. Kiosk presentation does not replace the server-side kiosk role. Shortcuts can be reordered by dragging or arrow buttons.

Add `/haushalt_planer_static/overview-card.js?v=0.9.1` as a JavaScript module resource. Card: `type: custom:alltagshub-overview-card`, `view: tasks` (or `shopping` or `calendar`), optional `entity: sensor.<your_entity>` and `title`. The calendar card shows the next planned meal date, not external appointments. The card uses existing HA sensor permissions only.

## Consolidated calendar view

Under **Home → Calendar**, select up to five native HA calendars and load events for the displayed week. Automatic loading is optional. Times use HA's timezone. Calendar selection is stored locally per HA account; event text is not persisted. The view is read-only and requires valid Alltagshub access and HA read permission to every selected entity. Private descriptions and locations are omitted. Waste automation, inventory, notification centre and recurring finance entries are not part of this release.

## Waste collection and pickup dates

Under **Home → Calendar → Waste collection & pickup dates**, administrators can explicitly enable one-time preparation tasks from an existing HA collection calendar. Lead time: 0–2 days; duration: 1–60 minutes; horizon: 14 days. Event titles become shared task names after consent. Duplicates are avoided; existing tasks are not removed automatically. The 100-task limit applies. Collection automation is not automatically restored from a backup.

## Appearance and themes

Under **Settings → General → Design & colours** or **More actions → Device settings**, switch instantly between Sage, Ocean, Lavender, Sand, Terracotta and Graphite. Light, dark and system modes are independent. The preference is local to the HA account and browser; household data does not change.

## Inventory & notifications

Under **Home → Inventory**, manage objects, purchase and warranty dates, rooms, serial numbers and document references. Documents are text references to storage locations, not file uploads. Create maintenance explicitly from reusable templates. The notification centre combines due and upcoming tasks, stock expiry, maintenance, warranties and shared reminders. Exact times use HA's timezone; optional tablet hints appear only while Alltagshub is open, not as push notifications. Inventory and shared reminders are in the full household ZIP and inaccessible to restricted roles.

## Finances & contracts

Private finance books support booking templates, optional automatic planned recurrence, annual reports and provider, reference and cancellation deadlines for contracts. Automation requires owner consent and creates local planned entries only. No bank connections or payments. Restored finance templates have automatic generation disabled.

## Stability & performance (0.9.1)

Calendar events are displayed in batches of 30. In-memory calendar content expires after five minutes and reloads if automatic loading is enabled. Unavailable sources remain selected but are not queried. Quick navigation also supports inventory, maintenance and notifications. The notification centre includes next-week tasks and invalidates outdated reminder hints.

## Phone and wall tablet view (0.9.1)

Phones offer optional bottom navigation with up to four configurable shortcuts and **More**. Use **More actions → Device settings** to customize or disable it. Tablet/kiosk mode can optionally request screen wake lock when supported by the browser. The lock is limited to visible authorized views and released on hide or disconnect. No changes to HA permissions or system settings.

The Alltagshub header logo follows the selected theme. The appearance picker previews the logo in light and dark mode. The Marketplace icon remains unchanged.

The compact recipe library lets you tap the image or title to open a recipe; the star remains an independent favourite action. Search and favourites filter share one row.
