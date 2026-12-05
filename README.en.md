# Alltagshub – Smart Household Manager for Home Assistant

![Alltagshub](assets/alltagshub.svg)

**One home, one shared plan.**

[![Quality checks](https://github.com/checkner89/haushalt-planer/actions/workflows/quality.yml/badge.svg)](https://github.com/checkner89/haushalt-planer/actions/workflows/quality.yml)
![Version](https://img.shields.io/badge/Version-0.27.9-115e55)
![Home Assistant](https://img.shields.io/badge/Home%20Assistant-2026.11%2B-41BDF5)
Version 0.27.9 · [Deutsch](README.md) · [Detailed user guide](docs/USER-GUIDE.en.md) · [Releases](https://github.com/checkner89/haushalt-planer/releases)

Alltagshub combines everyday household organization and smart home features inside Home Assistant. Plan chores and meals, manage shopping and pantry stock, coordinate family life and keep track of maintenance and spending. The shared interface adapts to phones, tablets and desktops. No additional cloud account is required.

![Dashboard with fictional sample data](https://raw.githubusercontent.com/checkner89/haushalt-planer/documentation-assets/assets/screenshots/en-dashboard.png)

**How to use Alltagshub:** Start with the Today view, capture shopping and tasks quickly, then connect recipes, meal planning and pantry checks. Enable optional family, finance and AI modules only when needed.

**0.27.9 – Connection and release reliability (development candidate):** Improved session isolation and reconnection, explicit conflict review for one in-memory shopping draft in the standalone prototype, more robust local Android reminders and rotation handling. Native HA sign-in, persistent offline sync and remote push are not enabled. Physical device acceptance remains open. [Development scope](docs/ROADMAP-0.27.md).

## Features at a glance

**Connection reliability and calendars (0.20.9):** Weekly and family calendars refresh on detected reconnection when calendars are selected. Previously loaded events remain visible during refresh; permission or source changes clear cached events.

 After connectivity returns, shared data refreshes when no active draft blocks the update. Changes are never automatically queued offline.

**Platform & product experience:** The daily agenda combines authorized HA appointments, household tasks and local meal plans. Today shows up to three prioritized suggestions without duplicate shopping/task counters; calendar preview is opt-in. Focused shopping has reachable entry and item menus, family profiles are more compact, AI recipe alternatives are explicitly reviewed, and observed device states can be captured in a draft. The transport adapter is a foundation for further platforms. The separate [Android connection prototype](android-connect/README.md) opens HA externally; a native app with its own sign-in is not available yet.

**Intelligent Household:** The dashboard uses local rules to suggest overdue tasks and maintenance, low stock, date labels, meal planning and open shopping. Direct module paths, optional AI prompt templates and smart-home guidance help organize the household. Private profiles are not analyzed; no automatic AI calls, device links or automations are created.

**Product experience:** A calmer interface prioritizes daily tasks, meals and shopping. Optional shopping mode hides counters, list management and the pantry shortcut without altering records or inputs. Recipe presentation, family agenda and AI prompts are clearer. Existing permissions and confirmation rules remain unchanged.

| Area | Features |
| --- | --- |
| Dashboard | Configurable overview, personal tasks, global search and quick actions. |
| Chores & calendar | One-off and recurring tasks, rooms, assignments, priorities, checklists, planned and actual time, weekly planning. |
| Shopping & pantry | Multiple lists, custom categories, product favourites, barcode input, optional Open Food Facts lookup, minimum/target stock and consumption. |
| Recipes & kitchen | Mela file import/export, HTTPS website, local HTML/JSON-LD and PDF recipe import, optional local photo OCR (Tesseract), compact recipe library, favourites, fractional serving adjustment, numbered preparation steps, cooking mode and weekly meal planning. |
| Maintenance & inventory | Devices, rooms, serial numbers, warranty dates, document references, maintenance templates and history. |
| Calendar & collection | Read up to five HA calendars; optionally turn collection events from an existing HA calendar into chores. |
| Notifications | Due and upcoming tasks, maintenance, stock expiry, warranties and shared reminders. |
| Motivation (optional) | XP, levels, achievements, shared challenges and personal reward shop. |
| Family & organization (optional) | Protected baby, schoolchild, adult, relative, shared family and personal profiles; care and growth, grades, exams, parent meetings, appointments, homework, to-dos and automatic per-profile HA calendar preview, family week, on-demand authorized multi-profile appointment preview, note, packing and handover drafts. |
| AI assistant (beta, optional) | Structure recipe text, suggest dishes, draft shopping items and personal or shared tasks. Central household-wide text and optional image provider selection, contextual actions, connectivity test and confirmed request preview; no automatic transfer of private data. |
| Finance (optional) | Private EUR ledgers, income/expenses, budgets, savings goals, contracts, booking templates and annual reports. |
| Users & devices | HA accounts, roles, personal passwords, device approval, guest and kiosk access. |
| Personalization | Six colour themes with matching logos, light/dark/system mode, text size, quick navigation, phone dock and optional screen wake lock. |
| Home Assistant | Sensors, configurable reminders, HA areas, Lovelace overview card and explicitly enabled automatic task completion. |
| Privacy | Local storage, separate private modules, isolated demo, ZIP backups and optional encrypted private JSON backups. |

## Explore Alltagshub

### Chores and weekly planning
![Weekly planning in demo mode](https://raw.githubusercontent.com/checkner89/haushalt-planer/documentation-assets/assets/screenshots/en-calendar.png)

### Shopping and pantry
![Shopping list on a phone](https://raw.githubusercontent.com/checkner89/haushalt-planer/documentation-assets/assets/screenshots/en-shopping-mobile.png)

### Recipes on your phone
![Compact recipe library with phone navigation](https://raw.githubusercontent.com/checkner89/haushalt-planer/documentation-assets/assets/screenshots/en-recipe-list-mobile.png)
![Recipe detail with serving adjustment](https://raw.githubusercontent.com/checkner89/haushalt-planer/documentation-assets/assets/screenshots/en-recipe-mobile.png)
![Compact import options for Mela, websites, PDFs and photos](https://raw.githubusercontent.com/checkner89/haushalt-planer/documentation-assets/assets/screenshots/en-recipe-import-mobile.png)

### Family and school
![Protected schoolchild organization with appointments and tasks](https://raw.githubusercontent.com/checkner89/haushalt-planer/documentation-assets/assets/screenshots/en-family-school-mobile.png)

### Themes and wall tablet
![Colour themes and logo previews in settings](https://raw.githubusercontent.com/checkner89/haushalt-planer/documentation-assets/assets/screenshots/en-themes.png)

*Actual app interface captured with fictional sample data. Demo views are simplified; the full guide covers additional areas. Images are recaptured automatically for releases.*

### AI assistant (beta)
![AI recipe preview on a phone, fictional test result](https://raw.githubusercontent.com/checkner89/haushalt-planer/documentation-assets/assets/screenshots/en-ai-recipe-mobile.png)

### New phone navigation
![Grouped More menu with fictional data](https://raw.githubusercontent.com/checkner89/haushalt-planer/documentation-assets/assets/screenshots/en-navigation-mobile.png)

Keyboard navigation retains focus when the view refreshes. If refresh closes a menu, focus returns to its control.

## Installation and first steps

[![Open in Home Assistant Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=checkner89&repository=haushalt-planer&category=integration)

**Requirement:** Home Assistant 2026.11 or newer. Alltagshub is available as a custom repository; listing in the default catalogue has not been confirmed.

1. Open **Settings → Marketplace → Add from link**.
2. Add `https://github.com/checkner89/haushalt-planer` as an integration and install Alltagshub.
3. Restart Home Assistant. Open **Settings → Devices & services → Add integration** and choose Alltagshub.
4. Open Alltagshub in the sidebar. Follow the setup guide or explore the isolated demo first.
5. Set up household members, rooms, tasks and the modules you need. Enable private modules separately as needed.

For updates, install the new version via Marketplace, restart Home Assistant and reload the browser/app view if necessary. Back up important data first.

Phone navigation remains available in regular settings. AI suggestions use structured responses validated before acceptance; access controls remain unchanged.

Recipe lists tolerate missing thumbnails and read shared previews only once per request. Malformed or ambiguous backup documents are rejected before restore confirmation.

## User guide

The [complete English guide](docs/USER-GUIDE.en.md) covers every module step by step, with screenshots, role definitions, HA calendars and Lovelace setup, privacy, backups and troubleshooting. A [German version](docs/USER-GUIDE.de.md) covers the same topics.

## Good to know

- Sign-in uses Home Assistant; Alltagshub roles do not replace HA permissions. Use a separate non-admin HA account for a wall tablet.
- Family and finance books are optional, separately shared and excluded from normal household ZIP backups. No bank connections or payments; no medical assessment.
- HA calendars are read-only; Mela uses file exchange, not live sync. Inventory documents are storage references, not uploaded files.
- Open Food Facts lookup is optional and requires confirmation. Tablet hints only work while the panel is open; no built-in push service.
- Household ZIP, ordinary JSON and CSV exports are unencrypted. Private family and finance profiles can optionally be encrypted in a secure browser context (HTTPS) with a separate password. Keep the password safely; it cannot be recovered. Use native HA backups as well.

Quality acceptance includes session changes, mobile keyboard navigation, backup and real devices. See the [quality checklist](docs/QUALITY-0.21.9.md).

## Product development

[Product strategy and USP](docs/PRODUCT-STRATEGY.md) · [Android architecture (planned)](docs/ANDROID-ARCHITECTURE.md) · [Beta acceptance](docs/BETA-TEST.md) · [Marketplace release process](docs/MARKETPLACE-RELEASE.md)

## Feedback & support

In Alltagshub: **Three-dot menu → Give feedback (GitHub)**. The public form prefills only the frontend version. GitHub sign-in and explicit submission are required; redact screenshots.

[Report issues or share ideas](https://github.com/checkner89/haushalt-planer/issues/new?template=beta-feedback.yml) · [Releases](https://github.com/checkner89/haushalt-planer/releases) · [Changelog](CHANGELOG.md)

Alltagshub is free. A GitHub star or voluntary contribution supports development.

[![Buy me a coffee](https://img.shields.io/badge/Buy%20me%20a%20coffee-FFDD00?style=flat&logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/christophht)

### 0.20.9 – Reliability and product quality

Calendar calculations reuse timezone formatters; mobile navigation retains keyboard focus during rerender and key mobile controls have 44 CSS-pixel minimum targets. Kitchen shortcuts link available authorized areas without automatic writes. Known offline connections refuse new transport requests. The Android connection prototype gains a shared HTTPS/WSS endpoint contract, but still has no native HA sign-in. See the [release checklist](docs/RELEASE-CHECKLIST.md) and [product review](docs/PRODUCT-STRATEGY.md).

**Platform contract:** Authorized platform status reports an independent protocol range. Future Connect clients can check compatibility before writes; the existing HA panel is unchanged. No native Android sign-in yet.

### 0.20.9 – Android Connect & platform readiness

The versioned authorized API contract advertises module hints; a separate Connect session component checks compatibility and invalidates stale sessions. Android groundwork includes an OAuth protocol experiment, Keystore envelope, bundled web assets, hardware detection and document-picker contract. The debug launcher still opens the existing HA panel externally. **No native login, standalone mode or public Android app.** [Architecture](docs/ANDROID-ARCHITECTURE.md) · [Security boundaries](docs/CONNECT-SECURITY.md) · [Device capabilities](docs/CONNECT-DEVICE-CAPABILITIES.md).


### Settings (0.20.9)

In Settings → General, modules appear as equal-sized switch tiles. Select the external meal calendar in the separate row below. Rooms and notifications are displayed side by side and stacked on narrow devices. Edit room names, HA links and notification settings directly; changes are saved with settings. Backup uses a styled native file picker. Password status shows On (green) or Off (red); password changes are still saved separately and require matching entries. Find system diagnostics in the reorganized integration section.

![Active modules](https://raw.githubusercontent.com/checkner89/haushalt-planer/documentation-assets/assets/screenshots/en-settings-modules.png)


### Today overview on desktop and tablet (0.20.9)

The personal Today overview uses separate content cards from 680 CSS pixels of available card width. Tasks receive more space on wide views; appointments, shopping and planned meals appear in separate cards. Suggestions are compact below. The grid follows content width, not viewport width, accounting for the HA sidebar. Narrow views retain the single-column layout. Calendar preview stays opt-in and access permissions are unchanged.

![Today overview · desktop](https://raw.githubusercontent.com/checkner89/haushalt-planer/documentation-assets/assets/screenshots/en-today-overview-desktop.png)


### Shopping and pantry (0.20.9)

Choose a list and select **Shop** for the focused check-off mode; **Plan** returns to the normal view. Add individual items or paste multiple lines without AI. The separate AI assistant explains its purpose and proposes reviewable items from your text after explicit consent. Management and AI tools are hidden in focused mode. Pantry shows item, quantity, unit and category directly; **Advanced options** groups stock rules, shopping destination, automatic list replenishment, storage and notes. Reorder threshold determines when to buy more, warning threshold when to warn, target stock the desired quantity. Stock history is expandable. Wide views use side-by-side areas; narrow views stack them. Update stock manually after shopping if needed; completed items are not transferred automatically.

![shopping-desktop](https://raw.githubusercontent.com/checkner89/haushalt-planer/documentation-assets/assets/screenshots/en-shopping-desktop.png)

![pantry-desktop](https://raw.githubusercontent.com/checkner89/haushalt-planer/documentation-assets/assets/screenshots/en-pantry-desktop.png)


### Today – compact overview (0.20.9)

From 680 CSS pixels of content width, tasks and directly visible quick actions sit on the left; appointments, planned meals, shopping and relevant suggestions sit on the right. Columns have independent heights; a single suggestion fills its card. Narrow devices retain a single column and expandable quick actions, now directly after tasks. Calendar preview stays opt-in; no additional automatic data reads.


### Recipes, meal plan and AI settings (0.20.9)

Recipe details align the back button and action menu with the content width. On wide content areas, image and title, as well as ingredients and instructions, appear side by side. Cooking mode and serving calculations remain unchanged. The meal plan prioritizes the week, with ingredient check, weekly templates and AI help alongside it on wide views and below it on narrow views. AI help explains its purpose and stays optional. Manage → AI & integrations opens a distinct view with AI configuration and HA integration; Manage → Settings opens household and system settings. Both use the same settings draft and permission and password checks.

![recipe-detail-desktop](https://raw.githubusercontent.com/checkner89/haushalt-planer/documentation-assets/assets/screenshots/en-recipe-detail-desktop.png)

![meal-plan-desktop](https://raw.githubusercontent.com/checkner89/haushalt-planer/documentation-assets/assets/screenshots/en-meal-plan-desktop.png)


### Personalized meal planning (0.20.9)

In Settings → People → Food preferences, record ingredient exclusions, dislikes, favourites and dietary style with each person's consent. Data stays in household storage (and full administrator backups); only unlocked admin views receive it. The AI assistant lets you select people and copy consolidated ingredient rules into editable text. Only after explicit send confirmation does the chosen provider receive that text; exclusions can still reveal health information. Search the local recipe library first and choose an existing recipe. New generated suggestions include original servings, ingredients, instructions, description, estimated times and categories. Adopt a suggestion as a meal draft, review ingredients, set date, servings and optional diners. Save recipe & meal and confirm: both records are committed together, an identical recipe is reused, and the meal is linked. AI-generated recipes are not researched sources and do not guarantee allergen safety. The existing weekly ingredient report compares linked recipe quantities against stock. Unclear ingredients require manual review; add missing items to shopping only on command. Suggestions are adopted individually; there is no automatic full-week adoption yet.


### Visual meal planning (0.20.9)

Today displays local recipe thumbnails, times (if available) and planned servings. A single dish has a large preview; multiple dishes use compact cards. Open the recipe or cooking mode directly. The weekly plan shows small local previews. The daily ingredient check only reports unambiguous amounts; verify manual quantities and units. Weekly comparison remains separate. For an optional AI recipe illustration in the recipe editor, an administrator configures an image-capable AI Task in HA, selects the provider and consents to sending the dish title. Provider fees may apply; this is an illustration, not a photo of the actual dish. Adopt and save explicitly to change the recipe. HA may also keep a copy in its media directory. No automatic external image requests.


### Household members and family organization (0.20.10)

**Household members** are people used for shared chore scheduling, availability, weekly budgets, absences and food preferences. Settings show each member in a separate card. **Family organization** contains separate private or explicitly shared profiles for babies, children and school, adults, relatives, shared family tasks or personal tasks. A family profile does not automatically create a household member. **Inventory** tracks devices, furniture, warranties and maintenance; reset the search when nothing matches. Existing data and permissions remain unchanged.
