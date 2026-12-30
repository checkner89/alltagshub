# Alltagshub – User Guide

Version 0.93.0-beta.7 · [Overview](../README.md) · [Deutsch](USER-GUIDE.de.md)

**Page header:** On a phone round symbols sit next to each title: plus creates, the pencil edits, the gear customises the page. Rare actions such as home maintenance in the inventory are in the three-dot menu beside it. On large screens the main actions show their text.

**Settings:** On a phone you switch sections with the list at the top, a tick marks the current one. When there are unsaved changes, choose **Discard** or **Save Changes**. Discard keeps you in the selected settings area. In the shopping list, open the list selector to change aisle order or manage lists.

The global add menu and the Tasks module open the same task editor. Calendar task filters are People, Rooms and Focus.

This guide describes available features and limitations. The ellipsis menu and direct mobile routes omit redundant arrows; labeled disclosures retain a chevron. Screenshots are captured from the browser test with fictional data; simplified demo screens have a demo banner. Menus vary by role and enabled modules.

## Data Sources and Tasks

As an admin open **Settings → General → Household → Product Data & Warnings**. Select a weather entity and optional DWD or NINA warning sensors. Active warnings show a title and level on the unlocked wall. Timestamps show successful reads since integration startup.

![Data sources](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-data-sources.png)

Open a task and **Weather and Sensors**. Daily forecasts refresh at most every 30 minutes. Set limits for daily lows and highs, rain probability, wind and gusts. Missing readings stay unknown. Review the next suitable day this week and confirm the move in task actions. Sensors check current state or numeric thresholds without storing history.

For an event-only task select frost (low), heat (high), storm (gusts) or heavy rain (daily amount). Check the threshold, lead time of 0 to 7 days, assignment and personal reminders. Consecutive event days are grouped.

![Conditions](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-task-conditions.png)

**Barcodes.** After confirmation Open Food Facts receives the code. Redirects are limited to Open Food Facts, Open Beauty Facts, Open Pet Food Facts and Open Products Facts. If no match is found enter the name and save.

**Receipts.** For AI enable the AI module, a text provider supporting attachments and receipt photos in data sources. Consent applies to one photo. The provider may receive the image. While it is being read, people with access to local media can see the receipt photo: until the AI is done, 45 seconds at most, it is in the shared media folder of Home Assistant. It has a random name there that the media browser does not show, and it is deleted afterwards. Without AI your device reads the photo itself: the picture does not leave it and Home Assistant needs no extra program. If the AI fails, your device takes over. Alternatively paste text. If the prices found do not match the receipt total, Alltagshub shows the difference. Check the store, date, items, adjustment and total. Tap Match or select a product. Confirmation remembers item labels per store and updates price history. Pantry import is optional.

**Recalls.** Enable lebensmittelwarnung.de and optionally select a German federal state. Official RSS reads are at least six hours apart, including after filter changes. Only the filter is sent. Possible matches cannot guarantee safety. Open the notice and verify batch and expiry. Dismissal is browser specific. For push select an adult linked to an HA account with reminders enabled. Notifications use their reminder time outside quiet hours.

## Move an Occurrence Earlier

As an admin, open **⋯ → Move this occurrence** on an open task this week and choose **Today** or another remaining day. Recurrence settings stay the same. Completion-based intervals follow the actual completion date. Past days, duplicates and absences stay blocked. Reassign the task first if necessary.

## Shopping and Scanning

Use **Add Item → Quantity & Category → Supermarket** to select a store such as Aldi Nord, Aldi Süd, REWE or EDEKA. Admins can add custom stores under **Settings → General → Household → Shopping → + Supermarket**. Existing free-text names remain available on the original items.

The local list groups items by supermarket alphabetically, followed by unassigned items. Each supermarket uses its matching store profile’s aisle order or the selected aisle order if no profile matches. Custom categories follow alphabetically.

Drag an open item by its **⠿** handle to another visible store. While you drag, all supermarkets of the household appear at the bottom as targets. Tap the handle to choose any store or **No supermarket**. Every store has its own coloured short name. The category, quantity and list stay the same.

![Supermarkets](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-shopping-markets.png)

### Your Own Pictures for Your Supermarkets

Alltagshub shows a badge with the name for every store. Prefer your own picture? An admin opens the three dots next to the store on the shopping list and taps **Add Your Own Picture**. All stores together are under **Settings → General → Household → Shopping → Your Own Pictures**. This works for well-known chains as well as for your bakery or farm shop. Add stores of your own with **+ Supermarket** first.

- Choose a picture from your device, for example a PNG or JPEG. Alltagshub trims empty edges.
- The picture is saved at once and appears wherever the store has a badge. Everybody in the household sees it.
- When you rename a supermarket of your own, its picture moves along. **Remove Picture** brings the name back.
- Up to 60 stores can have a picture. The backup contains the pictures.

The picture stays in your Home Assistant. Alltagshub brings no brand logos along and loads none from the internet. They belong to the companies. What you use at home is your own choice.

![Choose your own picture](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-store-picture-dialog-mobile.png)

![Shopping list with your own pictures](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-store-pictures-mobile.png)

- **Scan Receipt** opens local photo recognition. Review items and totals before confirming.
- **Scan Barcode** recognises saved products with a camera, photo or handheld scanner. Hold the EAN code horizontally. Create a product from an unknown code. Open Food Facts lookup is optional.

## Vehicle Profiles and Fuel Receipts

As an admin, select a Home Assistant entity under **Vehicles → Edit**. Where device information is available, Alltagshub suggests odometer, range and fuel level sensors. Review the selection and choose a status entity. An uploaded profile photo takes precedence over the local entity image.

Open **+ Fuel Up → Scan Fuel Receipt**. Choose a photo and your device reads it right away. **Read Photo** starts it again. Alternatively paste the receipt text. Review the date, quantity, total and station. Add the odometer reading if missing. Alltagshub multiplies quantity and unit price and puts back a lost first digit, for example 100.42 instead of 00.42. If the amount still does not fit, a note says so. If the price per unit is far from your last fuel ups, Alltagshub asks before saving. The photo is discarded.

Under **Tyres, Driving Style and Fuel Details**, add road types, extras, distance, location and country code. Electric vehicles also support power, duration, current and measurement source. The optional fuel ID overrides the linked tank default. Enter amounts in euros. Sync sends new entries. Edits to previously synced entries stay local.

![Fuel details](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-fuel-details.png)

## Plan Meals and Preparation

Choose the day you will eat the meal. Under **Leftovers / Batch Cooking**, select **Meal Prep**, **Thaw only** or **Thaw and cook a side** and set the preparation date. For the last option, enter a step such as “Cook pasta”. Saving creates a one-time preparation task and, if needed, a second task on the meal day. Edit those tasks separately if plans change. Ingredient matching stays the same.

Use **+ Another dish** for a second dish at the same time. Select diners and servings for each dish. Ask Home Assistant Assist “Who is eating what today?”. Small profile pictures in the meal plan, on the start page and on the wall display show who cooks and who eats.

![Thawing and cooking a side in the meal plan](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-meal-prep.png)

## Tasks, Wall Display and Calendar

- **Undo** reopens the task you just checked off. Completion-based schedules can show the next occurrence immediately.
- **Undo for more:** When you delete, change or use up a shopping item, something in the pantry or a meal, or skip, move or hand over a task, **Undo** stays at the bottom for a few seconds. That is why Alltagshub no longer asks first for the shopping list, the pantry and meals. If somebody else has changed the same entry in the meantime, their change stays and you get a note.
- **Tomorrow, or already today:** Under **Tasks** you see what is up for you tomorrow. If you have time today, just tick it off. It is then done for tomorrow. Remove the tick and the task goes back to tomorrow. When you have little left today, the start page offers up to two of them as well.
- **Today with the Others:** What other people have to do today is folded away below. When you create a task, the message afterwards says who has it and on which day.
- **Completed:** Finished tasks are folded away in the view **All**. A tap shows the last 10, newest first. **Show More** adds 10 at a time.
- **Checklist:** The steps of a task are indented right below it. Once everything is ticked, the task counts as done.
- **Once a week on any day:** The first time is on the day you choose when creating it. After that there are at least five days in between, so the same task is not up on Sunday and again on Tuesday.
- **Got a moment?** Under **Tasks**, tap 15, 30 or 60 minutes. Alltagshub shows what fits: your overdue and important tasks first, then free ones. Another tap shows everything again.
- **Why me?** The three-dot menu of a task says why it went to this person, for example a fixed responsibility, taking turns, working from home or the least to do this week, with the minutes behind it.
- **Usually Takes a Different Time:** If you often record the real time of a task and it differs clearly, Alltagshub suggests the usual duration to administrators under **All Tasks**. **Use It** changes it, **Keep It** hides the suggestion. Nothing changes on its own.
- **Tick off without a connection:** A tick on a task shows at once, even in the basement or on the road. Alltagshub sends it as soon as Home Assistant can be reached again, with the time you tapped. If somebody else has changed the task in the meantime, their version stays and you get a note. Tasks with an approval or a photo still need a connection.
- **Ticks are saved in the background:** If you tick off several things quickly, every row keeps its place. While something is still on its way, the top says for example **2 changes are being saved**.
- **Overdue on the phone:** An overdue task takes one short row with the tick, the name and how long it has been open. Everything else is behind **⋯**.
- **Ask to Swap:** In the three-dot menu of a task you ask somebody else to swap or simply to take it over. They get a message and answer under **Tasks**. The plan only changes once they agree. You can ask everybody who has an account of their own.
- **Full Week:** If this week or the next one gets too full, you see it under **Tasks**, with the fullest day. Your weekly budget is the measure. Without a budget Alltagshub compares with your last weeks as soon as it knows three of them. On Sundays the note about next week is part of your daily message, too. **Got It** hides it.

![Tasks for today, with the task for tomorrow below](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-tasks-tomorrow-mobile.png)

![The tasks finished last](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-tasks-done-mobile.png)

![A request to swap with its answers](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-tasks-swap.png)

![A note about a full next week](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-tasks-heavy.png)

![Somebody is ill, below it Got a moment? and Help wanted](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-tasks-help.png)
- For the wall display, toggle the clock, date and seasonal pictures separately under **Content → At the Top**. The picture needs enough space and stays off with e-ink, high contrast, a background picture and the calendar view. It moves for a few seconds at most, and not at all at night or with reduced motion.
- Under **Settings → General → Dates & Reminders → Calendar**, select a German state or another country. OpenHolidays coverage varies by country. Country results can include multiple regions. Check the dates before using them for school planning.

## Household and Device Settings

Open **Administration → Settings**. Select **i** to show or hide an explanation in the form.

| Section | What you configure |
| --- | --- |
| General | Five areas for your household and the colours on this device |
| Integrations | Home Assistant, calendars, automations, optional AI and imports |
| Tasks | Templates, names, rooms and checklists |
| Scheduling | Which tasks to schedule, when and for whom |
| Members | Availability, weekly budgets and preferences |

**General** starts with a short list. Tap an area to see the settings inside:

| Area in General | Contents |
| --- | --- |
| Household | Modules, rooms, shopping, progress, devices with lights and voice, product data |
| Dates & Reminders | Vacation, calendar, notifications |
| Access & Wall Display | Users & Devices, wall display |
| Data & Security | Backup & Restore, import data, password, delete data |
| Help & Information | Setup & Demo, Contact & Support |

If you do not know where something is, use **Find a Setting**. The search opens the right area.

**Scheduling** shows every task in one line with rhythm, duration and assignee. Tap a task to change its rules.

Under **General → Dates & Reminders → Vacation & Absence**, choose **+ Add Vacation** for everyone. For one person, select the member and choose **+ Add Absence**. Enter both dates or select the first and last days in the calendar. The last day is included. **Simulate Rescheduling** checks this period against the saved plan. Review the preview and choose **Save Changes**. **Remove** deletes a period from the draft.

![Household vacation and individual absence](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-settings-absence.png)

Use **… → Device Settings** for mode, colours, text size, start page and shortcuts. Adjust mobile buttons under **Phone & Wall Tablet**. Changes apply immediately in your browser. **Design & Colours on This Device** in General opens the same local colour picker. Choose shared wall content under **General → Access & Wall Display → Wall Display**.

## Guided Introduction and Tutorials

### First Steps

After the setup assistant, the start page shows the next step, five in a row at most. They match the areas you chose. If you use shopping and the meal plan, for example, they cover the first item and the first planned meal.

- **Open** takes you to the right page and highlights exactly the button or field it is about.
- What you already told the setup assistant, such as a car or a pet, is ticked off from the start.
- Alltagshub ticks off a step by itself once the entry exists or you have opened the setting. **Give a child their own view** only counts once an account really has the role Child.
- **More to Explore** shows what else fits your areas, sorted by topic. What is still open stands on top, finished steps collect at the bottom. After the last step the card disappears.
- **Hide** removes the card. Bring it back through the ellipsis menu → Help & Tutorials → **Show First Steps**.

Progress is saved per account in this browser.

![First steps on the start page](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-first-steps.png)

**Everyone else in the home** sees a short hello the first time they open Alltagshub on their device, with three places to go: their tasks, the shopping list and the calendar. **Got It** hides it.

![Hello for everyone else](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-hello.png)

### Explain This Page

Open the ellipsis menu → Help & Tutorials → **Explain This Page**. Every page has a short explanation in two or three points. If there is a tour with practice for the page, start it there with **Practice with a Tour**.

![Short explanation of a page](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-page-help.png)

### Tour

The tour takes you through the most important pages in a few steps and highlights elements of the current interface. The top shows which step you are on. Practice runs separately inside the tour and never changes household data. When you close it, the browser remembers the step for your account, so you can continue or start again later.

**Single Topics** has more tours, for example for the kitchen, tasks, family, finances, AI and the wall display. Areas you do not use are not listed. Child profiles have their own practice mission. No tour starts over an open draft or during a protected session.

**FAQ:** Open the ellipsis menu → Help & Tutorials → Search FAQ. Search by question or keyword, or choose a topic. Expand an answer to read it. Search runs locally and never changes household data; unavailable areas are hidden. German and English, with English fallback for other languages.

![FAQ on mobile](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-faq-mobile.png)

![Guided tour on mobile](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-guided-tour-mobile.png)

## Design & Colors

**Layout:** Every page starts with a large title on the canvas. Actions are rounded pills, primary actions use the accent color. Filters (for example in Calendar) sit side by side on phones. The bottom navigation bar floats above the content. Enabled switches in Settings → General show a colored track. Empty areas appear as a dashed tile with an icon. Palettes, light/dark and 44 px targets are unchanged.

**Page style:** Under **Settings → General → Design & Colours on This Device** or in the menu **… → Device Settings** you choose between two page styles. **Panels** puts lists on light panels, this is the default. **One Sheet** is like paper, with lines only. Both work on every page, with every colour theme, in light and dark. The chosen picture has a frame and a tick. The choice only counts for this device. The child view and the wall display keep their own design.

![Shopping list in the page style One Sheet](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-page-style-sheet.png)

**Tasks:** Use + Task in Tasks or global quick add. The dedicated form displays only the selected task. Description, room, project and priority are optional; expand automatic scheduling as needed. Save task commits changes, while Cancel discards the draft after confirmation. All tasks opens the searchable library with filters and 25 entries per page. Edit opens exactly the selected task. Existing setup and scheduling settings remain available for administration. Permissions and password protection still apply. Visible ISO dates use DD.MM.YYYY; native date inputs follow the device/browser locale and internal ISO values remain unchanged.

**Customize Today:** There is one entry, **Customize Start Page**. Choose the cards there as widgets. Under **More** you find the start view (whose tasks, what opens on start) and layout transfer. When a meal is missing and the page already shows the meal card with "Plan a Meal", the same reminder is left out. Without open tasks, the greeting says so once. Tasks and Calendar remain available for orientation. The appointments card shows up to three ongoing, upcoming or all-day events with time ranges. Find additional and past events in Calendar; stale data never marks an event as currently in progress.

[Today card settings](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-today-card-settings-mobile.png)

**Today:** Choose up to 20 available Home Assistant calendars via Set up calendar, then Enable preview. Change calendars opens the same selection and allows disabling the preview. Regional holidays appear only on relevant days; all sources and settings remain in Calendar. Collapse or expand the desktop sidebar using its menu control; the preference is stored locally for the account. The meal plan and reminders widgets of customised pages and the wall display show these entries too.

The Today shortcut opens the family area. New occasions, trips, goals and activities use collapsible forms. Close and return to Today actions are available at the top and bottom. Checking off groceries preserves the scroll position within the same list context.

**Standard and wall-tablet modes:** Standard mode uses the regular responsive desktop, tablet and phone layouts. The explicit tablet/kiosk device mode adds a clock, optional weather and the discreet view. The following captures use separate fictional fixtures.

[Today in dark mode (desktop)](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-designstudio-dark-desktop.png) · [Today in dark mode (phone)](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-designstudio-dark-mobile.png) · [Wall-tablet mode](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-wall-tablet.png) · [Child dashboard – Adventure](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-child-adventure-mobile.png) · [Child dashboard – Explorer](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-child-explorer-mobile.png) · [Child dashboard – Teen](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-child-teen-mobile.png) · [Statistics](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-stats-mobile.png) · [Setup assistant](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-setup-mobile.png)

The Today view uses household progress as its focal point. Metrics and quick actions are understated. Existing actions and data in chores, kitchen, calendar, family, finance and settings are retained with more consistent spacing and controls. Labeled disclosures retain a visible chevron; icon menus and direct destinations omit redundant arrows.

In **Settings → General → Design & Colours on This Device** or **Device Settings**, choose Linen, Sage, Mist, Ocean, Lavender, Sand, Terracotta or Graphite. Light, dark and system modes take effect immediately and persist per HA account and browser. The moon/sun button in the wide header switches directly between light and dark. Select System again for automatic switching. The desktop sidebar uses authorized areas, and smaller devices keep the phone navigation. On desktop the Alltagshub logo sits at the top of the sidebar, so logo and sidebar form one column. **Collapse Sidebar** at the bottom of the sidebar shrinks it to icons; the logo stays visible. The choice is stored locally for the account. When the Home Assistant sidebar is docked, Alltagshub hides its own menu button. The task dial shows completed / all visible tasks scheduled today, not an estimate. Calendar counts require an enabled calendar preview. The calendar strip displays the actual week.

## Contents

- [1. Installation and setup](#1-installation-and-setup)
- [2. Navigation and dashboard](#2-navigation-and-dashboard)
- [3. People, rooms and tasks](#3-people-rooms-and-tasks)
- [4. Calendar and collection events](#4-calendar-and-collection-events)
- [5. Shopping and pantry](#5-shopping-and-pantry)
- [6. Recipes and meal plan](#6-recipes-and-meal-plan)
- [7. Inventory and maintenance](#7-inventory-and-maintenance)
- [8. Reminders and notifications](#8-reminders-and-notifications)
- [9. Projects, motivation and statistics](#9-projects-motivation-and-statistics)
- [10. Family and finance](#10-family-and-finance)
- [Living together: shared flat and couples](#living-together-shared-flat-and-couples)
- [11. Themes, phones and wall tablets](#11-themes-phones-and-wall-tablets)
- [12. Users and security](#12-users-and-security)
- [13. Home Assistant, Lovelace and automations](#13-home-assistant-lovelace-and-automations)
- [14. Backup and troubleshooting](#14-backup-and-troubleshooting)

## 1. Installation and Setup

1. Open Home Assistant 2026.11 or newer. Under **Settings → Marketplace → Add from link**, add `https://github.com/checkner89/alltagshub` as an integration.
2. Install Alltagshub and restart Home Assistant.
3. Open **Settings → Devices & services → Add integration**, select Alltagshub and confirm. You can set a settings password later under Password & Security.
4. Open the sidebar entry. On first open, the **setup assistant** starts. It asks short questions, almost everything takes a single tap, and you only see questions that fit your answers. If it finds data from another household app, you can take it with you right there, see [Import data](#import-data).
   - **How do you live?** In a flat or in a house, and then alone, as a couple, with family or in a shared flat. The suggestions follow from this, see [Alone, couple, family or shared flat](#alone-couple-family-or-shared-flat).
   - **Who lives with you?** People from Home Assistant are already there. Tap **Child** for children and say whether they already help. If you live alone, only you are selected. If a name appears twice, the assistant asks what to call that person.
   - **What is part of your everyday life?** Car, pet, school or uni, working from home, house and appliances, trips and more. **Health** holds medicines, blood pressure and sugar, and the cycle.
   - **How many cars do you have?** The number, the fuel and whether a car is yours, leased or financed. You add the contract later under **Vehicles → Enter**. For pets, the assistant only asks for the kind and the name.
   - **What should Alltagshub help with?** Shopping, the meal plan, the pantry, finances and whatever fits you. A few suggestions are already selected.
   - **A Few Quick Details** only appears when it fits: who goes to school or studies, who works from home and when, what Alltagshub should remind you of around the house, and what you share. Tap what you already know.
   - **Calendars & holidays:** the region for school breaks and public holidays and the HA calendars you want to see. **Whose calendar is whose?** gives every person their own.
   - **The overview** shows what will be switched on and which first tasks are already shared out. You have the choice: start with the suggestions or without any tasks. **Change Areas** and **Adjust the Tasks** open the full lists.

   Nothing is saved before **Done, Start Now**. **Go to the Summary** takes you straight to the overview with the suggestions. **Pause the Setup** closes the assistant. Your answers stay on this device for 60 days, only for your account. The start page then shows **Setup Paused**: **Continue Setup** takes you back to the same place, **Discard** starts again. If the connection drops while saving, **Save Now** carries on right there, and nothing is added twice. **Try the Demo First** opens the sample household. Restart it under **Settings → Setup & Demo → Open start guide**. It then only adds areas and creates nothing twice.

   ![Setup: how many cars do you have?](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-setup-cars.png)
   ![Setup: a few quick details](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-setup-details.png)
   ![Setup: overview](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-setup-overview.png)

5. Change everything else, such as rooms, time tracking or single tasks, later in Settings.

Setup requires HA administrator rights. All settings live in the Alltagshub panel; **Configure** on the integration in HA settings links straight there. Before updates, back up data; install via Marketplace, restart HA and reload the view. Reopen the demo later under **Setup & Demo**. You choose between three sample households: **Child and Dog**, **Shared Flat** and **Living Alone**. Tick off tasks right on the first page. With child and dog you confirm a feeding, the shared flat shows the kitty and a poll, and every household shows what it looks like on the wall display. **Demo · Changes Stay Here** stands at the top: none of it ends up in your household. **Reset** starts again, **Leave** takes you back to where you were, even in the middle of the setup.

![Demo with child and dog](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-demo-home.png)

### Testing Pre-Releases

Sometimes there is a pre-release marked **beta**, for example 0.91.0-beta.1. Nobody is offered it automatically.

1. Create a backup in Home Assistant.
2. Open **Settings → Devices & services → Marketplace** and choose Alltagshub there. Enable the disabled entity **Pre-release** and switch it on.
3. Install the update in the Marketplace and restart Home Assistant.

To return to the last finished version, switch it off again and download the version you want once more in the Marketplace. Then restart Home Assistant.

## 2. Navigation and Dashboard

### Customize the Start Page

Use **Customize Start Page** to put your start page together. The former "Start options" button is part of it; the start view is under **More**. In everyday use you only see your cards; edit controls appear only in edit mode.

- **Widgets:** tasks, calendar, family, overdue, projects, meal plan, shopping list, shopping budget, pantry, maintenance, reminders, weather, collection, weekly goals, quick actions, note and Home Assistant. For more areas there are reminders & timers, waiting for a check, who does what, meals this week, recipe idea, rooms, devices & inventory, vehicles, fuel history, medicines, to-dos and cycle. Finance and the private family area have no widget on purpose, because others often look at the start page too. Only what is enabled and shared with you is offered. **Widget** opens the library with search and groups. The task widget can be added more than once, for example once for you and once for everyone.
- **Weather, collection, budget and note:** Weather shows a Home Assistant weather entity, by default the wall display one or the first available. Collection shows the next pickup from a calendar, by default the calendar from the waste collection setting, and a reminder the day before. Shopping budget shows what is left this month. Note shows your own text, entered with the gear; you can add several notes. Note texts are never exported. If your weather service has no daily forecast, Alltagshub puts one together from the values for day and night or from the hourly values.
- **Home Assistant tile:** opens a Home Assistant dashboard, for example to get back from a wall tablet in kiosk mode. Choose the dashboard with the gear; without a choice the tile opens your default dashboard. Add several tiles if you want one per dashboard.

Screenshot: [Weather, collection, budget and note widgets](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-studio-widgets.png)
- **Sizes:** S shows a number, M a number with what comes next, L a list to tick off, XL the list across the full width. On desktop pick S, M, L, XL or drag the corner at the bottom right; on phones use the picker.
- **Options:** the gear sets per widget whose tasks it shows, today or the whole week, and the most entries it lists.
- **Moving:** use the ⋮⋮ grip with mouse or finger, on touch devices also a long press on a card, or the arrow keys when the grip has focus. Other cards move along; nothing overlaps.
- On a phone the bar stays at the top while you scroll, so **Cancel** and **Done** are always in reach.
- **Undo** reverts the last step (also Ctrl+Z or Cmd+Z). **Templates** offers Everyday, My day, Family hub, Kitchen & Shopping, Minimal and Wall tablet. **More** copies the layout of another device, exports or imports it as a file, or restores the default. The file only holds widgets, sizes and options, no people and no household data.
- **Saving:** only **Done** saves, **Cancel** discards the draft. The layout is stored in your Home Assistant account and applies to the current device type only: desktop, tablet, phone or wall tablet. On a new device type a fitting layout is generated from an existing one, which you then adjust independently. Every family member has their own start page with their own account.
- **Wall Tablet:** in kiosk mode the clock, weather and discreet view stay above the widgets, with larger type and touch targets.

### Tomorrow at a Glance

If you like, the start page shows from 5 pm what tomorrow brings: appointments, dinner, what is missing for it, what should be used up and who has which task. If no dinner is planned, Alltagshub suggests one of your own recipes. When something is on between about half past four and half past seven, it looks for a dish of up to 30 minutes first. Food to use up and the preferences and exclusions of the whole household count as well. **Plan It All** plans the dish and puts everything missing on the shopping list. **Another Suggestion** offers the next recipe that fits.

Everything is worked out in your Home Assistant, without AI. Appointments come only from the calendars you chose, and events hidden from you never appear. Exclusions are text checks and no proof that a dish is safe.

![Tomorrow at a glance on the start page](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-tomorrow.png)

- **Switch it on:** open **Customize Start Page → More** and switch on **Show tomorrow at a glance in the evening**. The card is off otherwise. The choice applies to this browser.
- **Hide it:** tap the three dots on the card, then **Hide**.
- **All day and where you like:** add the widget **Tomorrow at a Glance**. The evening card then steps back.
- **Wall Display:** switch on **Tomorrow at a Glance** under **Settings → Wall Display → Displayed content** or in the live editor. With the discreet view it leaves out titles, and nothing can be planned in kiosk mode.
- **On your phone:** under **Settings → Members → Assignment & Reminders** switch on **A preview of tomorrow in the evening** and choose a time. This needs push notifications for that person.

### Customize Every Page

Every page, for example Shopping, Calendar, Recipes, Pantry, Finances or Family, has **Customize Page** in its heading. It opens the same edit bar as the start page.

- **Sections of the page** appear as dashed cards with their name. Move them with ↑ and ↓, the grip ⋮⋮ or the arrow keys. The eye hides a section and shows it again.
- **Widget** adds cards from the start page library, for example a note above the shopping list or tasks next to the pantry. Widgets can be resized like on the start page.
- **Done** saves the arrangement for this page and this device type in your HA account, **Cancel** discards it. Under **More** you restore the default.
- Sections added by a later version appear at the end automatically. While a form is open, the page shows its normal order so nothing moves while you type.

![Customize page, shown on Pantry](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-page-studio.png)

### Own Pages

Under **Manage**, **New Page** creates a page of your own. Once you have own pages, they appear in the group **My Pages**. Enter a name and the widget library opens. An own page works like the start page: add widgets, choose sizes, move them and use templates. It appears in the sidebar and under More on phones. Under **Customize Page → More** you change name and icon or delete the page. Up to twelve own pages are possible. They belong to your account and hold only the arrangement, no household data.

![Own page with widgets](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-custom-page.png)
- Until you customize it, the familiar start page stays as it is.

Screenshots: [Start page (desktop)](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-studio-desktop-light.png) · [Edit mode (desktop)](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-studio-desktop-edit-light.png) · [Start page (phone)](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-studio-mobile-light.png) · [Editing (phone)](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-studio-mobile-edit-light.png) · [Wall tablet](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-studio-kiosk-light.png)

**Today:** Today greets you by name depending on the time of day and sums up the day in one line: date, open tasks and what is for dinner. Hints such as low stock are collected in one card.

**Date format:** One format everywhere: this year "Fri 18 Dec", other years "18 Dec 2027", months as "Dec 2026", durations as "25 min" or "1 h 30 min".

**Actions on every page:** The title is on the left and the main action on the right, on phones directly below. Rarely used actions are behind the three dots **⋯** everywhere. In the pantry, maintenance and project lists the most common action stays as a button beside them, for example **Consume** or **Complete**.

**Navigation:** The sidebar (desktop) and **More** (phone) use the same groups and names. The list of modules in the settings and the setup assistant follow the same order:

| Group | Areas |
|---|---|
| Everyday | Today, Tasks, To-dos, Calendar, Messages, Search, Notifications |
| Kitchen & Shopping | Shopping list, Meal plan, Recipes, Pantry |
| Around the home | Maintenance, Projects, Inventory, Vehicles, Finance |
| Family (or Our flat, The two of us) | Family, Household members, Pets, Progress hub, Reward world, Statistics, Connected households |
| Work, School & Travel | Home Office & Time Off, School & Uni, Trips & Packing Lists |
| Living together | Kitty, Booking, Polls, Board, Moving In & Out |
| Health | Medicines, Health readings, Cycle |
| My pages | your own pages |
| Manage | Integrations, new page, Settings |

Areas that are switched off are not in the menu. On a computer, **Collapse Sidebar** at the very bottom leaves only the symbols. The name appears next to a symbol as soon as you point at it. Settings and your name always stay visible at the bottom, the areas above them scroll. In narrower windows the groups sit above the page, and **More** gathers work, living together and health.

The page **Tasks** has a switch at the top: **My Tasks** shows the tasks of the person linked to your HA account, **All Tasks** the full task library with filters. If no person belongs to your HA account yet, **Assign Profile** takes you there. Without admin rights the page tells you whom to ask.

**Page order:** Every page shows content first, then tools and setup. On phones, **Today** runs Appointments, Tasks, Menu, Shopping list, Family. Create new entries with the **+** in the header (task, shopping item, recipe, meal, maintenance) or directly inside each card; there is no separate Quick add card. The former "Weekly progress & household status" cards no longer appear on Today; family progress with stars and goals shows as its own card, and the week summary and insights live in **Calendar** and **Statistics**. In **Calendar**, the views and filters sit above the date controls. On phones, empty dates other than today have a compact, transparent row so days with entries stand out. Find calendar settings and refresh in the page heading; holiday notices and optional task distribution remain with the week plan. In **Meal Plan**, the week comes before the collapsed **Suggest the week automatically** section. In **Pantry**, the stock list comes before **Add Stock**; while editing an item the form is on top.

**Start options** opens the area of the same name right below the page title with the Today card selection; tap again to close it. Inside it, **Show tasks for** sets whose tasks Today shows and **Open on start** whether Alltagshub opens on Today or Calendar. Both save immediately and apply to your HA account on every device; the former "My Dashboard" editor is gone.

The **Shopping List** card on Today lets you tick items off even when a Home Assistant list is selected on the shopping page; the card always shows the Alltagshub list. The card header then says “Alltagshub List” so it is clear which list you are ticking off.

The Today view shows three metrics for open, completed and overdue tasks. The progress bar covers accessible tasks scheduled for today only. Overdue tasks are counted separately.

**Today:** Up to three actionable suggestions, such as checking stock or planning a meal, appear first in a "Good to Know" strip and disappear when nothing needs attention. Tasks, appointments, scheduled meals and shopping follow. If an external meal calendar (e.g. Mela) is selected under Settings → General, today's entries also appear under **On today's menu**, labelled "External calendar" (read-only, refreshed at most every ten minutes), and the "No meal planned today" suggestion is not shown. Quick add is expandable and remains available through the plus button. The calendar preview with count and next appointment appears only if you enable **Show appointments on my dashboard** and automatic refresh in calendar settings; it is hidden in kiosk mode. Event text is not stored persistently. Individual dashboard configuration is retained.

**What needs attention:** Today displays up to six local suggestions from authorized household data: overdue tasks, overdue maintenance, low stock, date labels within seven days or earlier, no meals planned and open shopping items. **Open** goes to the relevant area; pantry suggestions select the corresponding filter and the meal suggestion opens the current week. No records are changed, no private profiles are queried, and no AI call is made. Suggestions only cover enabled, accessible modules; food dates are reminders, not judgments about food safety.

![Local suggestions on a phone](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-intelligent-mobile.png)

The calmer dashboard groups quick actions before the personal Today overview. Secondary information is visually quieter, and the phone navigation keeps the current area highlighted while More is open.

On phones, **More** opens a grouped, scrolling list with a fixed heading. Close it using ×, the dimmed backdrop or Escape. Disabled modules and unauthorized areas stay hidden. The four shortcut slots remain customizable.

![New phone navigation](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-navigation-mobile.png)

On phones with bottom navigation enabled, the dock is the primary navigation; all other authorized areas are available under **More**. With the dock disabled or on larger screens, the grouped navigation remains available. Open a group and choose an area. Disabled or unauthorized modules are hidden. The quick-create (+) action creates an entry directly. Global search finds entries in supported shared modules, also inventory (name, brand, model, serial number), trips, vehicles, pets and the board, and briefly highlights the opened result; private data is not projected into shared results.

The dashboard shows selected tiles for the day and household organization. Adjust your personal dashboard configuration and open detailed views from the relevant tiles.

![Dashboard – demo](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-dashboard.png)

When using a keyboard, main navigation retains focus after rerendering. If refresh closes an open menu, focus returns to its summary control. Arrow keys open and navigate menus; Escape closes them.

## 3. People, Rooms and Tasks

### Plan Tasks

Open **Tasks → ⋯ → Plan Tasks**. The **Planning Rules** are there too, under **Tasks → All Tasks → ⋯**. The inbox collects unassigned tasks. Add an estimate and a due date in the current week. Claiming requires a linked HA person. Select up to 40 occurrences to complete, reopen or assign with administrator settings unlocked. Each selection is checked before it is saved.

- **Review after completion** is optional under **Intelligent Task Assignment** in the task editor. Choose a linked person or an administrator. Another administrator may also decide. Submitters cannot approve their own submission. Only approved tasks count as complete. A returned task can be resubmitted.
- **Photo as proof:** With a reviewer set, you can also turn on **Ask for a photo as proof**. Whoever completes the task then takes a photo, for example of the tidy room. The photo is shrunk in the browser, stored without camera data and shown only to the reviewer under **Plan Tasks → Reviews**. It is deleted once approved or sent back, and never goes into backups. At most 20 photos can wait for review at the same time.
- **Belongs Together With** links two tasks. Open a task and choose the other one under **Link a task**. Then say how they relate:
  - **comes first:** first the dusting, then the vacuuming. On a shared day the first task stands on top, and the second can be ticked off once the first is done. If the first task did not come up lately or was skipped, nobody has to wait.
  - **on the same day:** you vacuum every other day but mop only once a week? Then the mopping goes to a day somebody vacuums as well. The task that comes up more often sets the days. If you move the vacuuming, the open mopping moves along.
  - Both together work as well. For dusting, vacuuming and mopping Alltagshub suggests the usual order and only takes it over with a tap. The app does not allow two tasks that would wait for each other.
  - If the shared day does not fit, for example because of a holiday or because the task is not allowed on that weekday, each task keeps its own day. None is dropped.

  ![Tasks that belong together](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-task-links.png)
- **Time windows** use an earliest start and latest finish on the same day. The estimate must fit. Automatic scheduling considers the linked person's calendar and other timed tasks. Missing calendar data leaves the automatic assignment open. Expand **Assignment and Files** for eligible combinations and workload. **Dependencies** covers last week, this week and next week's preview.
- **Bundles** save the name, description, time window, estimate, approval rule and checklist of selected tasks. Applying one creates new one-time inbox tasks for a day in the current week.
- **Files** are visible to everyone with shared task access. Choose JPG, PNG or PDF up to 512 KiB. Limits are four per occurrence and 40 overall. Files and bundles are part of the full household backup. Submit pending reviews again after restoring.
- **List sync** loads external HA to-do lists with stable item IDs. Import an open title into the shared inbox or pair an existing occurrence and choose the initial direction. Select **Sync** to apply changed completion status. Sending status back requires update support and write access. For read-only lists use the external status. Renames, deadlines and deletions are not propagated. Sync runs on demand. Links are account-specific and excluded from backup.

![Plan tasks](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-task-planning.png)

**People:** Open Manage → People or the people settings tab. Enter names, available weekdays, time budgets and absences. Optionally link a person to an existing HA person.

**Vacation & Absence:** Open **Settings → General → Dates & Reminders → Vacation & Absence**. Use **+ Add Vacation** for the whole household or choose a household member under Individual absences and use **+ Add Absence**. Open **Select Date Range in Calendar**, choose the first and last day (both inclusive), and use the month arrows if needed. You can also enter the dates directly. **Simulate Rescheduling** previews changes for the selected range based on the saved plan; it does not save anything. Save your settings to apply the absence, or discard the draft. Shared vacations pause recurring chores except explicitly marked exceptions; one-time tasks remain. The same goes when everybody enters their own trip and nobody is left at home. Tasks already planned for these days disappear from the calendar.

![Select an absence date range in the calendar](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-absence-range-mobile.png)

**Overdue recurring tasks:** In the full task editor under scheduling, choose **When overdue**: **Keep Open** (default), **Reschedule** (same person), **Redistribute** (an eligible person) or **Skip** (not counted as completed). Automatic rescheduling tries available, allowed days in the current week without duplicating an occurrence; when no safe slot is available, the task stays open. Manually adjusted occurrences are not automatically changed. One-time tasks and device-only triggers do not use automatic recovery. When the same task is due again, it replaces the older open occurrence, so "Sweep the stairs" never appears twice. The older one stays in the history as skipped and can be reactivated.

**Task menus:** **Catch Up** and **⋯** open a small menu next to the task, and the row stays where it is. A click elsewhere closes it. For overdue tasks, skipping lives only under **Catch Up**, not twice in the **⋯** menu. Person, day, swapping and **Release** are under **⋯**.

**Rooms:** Settings → General → Household → Rooms & HA Areas. Add rooms and optionally map them to HA areas. Assign tasks and inventory objects to rooms. For a task, select one or more rooms under Rooms (optional). The task is scheduled once and appears in filters for every selected room.

**Tasks:** Home → Tasks. Create a task (also as a household member without HA admin rights; children, guests and displays cannot create tasks, device links stay with admins) with title, description, room, priority and optional checklist. Completing a task with open checklist points asks first and checks them too; undoing reopens them. It also works the other way: ticking the last open point completes the task. Choose a one-off or recurring task; set days, duration and assignment as needed. Automatic allocation considers configured availability and time budgets. In Calendar or My tasks, mark tasks complete, reschedule or reassign if your role permits. Planned and actual time can be tracked separately.

![Tasks – demo](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-tasks.png)
![Weekly plan – demo](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-calendar.png)

**Recurrence:** Tap how often the task is due: **One time**, **Daily**, **Weekly**, **Monthly**, **Yearly** or **After Completion**. Below it you only see what belongs to your choice. One sentence tells you the result, for example "Every 2 weeks · Monday", with the next three dates.

- **How often:** Choose the interval, for example every week, every 2 weeks or every quarter. Under **Other interval …** you enter any number from 1 to 52. Counting begins on the **Start date**.
- **Fixed days:** The task comes on exactly the weekdays you tap. For monthly and yearly tasks you choose the day of the month instead.
- **Flexible:** You only say how often per week, or in which month. Alltagshub picks a day that fits well and respects availability and vacations.
- With **Daily** you can deselect weekdays. Every 2 days from Monday means Monday, Wednesday, Friday, Sunday, Tuesday. Without Sunday only that date is skipped.
- Trying things out is safe: when you switch back, your entries are still there. Rare rules such as the minimum gap, the assignee type or working from home are under **More Scheduling Rules**.
- Tasks from earlier versions keep their rhythm.
- In **Plan Tasks**, select the tasks first. **Assign** gives them to the selected person. **Save Bundle** creates a named template for reuse.

![Recurrence preview](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-task-rhythm.png)

**Repeat after completion:** Under **Recurrence**, choose "After completion". Set after how many days, weeks or months the task is due again, counted from the day it was last completed. If it is done late, the next due date moves with it. **Start date** is the first due date; the task is planned on the first allowed weekday from its due date. While a due occurrence is still open, Alltagshub plans no further one. If you untick it again, the follow-up that was already planned disappears. Good for things like changing a filter or feeding the plants.

**Minimum gap:** When a task is done earlier one week and later the next, two occurrences can follow each other quickly. Under **More Scheduling Rules** enter how many days should stay free after completion. Scheduling then takes the next allowed day. Without a value nothing changes.

**Tasks over several days:** If a task has a checklist, "After completion" and the minimum gap count from the day you ticked the first point. Example: you clean the bathroom on Monday and the mirror on Friday. With seven days, the bathroom is due again next Monday, not on Friday. The next date is the day after completion at the earliest. If the last day should count, choose **Completion of the task** under **Count the next date from**. In the new round the mirror says, for example, "Last done 3 days ago". If it is still clean, just tick it.

**Device as assignee:** Under **More Scheduling Rules → Assignee type**, choose "Device" instead of "Person", for example a robot vacuum, and pick the **Assigned device**. **Machine runtime (min)** records how long the device runs. **Human effort (min)** is the time a person still spends, such as clearing the floor. With 0 minutes nobody gets the task: it counts towards no time budget, does not show up as unassigned, and the plan shows the device name. With human effort, Alltagshub assigns that part to a person as usual. If the device is unavailable in Home Assistant, the assignment is kept and the task shows a note. The task is ticked off by hand or automatically through the device link (see below). Alltagshub does not start the device itself; use your own Home Assistant automation for that, see [Automation recipes](#automation-recipes).

**Completed automatically:** When a linked device completes a task, the task shows “Completed automatically by …” with the device name. This happens once per occurrence; untick to undo.

**Planning & organising:** In a household member's card, each person can optionally enter how many minutes per week they spend planning and organising, such as coordinating appointments or remembering birthdays. Statistics show this time separately next to planned tasks. There is no ranking and no rating.

### Home Office & Time Off

Whoever works from home can start the laundry or take in a parcel. Switch on **Home office** under **Settings → General → Household → Modules**. If you have already entered usual days at home, it is there from the start. You find the page in the menu under **Home Office & Time Off**. In the settings of the members, **Open Home Office and Time Off** takes you there.

- **Always the same:** Choose the weekdays under **Usual Days → Change**, for example Tuesday and Thursday.
- **New every week:** If your days change, tap them every week. If you like, Alltagshub asks you on Sunday about the next week. For that the person needs a phone under **Members → Reminders**.
- **Change single days:** Tap a day in the week view. This only counts for that week, and your usual days stay. **As Usual** brings them back. You can plan up to 26 weeks ahead, days that are over cannot be changed.
- **Which tasks belong at home:** Tick them under **First to Whoever Is at Home → Choose Tasks**. You can do the same for every task under **More Scheduling Rules**. These tasks go to whoever works from home that day. The other tasks even it out, so it stays fair. When nobody is at home, they are shared out as usual.
- **Fixed responsibility:** If a task always belongs to one person, it lands on one of their days at home where possible.
- **Who may do what?** Everybody changes their own days. Administrators change all days and choose the tasks.

After a change, Alltagshub shares out the open tasks of that week again. What is done stays as it is. The start page and the wall display show **Working from Home** next to a person who is at home today.

![Working from home with a different week](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-homeoffice.png)

**Time off:** With **Enter Time Off** you choose who is off, the first and the last day. Both count. Then you say where you are:

- **Off, at home:** no work from home on these days. Tasks and meals go on as usual.
- **Away:** no work from home, no tasks and not planned for meals. Streaks go on after the trip. **Plan a Trip** beside the entry creates the trip with a packing list right away. If everybody is away, the recurring tasks of these days are left out, and so are the bins.

**Call In Sick:** Under **Tasks**, **Call In Sick** is in the three-dot menu of the page, on the page for working from home it is right in the card. Just say how long it will take, roughly. Until then you get no tasks. What can be shared out goes to the others. Tasks that always belong to you appear for them under **Help wanted**, and whoever likes taps **Claim**. Meals stay planned, medicine reminders go on and streaks continue afterwards. **Well Again** ends it. The whole household can see that somebody is ill. Alltagshub does not ask what it is.

Everybody enters their own time off and sick days, administrators also those of others. Days off are marked in the week.

![Enter time off](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-homeoffice-leave.png)

### Personal To-Do Lists

Some things are no household task, for example what is waiting at work. For that everyone has their own lists. They are off at first: turn on **Personal To-Do Lists** under **Settings → Modules**, then open **To-dos** in the menu.

- **Lists:** Choose Work, Personal or a name of your own. Each list has a colour. **Hide at the weekend** keeps a work list off "Today" and the start page on Saturdays and Sundays.
- **Entries:** Type what needs doing, press Enter, done. If you like, add a day, a time, a repeat, a note and a reminder on your phone. Mark what matters as important.
- **Today** collects from all lists what is due, overdue or important. **Move to Tomorrow** is in the three-dot menu of every entry.
- **Who sees it:** Only you, also when somebody else manages Alltagshub. You can share a list with single people. They can add and tick off entries.
- These lists earn no points and do not count in the household statistics. The start page has the widget **To-dos** for one list or for today.

![To-dos with Today from all lists](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-todos.png)

## 4. Calendar and Collection Events

**Month on a phone.** Tap the grid icon and select a day. The outline marks today and the filled square marks your selection. Dots indicate matching entries. Appointments and saved tasks for the day appear below the grid. The calendar provider does not generate tasks here. Saved weeks cover up to twelve weeks either side of the current week. The people icon opens family planning.

![Month and selected day](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-month-phone.png)

**Shared daily agenda:** Appointments appear directly in their day cards together with local meal plans and existing household tasks. All-day and multi-day events appear on their applicable dates; clock times use the HA time zone and sit left of the title. With several calendars, the calendar name appears below the title. Untimed tasks and meal slots are separate groups rather than invented times. Selecting a day filters external appointments as well. Collection settings are collapsed; generated pickup tasks remain ordinary tasks. A dot below a date marks tasks (accent colour) and events (blue). Messages appear only when something is wrong, such as offline or a failed refresh. With dashboard preview and auto refresh enabled, the current week is also read on the dashboard.

![Shared daily agenda on a phone](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-calendar-agenda-mobile.png)

**Everyday → Calendar** shows the week as a date strip with arrows and **Today**, then the week's school breaks and holidays (or the next ones), then the days with events, meals and tasks, and the week summary at the end. Tap a date to show only that day; **Whole Week** shows all days again.

- **Filter** sits to the right of **List**. Use it to choose a person, room, focus, entry type, task status, visibility, calendar and search text. **Apply** confirms your selection. **Discard** closes the draft. **Reset** immediately clears all active filters. The count shows how many criteria apply. Events without a visibility label appear only under **All**. The person filter uses calendar assignments. Search checks event titles.
- **Week**, **Month**, **List** and **Filter** share one navigation bar. Lists use the events already loaded for the selected week. Month loads events for the whole date range. **Filters → More Views** holds **By Source**, **People**, **Free Time**, **Transport** and **Plan Tasks**. Free time still considers hidden events. The ellipsis menu next to the title refreshes the view, imports an event (in Month and the family views) or opens **Calendar Settings**. Overdue tasks show **Catch Up** with Reschedule, Redistribute and Skip.

**Calendar Planning:** **Month** shows linked HA appointments across complete calendar weeks. On small screens the days are stacked. Open a day to see all its events, or select **+** to prepare a draft. In **People**, each household member has a column. Under **Assign Calendars to People**, assign one or more calendars and save the selection. Assignments apply to your HA account. The week view still includes tasks and meals; private family entries are not automatically copied to other calendars.

- **Add an event:** Tap **+ Event** at the top, in every view. A title is enough, everything else is filled in already. You can add calendar, place, notes and a repeat. If you move the start, the end moves along. For all-day events the **last day** is included. The quick menu on the start page has **Event** as well.
- **Open and change an event:** Tap an event. **Save** writes the change straight to the linked calendar, so it shows up in the calendar app on your phone too. Dragging an event to another day opens a draft with the new dates. **Discard** leaves everything as it was. Changing and deleting works with every calendar for which Home Assistant offers it, for example Google and the local calendar. If a calendar only takes new events or is read-only, the event says so.
- **Connect Apple Calendar (iCloud):** Alltagshub uses the calendars in Home Assistant. Open account.apple.com, create one under **App-Specific Passwords**, then add the integration **CalDAV** in Home Assistant: address `https://caldav.icloud.com`, user name is the email address of your Apple Account, password is the one you just created. Then choose the calendars in Alltagshub. New events then show up on iPhone, iPad and Mac as well. Google and a local calendar without a cloud work the same way. The steps are also in the calendar settings under **Connect Apple, Google or Another Calendar**.
- **What stays in the calendar app with Apple and other CalDAV calendars:** You add new events in Alltagshub. You change and delete them in the calendar app, because the CalDAV integration of Home Assistant does not offer that yet. As soon as it does, the buttons appear in Alltagshub by themselves.
- **Several days:** A holiday or a school trip is one continuous bar in the month. Pull the end of the bar and the event opens with the new last day. Only **Save** applies it. Without pulling, use the **Last day** field.
- **Hide an event:** Open the event and expand **Visibility**. Choose who should not see it: single people, everyone except you or only the wall display. Read more under [Hide events](#hide-events).
- **Recurring events:** Create daily, weekly, monthly or yearly repeats. Change or delete a single occurrence, or this and future occurrences, where your calendar provider supports it. Deleting the entire series requires explicit confirmation. Stale edits are rejected; refresh before retrying.
- **Free Time:** Choose people and a duration. Suggestions search 8 am to 8 pm in 30-minute increments for the chosen day, including assigned calendars and absences. Missing or incomplete sources and absent participants prevent a confirmed free-slot suggestion. Selecting a slot opens a draft.
- **Transport:** The daily overview shows planned rides. For a new event choose **Pick-up** or **Drop-off**, child, driver and location. The assignment is in the event title and notes; a writable driver calendar is selected when possible. This creates a calendar event, not a separate transport record, and does not send invitations.
- **Import:** Paste email or invitation text, or choose an ICS, EML, text, PDF, JPG or PNG file (up to 1.5 MiB). Local extraction creates reviewable drafts only. Files are not stored. Your device reads images itself, and they may be larger; scanned PDFs require a separate image or text. Review uncertain dates, recurrence exceptions and complex invitations manually. Choose the destination calendar and save only after checking the draft.

### Hide Events

Picking up a present or a doctor's appointment: not everyone has to see everything.

![Visibility of an event](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-calendar-visibility.png)

- If you hide an event from one person, it is also missing on the wall display. Anyone can read along there.
- Hide whole calendars under **Settings → Integrations → Home Assistant Calendars → Hidden Events and Calendars**. The same list shows everything you hide, and one tap shows it again.
- Others are not told. Admins only see how many entries an account hides, never which ones. They can lift all entries of an account, for example when someone moves out.
- Home Assistant checks this on the server. The event is never sent to the other account.

**Good to Know:** This applies in Alltagshub only. The event stays visible in the Home Assistant calendar and in apps such as Google or Apple. Accounts without an assigned person never see hidden events. For recurring events it applies to every occurrence. The search for free time does not know about hidden events and shows that time as free to others. If a calendar has no fixed IDs, Alltagshub recognises the event by its title. The choice is not part of the Alltagshub backup.

![Month view](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-calendar-planner-month.png)

![People view](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-calendar-planner-people.png)

- Under **Settings → Integrations → Home Assistant Calendars**, select up to 20 HA calendars and set each calendar's type (events, holidays, school breaks, birthdays, absences). Enable **Show on Today** there. The calendar view contains **Refresh** and regional school break and holiday information. Selected calendars refresh automatically, without an extra auto-refresh switch. Opening a week loads missing or stale events; while open, events are refreshed after five minutes on the next refresh cycle. **Refresh Now** loads immediately. Existing events remain visible during normal navigation and refresh, with a stale indication on failure, and are removed if permission is revoked. For privacy, hiding the browser clears the in-memory cache; reopening reloads it automatically. Calendar selection, calendar types and the Today preview apply to your HA account on every device; event contents are not saved. HA read permissions are required. Unavailable calendars remain selected; long lists initially show 30 events.
- Under **Settings → General → Dates & Reminders → Calendar → Waste Collection & Pickup Dates**, an administrator can select an existing HA collection calendar, review a 14-day preview, set lead time of 0–2 days and duration of 1–60 minutes, and explicitly enable automatic task creation. Event titles become shared task names. Duplicates are avoided. Alltagshub deletes finished pickup tasks automatically once their date is more than 30 days past, so the limit of 500 tasks does not fill up. Finished dates stay in the weekly history and statistics; other tasks are never deleted automatically. The general limit is 500 tasks (previously 100); when it is reached, the preview lists the skipped dates. If the calendar does not answer, the check names the reason (no answer, unavailable, unreadable answer) and the last successful sync. Alltagshub retries every 30 minutes without creating duplicate tasks. Pickup dates in the task description read 12.06.2027 instead of 2027-06-12. Alltagshub drops a date at the end of the event title, so “Organic waste on 17.12.2026” becomes “Prepare waste: Organic waste”, because the task already shows the date. Past pickup tasks leave **All Tasks** once they are done; the calendar and statistics keep them.

![Calendar with fictional native calendar events](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-calendar-live.png)

## Shopping, Cooking and Shared Costs

### Shopping List and Receipts

Open **Shopping → Receipts, scanner and prices**. Choose a local list. The estimate covers open items with matching names and compatible units. Missing prices are counted separately. The comparison uses the list assigned to each store and the latest confirmed receipts. Stores sharing a list may show the same catalogue prices. Catalogue estimates round up to whole packs. Receipt prices are proportional to purchased quantities.

In **Import Receipt**, choose a photo or enter text. Take a photo of the whole receipt from above, best on a dark surface. Alltagshub finds the receipt in the picture, pulls it straight and evens out shadows, so it may be crooked or a little further away. Your device reads it right away, the image is not sent or stored. Quantity lines such as "2 Stk x 1,19" and deposits are recognised too. Cancelled items ("Storno") are left out together with their cancellation, and the same item scanned several times becomes one line. If a shop prints article numbers, Alltagshub remembers them: correct a name once, and next time it is filled in by itself. Every item is one short line with amount and price. Change the price right in the row. Tap the item to change its name, amount, article number and product. Check each line, especially weighed items, deposits and discounts. Add missing products. Enter the full line total. If the items and the receipt total do not match, it says for example **Receipt €6.00 · Items €24.00 · €18.00 too much**. It is only saved once the sum is right. Check the prices first, because usually one of them was misread. If a single other digit makes the sum right, that item says **Please check, maybe €2.49**. This also works when two or three prices have one wrong digit each. Nothing is changed by itself, you tap **Apply** for every item. **Correct the Prices** takes you to the first doubtful price. **Total Only** counts the purchase for your budget and creates no item, so neither the pantry nor the price statistics change. If the difference is very large, **Total Only** stands first. Only if all prices are right, tap **Apply the Rest as Adjustment**. Discounts and returned deposits printed on the receipt are already included. If the receipt has no date, a note asks you to check it. **Confirm Purchase** records the spend in the shared shopping budget. Household members see the lines. Select **Also add to pantry** to create lots. To post a second record to a finance book, choose **Optionally Post to Ledger** and an accessible book before confirming. The purchase stays saved if a bank match or a transfer issue requires review in Finance.

**Scan a barcode:** Tap **Scan → Scan Barcode** above the list and hold the barcode in front of the camera. Alltagshub recognises it by itself and fills in name, amount and category. At most you change the number of packs, then tap **Add to List**. The next product follows right away until you tap **Done**. It works the same way for the [pantry](#scanning-supplies).

![The barcode in front of the camera](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-scan-camera.png)

**Scan Multiple Products** under **Prices & More** accepts known barcodes via a camera, keyboard or external scanner. Move the code out of view briefly before scanning another unit. Check quantities and add up to 80 different products to the list or pantry. Pantry imports require readable pack sizes.

![Review receipt lines before saving](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-receipt-review-mobile.png)

![A note about a difference to the receipt total](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-receipt-difference-mobile.png)

### Counts and Transfers

Under **Pantry → Counts and Movements**, a location combines storage type and location name. Count every lot, entering zero if empty. Add new items in the pantry first. Transfers can move part of a lot and keep its best-before date. Review the latest 1,000 movements individually and older consumption and waste as monthly totals. At startup and daily at 00:05 local time, automatic replenishment checks whether excluding past-date lots puts stock below the minimum. Best-before dates do not determine food safety. Check food yourself and record discards explicitly.

![Stock count by location](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-stock-count-mobile.png)

### Plan Together

Open **Meal Plan → Weekly Menu and Vote**. Save a week as a template and apply it to a selected week. A leftover meal needs its source in the template. Use **Print Weekly Menu** for a printable view. Each regular household account gets one vote a week. Choosing the same dish again withdraws it. Weekly suggestions consider votes. For **What fits today?**, select an open slot, servings, time and a budget for additional purchases. Review leftover portions first. Recipes require known quantities, cooking times and pack prices for missing ingredients. The calculation considers available stock and whole packs. Check actual prices and whether leftovers are still suitable before cooking.

**Packs and Leftovers** shows quantities for dishes with matching ingredients and units, including unused pack amounts. Check whether pantry stock will still be available on each cooking day.

![Share one pack between dishes](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-menu-packs-mobile.png)

Under **Recipes → Batch Import and Export**, enter up to ten public HTTPS URLs, one per line. After confirmation Home Assistant fetches them one at a time, ten seconds apart. Review the detected Schema.org recipes and save your selection. Print individual recipes or download JSON-LD without images.

![Recipe output and batch import](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-recipe-tools-mobile.png)

### Appliances and Finances

Under **Inventory → Appliance Costs and Files**, choose an appliance and enter its purchase price. Upload PDF, JPG or PNG up to 512 KiB, ten per item and 40 overall. Regular household members can access these files. Full backups include them. Deleting the appliance removes its files and costs. In **Service and Parts**, select the open task and optionally a saved spare part for the shopping list. Complete the task with the full cost including parts and the provider. The appliance total includes purchase and services recorded here.

![Purchase price and service history](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-device-costs-mobile.png)

Under **Finance → Year Comparison, projects and receipts**, choose a book and year. The comparison separates booked and planned amounts. Project budgets span all years and are shared by members of that book. Assign an expense from the selected year to a project. **Match Purchases** finds booked bank or file imports of the same amount within three days. Check the date and description. Confirmation links the transaction and replaces a separate shopping entry in the same book. Resolve split entries first. Unlinking keeps the transaction.

![Year comparison in a finance book](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-ledger-review-mobile.png)

## 5. Shopping and Pantry

In the pantry view, **Open Shopping List** returns to the local list. This shortcut is available when no editor is open and does not update stock automatically.

**Shopping Mode:** Tap **Shopping Mode** in a local shopping list, or **Start Shopping** in the shopping list widget on the start page. Then you only see what belongs to shopping: the open items in large rows, and at the top how many are already in the cart. Ticked items move to **In Cart** and can be taken back there. If something else comes to mind, **Add an Item** opens the entry field. Budget, lists, receipts and pantry wait until you are done. Once everything is ticked it says **Everything Is in the Cart**, and **Finish Shopping** brings back the full view. Changing list, account or area ends the mode. It never changes household data or saves an input automatically.

![Shopping mode on a phone](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-shopping-focus-mobile.png)

### Shopping List

**Just for one person:** in a shared flat, as a couple or with the kitty switched on, **For whom?** on an item says whether it is only for somebody. More under [Living together](#living-together-shared-flat-and-couples).

**Clearing a search:** when you clear the item name after a product search, the category and quantity the search filled in are cleared too, so you can leave the list at once. A quantity you changed yourself keeps the draft protected.

Open items appear in one grouped list with category headings. Quantities and notes are visible; edit and delete remain available through icon actions. Completed items are shown separately below the open list.

**Quick Add:** Enter in the item field adds the item straight away. The quantity stays empty until you set it; the stepper shows the start value only as a placeholder. If you type a catalog name in full, Alltagshub takes its category. In shopping mode “Remove Completed” is hidden, so a tap after ticking an item cannot clear the list by mistake.

**On a phone:** Receipt, barcode and prices share one row above the list, so your items come without much scrolling. To tick an item, tap anywhere at the start of its row. On very narrow phones you change the store with **Edit** instead of dragging.

**Item search:** Enter at least two characters in the local shopping list item field. The offline catalog contains 5,000 German/English grocery terms across ten categories: 819 original entries and 4,181 derived from [Open Food Facts taxonomies](https://github.com/openfoodfacts/openfoodfacts-server/tree/main/taxonomies/food) ([ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), source notes in the separate data module). These are not 5,000 verified branded products. Categories and units are rule-based suggestions, not verified pack sizes. Choosing an item fills its name, category and suggested amount. A theme-aware quantity stepper appears directly below the item field, with a unit dropdown. Switching between grams/kilograms or millilitres/litres converts the amount. Precise free text remains available in the optional fields. Saved products and retained completed items in the selected list are preferred for equally relevant matches; stored amounts are reused without overwriting manually edited amounts. Only Add saves. Search does not transmit data to external services; the separate barcode lookup remains optional.

1. Open Shopping → Shopping list. Expand **List: …** to select the HA or Alltagshub list and destination. The chooser is collapsed by default; counters appear after the list. Quick entry only needs an item name; open items follow immediately below.
2. Expand **Quantity, category & note** for optional details and a destination. Lists may represent stores or other purposes.
3. Check off items while shopping. Product records and favourites speed up repeat purchases.
4. Manage custom categories and standard category order per list. Deleting a list moves its items to the default list.

Enter a barcode manually or use local photo detection where supported. Optional Open Food Facts lookup requires explicit confirmation: only the barcode is transmitted (the IP address is technically visible). Review suggestions before saving. Data source: Open Food Facts (ODbL). No automatic external synchronization.

**Price History:** Under **Products & Favourites**, edit a product and save its optional EUR price. Expand **Price History** to see the last 20 observations, including date, package quantity and preferred list at the time. Up to 40 are retained locally and included in shopping backups. Confirmed receipt items add the store and line total to the history. Clearing the current price does not delete the history; deleting the product removes it. Older products receive their first dated entry when a price is saved.

![Shopping list – demo](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-shopping.png)

![Shopping list on a phone](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-shopping-mobile.png)
### Compact Shopping List

Many items and you want to see them at a glance? The compact view shows one small row per item, sorted by store, and opens windows instead of long sections. You choose it for your own device: tap **⋯** on the shopping page and then **Compact View**, or switch on **Compact Shopping List** under **Settings → Shopping**. **Classic View** at the bottom of the page or in the same menu brings you back. Nobody else in the household is switched over, and both views show the same list.

- **Top of the page:** choose the list as a drop-down next to receipt, barcode and **Prices & More**. If you also use lists from Home Assistant, a second drop-down for the source stands there. Those lists show the tools and a text filter, everything else stays with Home Assistant.
- **Add Item:** suggestions appear while you type. **Quantity**, **Category**, **Supermarket** and **More** open small menus and show what you picked.
- **Multiple:** write or paste one item per line, for example “Milk 2 l” or “Eggs 10”. Alltagshub reads the amount and takes category and store from your products. What is already on the list is left out.
- **Filter:** type a few letters or choose categories and stores. **Reset Filter** shows everything again.
- **Edit:** tap **⋯** in a row and then **Edit**. That opens one window with name, picture, note, quantity, category, store, price, barcode and favourite. The same window opens for products.
- **Products & Favourites** and **Numbers for This List** open as windows.

![Compact shopping list](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-compact-shopping-desktop.png)

![Edit window of an item](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-compact-shopping-edit-desktop.png)

**Pictures:** add a picture in the **Edit** window. A small icon in the row shows that there is one, a tap opens it. The picture belongs to the product, so it is there again next time. Pictures are made smaller and stay in your Home Assistant.

**How often do you need it?** In the **Edit** window you choose what happens after shopping. This applies in both views.

- **One-time:** after you bought it, it leaves with the completed items.
- **Staple:** as soon as you remove completed items, it is open on the list again.
- **Recurring:** choose every week, every 2 weeks, every month or your own number of days. After you bought it, it waits under **Coming Back Later** and returns to the list by itself. **Put on the List Now** brings it back earlier.

![Several items at once on a phone](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-compact-shopping-many-mobile.png)

**What the shopping costs**

Below the internal shopping list you see roughly what the open items cost, and in shopping mode what is already in the cart. The prices come from your own receipts and from **Products & Favourites**, not from the internet. Items without a known price are counted, not guessed.

![Shopping list with its approximate price](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-shopping-value.png)

**Where is it cheaper?** compares your shops. Alltagshub says whether one shop is enough or whether two are worth it, and shows what to buy where. For this, receipts need to belong to a store.

![Two shops compared](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-shopping-compare.png)

Manage Stores & Lists and Products & Favourites are collapsible areas below the shopping list.

**Shopping without a connection**

Ticks on the shopping list show at once, even with poor reception. Alltagshub sends them in the background and in the right order. Only when that takes longer do you see how many changes are still waiting. On a Home Assistant list the tick jumps back if the change does not arrive.

While the local list is open, add, check off or reopen items offline. Up to 100 changes including unresolved conflicts are stored in the browser. You can close the tab. Reopen Alltagshub at the same HA address in the same browser with the same account and access. Changes sync when connected and authorized. Checking off a newly queued item cancels its addition.

Item details including notes are stored locally without passwords or session credentials. Use your own browser profile. Clearing site data or closing private browsing can remove unsent changes. A full or blocked store shows an error. Check rejected entries, reapply them as needed, then dismiss the notices. External HA lists and other actions require a connection.

**Offline conflicts:** Pending changes retain the selected list. If an item was removed or its name or quantity changed on another device, a queued check-off is rejected rather than overwriting it. Rejected items remain available for review. Please review the refreshed list and reapply if appropriate. Other queued changes can continue.

**Shopping Budget:** As soon as something is in the cart, **After Shopping** stands at the bottom of the shopping page. Before that you find all of it in the menu **⋯** of the page. Enter the amount there, including refunds if needed. Alltagshub shows the month's total and, if you set a monthly budget, what is left. Change the monthly budget in the same block under **Change Monthly Budget**. The price estimate is shown separately from confirmed expenses. Children, guests and displays do not see the budget.

**Shopping Statistics:** Right below the shopping budget you see where you bought what and how much a purchase cost on average. Choose **This month**, **3 months** or **12 months**. Alltagshub shows spending, number of purchases, the average per purchase, spending per month, stores and items with their average price per piece, pack, kilo or litre. Sort items by spending or frequency. Under **Purchases** you unfold every receipt with its items. It uses all confirmed receipts and logged amounts, older ones included. Items exist only for purchases with a receipt. The evaluation runs in your Home Assistant. Children, guests and displays do not see it.

**Price changes:** The statistics name the articles whose price changed most in the last twelve months, always compared within one shop. Tap an article you bought on several days to see its price over time as a chart, and what you last paid in each shop. Alltagshub recognises an article by its product, by the article number on the receipt or by its name. Article numbers are only known from receipts you import from version 0.89.4 on.

![Price of an article over time](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-price-history.png)

### Import Data

Under **Settings → Import Data** you can bring data over from other tools.

#### Moving from Another App

Have you been using **KidsChores**, **ChoreOps** or **Family Hub** in Home Assistant? Then take people, tasks, points and rewards with you. Administrators find this here and on the first page of the setup assistant. Alltagshub reads a file that you choose. It does not access the data of the other app by itself.

How to get the file:

- **KidsChores:** Open **Settings → Devices & services → KidsChores** in Home Assistant and choose **Download diagnostics** in the menu with the three dots. If the menu item is missing, a copy of the file `kidschores_data` from the folder `.storage` works as well.
- **ChoreOps:** Copy the file `choreops_data` from the folder `.storage/choreops`.
- **Family Hub:** Copy the files from the folder `.storage` that begin with `family_hub_chores`, `family_hub_rewards`, `family_hub_settings` and `family_hub_recipes`, and choose all of them together.

The folder `.storage` is in the configuration of Home Assistant. You reach it for example through the network share (Samba) or in a downloaded backup. Only copy, do not move or change anything there.

![Moving from another app: choose the file](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-moving-file.png)

1. Tap **Choose Files**. The preview appears afterwards, nothing is changed yet. Only what the move needs goes to Home Assistant, history and statistics stay in the file.
2. Under **Who is who?** you match every person: someone who is already here, **Add as New** or **Leave Out**. The same account and the same name are suggested already. Parents who only manage the other app are not added by themselves.
3. Under **What should come along?** you switch tasks, rewards, points balances and recipes on or off. Recipes only come from Family Hub, with name, description and link.
4. Under **Choose Tasks One by One** you leave out single tasks. Tasks whose name is already here are not selected.
5. Tap **Bring Over Now**.

![Moving from another app with people and tasks](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-moving.png)

Good to know:

- The other app and its data stay as they are. Switch its tasks off afterwards so nobody is reminded twice.
- Your existing entries are not changed. Moving a second time creates nothing twice and only adds what is new.
- Rhythm, people, description and points come along. If every child has to do a task themselves, every child gets their own. If only some of you take turns, they get a shared skill such as “Group Mila, Ben” so nobody else is assigned.
- Tasks that need approval in the other app are approved by an administrator here too.
- Overdue one-off tasks are planned from today. Finished one-off tasks, the history, badges and photos stay behind.
- Fixed times and “several times a day” do not come along: they become a daily task. A rhythm such as “every second Tuesday of the month” becomes monthly on the date of the next one. The preview tells you how many tasks to check for this.
- Points balances become a credit. Alltagshub switches missions and rewards on for this.

#### Lists and Recipes

- **Shopping List from Home Assistant:** choose any HA to-do list, for example from Bring!, Mealie, Grocy, Google Tasks or Microsoft To Do, and tap **Import**. Open items are added once; items already on the list are skipped.
- **Paste a List:** one item per line, for example copied out of Cozi or a note. “2 l milk”, “Eggs (10)” and “- [ ] Bread” become item and quantity.
- **Recipes from Mealie (administrators):** enter the Mealie address and an API token (Mealie: Profile › API tokens). Import up to 500 recipes. Enable Import recipe photos to save available images locally and restore missing covers on previously imported recipes. Existing images and local edits remain unchanged. Unavailable or oversized images are skipped (8 MiB per source file and a bounded total photo budget per import). Nutrition text and the last cooking date are imported, with ratings rounded to whole stars. The token is used only for the import and is not stored.

Mela files are imported under **Recipes**.

### Pantry

**Who does it belong to?** A supply can belong to everyone or to one person. Own supplies do not count for cooking or warnings, see [Living together](#living-together-shared-flat-and-couples).

**At a glance:** **Pantry** has **+ Stock** at the top. Below it you search or tap **All**, **Low**, **Runs Out Soon**, **Expiring** or **Frozen**. The number beside it says how many entries there are. Each row shows name, place, best-before date and quantity. When something is low, **Add to Shopping** is right below it. Consume, discard, edit and delete are behind **⋯**. **Review Restocking Needs** at the bottom shows how much is missing. Expired items do not count as stock there.

Tap **+ Stock** and enter product, quantity, unit, storage location and optional expiry. Configure separate warning, reorder and target stock levels. Record consumption explicitly or correct the quantity. Automatic shopping list replenishment is opt-in and avoids duplicate open items with the same name. Restoring pantry data does not re-enable automation automatically. Weekly suggestions reserve each lot only once, considering the actual planned meal date; eligible lots with the earliest recorded date are used first. Cooking consumption suggestions exclude lots past their recorded date, checked again when confirming. Manual stock bookings are still available; the recorded date does not determine food safety.

**Combined stock:** Create separate entries for different packages, dates or locations. For replenishment, equal normalized names are grouped across locations (g/kg and ml/l are converted; pieces and packs remain separate). Past recorded dates are excluded without judging food safety. Each configured warning, reorder and target level applies to the combined stock in its own unit; do not add up thresholds. The row shows its own quantity and, where different, how much of the total is still in date under **Usable in total**. Opt-in automation runs after adding, editing or consuming stock, uses the largest compatible shortfall and skips conflicting list destinations. Existing open shopping items are not overwritten. A date passing alone does not trigger a scheduled purchase suggestion.

#### Scanning Supplies

Tap the barcode beside the search, or **Scan Barcode** under **+ Stock**, and hold the pack in front of the camera. In the Home Assistant app on your phone, its own scanner opens.

- **If you know the product already**, its name, amount, category and usual place are there at once. Alltagshub shows how much you still have.
- **If it is new**, Alltagshub asks whether it should look it up online. Only the number goes to Open Food Facts and its sister sites for toiletries, pet food and household goods. Your Home Assistant asks, and its internet address is visible in the process. The question comes only once on each device. With **Enter It Myself** nothing is sent.
- **If the database does not know it**, you enter the name. Next time Alltagshub recognises the product.

Set the number of packs, add the best-before date and the place if you like, and tap **Put Away**. The same thing with the same date goes on top of the stock you have. The next product follows right away. **Done** switches the camera off.

Without a camera you take a photo or type the number below the barcode. In a browser, the camera needs an address with https. The picture stays on your device. An administrator switches the lookup off under **Settings → General → Household → Product Data & Warnings**.

![A recognised product before it is put away](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-scan-item.png)

**How long it lasts:** Once you have recorded a few uses of an item over some time, Alltagshub works out from your own records how long the stock lasts, for example “Lasts about 12 more days”. The filter **Runs Out Soon** shows what is used up within a week. The restock button then suggests an amount for about four weeks. Without enough records there is no estimate.

**Freezer and thaw reminders:** In the pantry editor choose **Storage type → Freezer**, enter the optional freezing date and location (e.g. drawer), then save. Tap **Frozen** above the list to see those lots. Select **Thaw Reminder** on a nonempty lot, enter date, time and an optional note. The shared reminder records the lot and quantity at creation and remains independently editable; subsequent stock changes do not update it. It does not deduct stock or calculate a safe thawing time. Existing entries have no inferred storage type.

![Freezer inventory – fictional fixture](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-pantry-freezer.png)

![Pantry – demo](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-pantry.png)

## 6. Recipes and Meal Plan

In recipe details the optional AI can be opened through **Recipe idea or alternative**. Choosing **Vegetarian alternative** copies only the displayed recipe title into an empty prompt. Ingredients, notes or other household data are not automatically transferred. Review the text and explicitly confirm the request.

In recipe details, **Open Meal Plan** returns to meal planning when no editor or cooking mode is active. It never creates a meal automatically.

Recipe details make better use of existing recipe images and emphasize cooking mode, ingredients and scaling. Recipes without pictures remain fully usable without an empty placeholder.

### Recipe Library

**Recipes with a season:** When you edit a recipe, choose **All Year** or **Certain Months** under **Time of Year**, for example May and June for asparagus. When you plan meals or ask for suggestions, dishes that are in season on that day come first and say **In Season Now**. You can still choose all the others.

**No recipe yet?** Then the page only shows how to begin: write down a recipe of your own, import a collection or start with a template. Search, filters and cooking statistics come with the first recipe.

![Recipes at the beginning](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-recipes-start.png)

**Structured Ingredients:** In the recipe editor choose Structure ingredients to split text into food, quantity and unit fields. Ambiguous lines stay as text in the food field for review. Expand options to assign groups, alternatives, notes, step numbers and staples. Optional ingredients and staples are excluded from automatic shopping requirements. Text mode retains a human-readable projection but discards structured links. Cookbooks, tags and rating allow manual collections, tags, tools, household rating, cooking dates and nutrition per original serving. Additional filters combine cookbook, tag, duration and rating. Cooking mode shows linked ingredients at each step; up to four timers run while cooking mode stays open. Record as cooked adds today's date to cooking history.

**Units:** Structured ingredients can use g, kg, ml, l, lb, oz, US fl oz, UK fl oz, US cup, US tbsp and US tsp. Amounts also display an approximate alternative unit, without modifying the original. Pantry matching uses explicit conversions, never inferred density or ambiguous cups/fl oz.

**Cooking and shopping statistics:** Open Cooking statistics in the recipe library or **Numbers for This List** on a local list. Cooking days come only from recorded history of existing recipes across the whole library. The numbers count open and checked items, categories and recipe provenance for the selected list. Removed items and actual spending are not tracked.

**Month View:** Choose Month view in the meal plan. Browse months or jump to Today. Saved meals and linked external meal-calendar entries appear in a calendar grid or day list on small screens. Select a day to edit its week. Partial loading errors are shown; the monthly overview makes no changes.

**Lock weekly drafts:** Check Lock next to a dish you want to keep and choose Regenerate remaining. Stock and budget are allocated to locked dishes first, and alternatives are preferred for other days where possible. Changing planning rules clears the draft. Meals are saved only after confirmed adoption.

![Meal plan in the mobile month view](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-meal-month-mobile.png)

Under Kitchen → Recipes, create a recipe, search by title or filter favourites. Tap the image or title to open a recipe; the adjacent star is a separate action. Cooking mode shows the current step with the ingredients below, or beside it on wide screens. When a step names a duration, start the timer right there, for example with **15 min start**. Your own times are under **Timer**. **More Functions** holds keep screen awake, voice command, pantry consumption and your devices.
**Stars from everybody:** At a recipe every person with an account of their own gives one to five stars. A second tap on the same star takes the rating back. The library shows the average, and filters and sorting use it. A shared rating from earlier counts until the first person gives stars.

![Stars from each person at a recipe](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-recipe-stars.png)

![Recipe library on a phone](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-recipe-list-mobile.png)

The **Import** button opens a bounded dialog; close with Close or Escape. An active or paused import continues to show progress and resume actions in the existing area.

**Mela:** Select a `.melarecipe` or `.melarecipes` file under Import → Mela file. Optionally include images. Limits: 500 MiB per file and 2,000 recipes; oversized or unsupported images are omitted. Alltagshub compares the file with your recipes and adds new ones only. A recipe counts as existing when it has the same Mela ID or when title and ingredients, title and link, or ingredients and steps match. Your changes to existing recipes stay. Two recipes with the same title and different ingredients both stay. The import report counts added, existing and skipped content. Export recipes to Mela files as needed. There is no live synchronization. A paused import can only resume within the current tab while the session is available.

**Import website file:** Save a recipe page as HTML (or export its Schema.org Recipe data as JSON-LD). Select the file under Kitchen → Recipes → Import → Website. The limit is 2 MiB and exactly one structured recipe per file. Title, ingredients, instructions, original yield, times, category and source link if available become an editable draft. Review all fields, especially servings, before saving. A local file brings no picture. Alternatively select Import website URL under Website and confirm retrieval of a public HTTPS address. Home Assistant retrieves the page without cookies or sign-in. It also downloads the recipe picture named in the page (public HTTPS, JPEG, PNG or WebP up to 8 MiB, stored as JPEG); if that fails, the text import still works. The import follows up to three redirects, for example from shared short links; every hop is checked again. Private network addresses, http, non-standard ports, redirect loops and pages over 2 MiB are rejected; use the final URL or a local HTML file if needed. File import is processed locally in the browser. 

**Import → PDF or photo:** Your device reads photos (JPEG or PNG) itself. Your Home Assistant system processes PDFs up to 1.5 MiB after you confirm. PDFs must contain a text layer, be unencrypted and have at most ten pages. Scanned PDFs without a text layer are not supported. Recognized ingredient and instruction headings separate the fields; unstructured text is put into the instructions field for manual editing. Original servings stay blank if not unambiguously recognized. Review and correct all fields before saving. No external AI request is made.

![Import options for Mela, website, PDF and photo](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-recipe-import-mobile.png)

**Servings:** For a new recipe, specify its unambiguous original yield. If it is missing, Alltagshub recognises a clear statement in the recipe, for example "for 4 people" in the title. If there is none, choose the number once under **How many servings is the recipe for?**. In the detail view use serving controls to select the target yield, including fractions such as 2 ⅓. Original quantities stay unchanged. Review ingredients without recognizable quantities manually. Check off ingredients, start cooking mode or schedule the recipe using the selected yield.

**Instructions:** Each non-empty line in the recipe editor is automatically displayed as a numbered step. Enter one step per line without manual numbering. Cooking mode follows the same order.

![Recipe detail with serving controls](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-recipe-mobile.png)

![Numbered preparation steps](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-recipe-steps-mobile.png)

### Meal Plan

**Plan breakfast:** Do you plan breakfast too? Then give it a place of its own in the meal plan under **⋯ → Always Plan Breakfast**. It applies to the whole household and only administrators can change it. When you switch it off, everything already entered stays. For a single day, **Show Breakfast & Snacks** is enough.

Show Breakfast & Snacks opens extra slots. Copy meals or drag them to another day or slot on desktop; both open a draft that must be saved explicitly. Local weekly suggestions support maximum cooking time, weekday rules, repetition limits and avoiding recently cooked recipes. Household vacation dates are skipped. Apply all suggestions saves only empty slots after confirmation; the shopping list is unchanged. Ingredient checks show the source recipe names.

Open Kitchen → Meal plan and add a meal for a day. Exact common fractions appear in the ingredient checklist as kitchen fractions; other quantities remain decimals. Choose a recipe or free-text title, servings and optionally a cook. Review missing ingredients and add them to the selected shopping list. Then use **Open Selected Shopping List** and **Update Pantry** to continue. Shopping does not automatically alter stock. Save weeks as templates and append them without overwriting existing meals.

**Week View:** Each day is one row with fixed places for lunch and dinner. An empty place reads "+ Lunch" or "+ Dinner"; tapping it adds exactly that meal. Tapping a planned meal opens it for editing, "Recipe" opens the linked recipe, the bin deletes it. From Saturday the meal plan shows next week; "Today" jumps back. Past days without meals are hidden. Under **⋯** beside the title you add breakfast for good and show **breakfast & snacks** and **past days**. A tick marks what is shown.

**Ingredients to the shopping list:** "1 courgette" becomes item "courgette" with quantity "1", the category comes from the catalogue. Ingredients with enough stock are left out; the dialog says how many.
**Everything Ready Together:** With several dishes you say when you want to eat. Alltagshub works out what to start when and sets a timer for each dish if you like. Your phone then says **Start now**. You find it in the three-dot menu of today's meal and of every recipe. You can add side dishes by hand.

![Cooking plan with start times for three dishes](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-cook-plan.png)

![Meal plan – demo](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-meals.png)

**Items expiring soon first:** “Suggest week → My recipes” prefers recipes that use stock with a date within the next five days and names them in the suggestion (“Uses items expiring soon: Spinach”). Only the entered date counts; you judge whether food is still good.

### AI Assistant (Beta)

The assistant is disabled by default. Configure an `ai_task.*` entity in Home Assistant (see [AI Task](https://www.home-assistant.io/integrations/ai_task/)). As an administrator, open **More → Integrations** (desktop: Manage → Integrations) and tap **AI Assistant**. Enable the assistant, choose the default text provider and optionally an image-capable provider. Select **Save AI Settings** and confirm saving pending general settings. Provider selection is household-wide across devices. Then test the connection: only a fixed message without household data is sent after confirmation. Manage API keys and models in HA. Providers may charge fees.

Use the contextual AI action in recipes, meal planning or shopping. The saved provider is used directly, with no provider selection per request. Meal planning can include meal count, cooking time, budget, available ingredients and explicitly selected dietary profiles. Review the exact request before sending (maximum 12,000 characters). Manual entry remains available without a suitable provider. HA entity permissions still apply.

**Suggest Week:** The meal plan has one **Suggest Week** card with two sources. **My Recipes** fills free days from your saved recipes and works without AI and without internet. **With AI** becomes the default view once AI is set up, with **My Recipes** one tap away; until then **With AI** is greyed out with a short note and, for administrators, **Set Up AI**.

**AI meal ideas:** The request names the current season so the ideas use seasonal ingredients, and the answer comes in your interface language. **Include my recipes** (off by default) sends the titles of up to 80 saved or imported recipes, favourites first. If an idea matches one of them, it is marked **From your recipes** and adopting it links your existing recipe instead of creating a copy. For new ideas, administrators with an image provider can select **Generate Image**; after confirmation only the dish title is sent, and the picture is saved with the new recipe when you save the meal. The rule-based suggestion is back as **My Recipes** in the same card. If images fail, check in Home Assistant that the selected AI Task uses a current model.

| View | AI suggestion | Adoption |
| --- | --- | --- |
| Recipes | Structure one recipe from entered text or create a recipe idea. Text from an open new recipe draft can be explicitly copied into the input. | Copy title, ingredients, instructions, notes and original servings into the recipe draft. Review and supply missing original servings. |
| Meal plan | Up to seven dish ideas based on your requirements. | Copy one dish into a meal draft, then review date and portions. |
| Shopping | Up to 20 items with quantities if known. | Copy an individual item into the local list editor. |
| Family organization | No generic AI assistant in the family view. | Manage tasks and appointments directly in the profile. |

AI output is not verified. Check ingredients, amounts, allergies, dates and task descriptions. Only saving in the normal editor changes data. The integration uses only `ai_task.generate_data`, not Assist conversations, and does not execute device actions or write commands from AI responses.

**Privacy:** Alltagshub sends only confirmed text and fixed task instructions (in the meal plan also the season and, if enabled, your recipe titles, both visible in the preview), never automatically includes private profiles, calendars, pantry stock, finances or health records, and does not attach files, cameras or media automatically. Inputs and results are transient in the browser and cleared when switching profiles, navigating or hiding the view. AI providers and Home Assistant may have their own logging or retention. Do not enter confidential or personal data. Restricted roles and demo mode cannot make AI calls. The demo offers fixed fictional suggestions for recipes, meal planning, shopping and family organization. Other suggestions remain temporarily available after adopting an individual dish, shopping item or task. One concurrent request, at least ten seconds between requests, and a 45-second timeout. No background AI, automatic saving or guaranteed availability of individual AI providers.

![AI recipe preview, fictional test result](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-ai-recipe-mobile.png)

If a recipe thumbnail is missing, its card remains usable. A selected rare category remains available in the filter even in large collections.

## 7. Inventory and Maintenance

**Home → Inventory:** Tap **+ Item**. The list shows name, room, warranty and low stock one below the other, with search and categories above. Edit, add maintenance and delete are behind **⋯** at each item. Add an item with name, category, room, brand, model, serial number, purchase date and warranty date. In addition to document references you can upload files under Appliance costs and files. An https link or an HA media path (/media/…, /local/…) shows as an “Open” link; links containing access tokens are refused so they never end up in backups, and the message says so; authorized household members can see them. Search by name, brand, model, room, HA entity or spare part. In the item editor, optionally enter an HA entity ID. Maintenance created from a template inherits it. Add spare parts and consumables with stock and minimum stock; below-minimum stock is highlighted with text. Stock is maintained manually. Inventory also supports pet profiles with feeding, walk, vet, vaccination, medication and handover logs. Plan care reminders from the pet card; only existing authorized household members can access them. For individually restricted care, create a Pet profile in Family, then use its sharing settings to select existing authorized accounts. The owner can revoke access; caregivers can add care entries, edit their own entries and acknowledge tasks, but cannot change sharing or delete other authors' entries. Pet appointments and handovers in private profiles are not included in the shared family agenda. Shared inventory entries and reminders remain household-wide; do not enter restricted information there. Tag references can be searched manually, read from a QR image where the browser supports BarcodeDetector, or read from NFC on compatible browsers. Never use a tag as an access credential. Absolute sensor thresholds can be configured as at-or-above or at-or-below a numeric value, with exact sensor unit matching and calendar fallback. They rearm after the reading leaves the threshold range. Counter-linked maintenance can suggest an interval after four completions; review and save it yourself. Choose Create maintenance and a template such as filter replacement, descaling or annual maintenance, then set the first due date.

![Inventory with sample data](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-inventory.png)

**Home → Maintenance:** Create maintenance tasks with interval, due date and room. Record completion and review history and next due dates. Maintenance must be enabled for inventory to be available. The list shows the interval as “Every month” or “Every 3 weeks”, and an item due today as “Due Today”. Search for the HA entity by name or entity ID in the input field instead of picking it from a long list. You can delete archived maintenance items permanently; this deletes their history too.

![Maintenance – demo](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-maintenance.png)

**Maintenance by counter:** If a maintenance item is linked to an HA entity, such as heat pump operating hours or dishwasher cycles, also enter “due every … units”. The field appears once an entity is chosen. The value at saving is the starting point if the entity reports a number; otherwise the first later reading. Changing the entity starts counting again. When the threshold is reached, the item becomes due today, once. A lower reading counts as a reset. Completing it stores the current reading; the list shows “Counter since last maintenance: 87 / 100”. You can always change the date yourself.

### Vehicles & Fuel Log

Turn on **Vehicles & Fuel Log** under **Settings → General → Household → Modules & Time Tracking**. **Vehicles** then appears under **Around the Home**.

Use the **Customize Page** gear to reorder the vehicle overview, maintenance and fuel log. Hide sections with the eye button or add widgets. **Done** saves the layout for your account and screen size. The vehicle selector remains available.

- **Add a vehicle:** name, number plate and fuel (petrol, diesel, electric, LPG, CNG, hydrogen). Optionally pick an odometer sensor from Home Assistant, for example from your car maker's integration. Alltagshub then shows the odometer live. Prefer miles and gallons? See [Currency and units](#currency-and-units).
- **Add a fuel up:** date, odometer, quantity, amount, full or partial fill, optionally station and note. Consumption is calculated from full tank to full tank. Partial fills count towards the next full fill. Mark a vehicle's first fill as **First fill**. The card shows odometer, average consumption, cost of the last twelve months and average price.
- **Maintenance:** templates for oil change, service inspection, roadworthiness test, tyre change and brake fluid. Each item can be due by months, distance or both. The next due date follows from the last time it was done. Up to 30 days or 1,000 km (about 620 miles) before, it shows **Due soon**, after that **Overdue**. Due items also appear under **Notifications**. **Done** takes today's date and the current odometer.
- **History:** A chart shows **Consumption**, **Price** or **Cost** for the last twelve months. Tap a point or bar for the exact value. **Values as a Table** lists all numbers. Consumption appears after three full fill ups, the others after two fuel ups. The start page has the same chart as the widget **Fuel History**, where you choose vehicle and chart.
- **Finance:** With the finance module on, turn on **Also book fuel ups in a finance book** per vehicle. When you add a fuel up you pick one of your finance books; it is booked there as an expense in the category Car.
- **Enter Odometer:** If your car has no sensor, enter the odometer from the three dots of the page, even without a fuel up. If a number does not match the other entries, Alltagshub tells you right away.
- **Permissions:** All household members can add fuel ups and odometer readings, mark maintenance as done and tick off the return. Adding vehicles and contracts, editing and deleting entries is for administrators.

#### Financed or Leased

On the vehicle, tap **Enter** at **Financed or leased?** and choose **Paid**, **Financed** or **Leased**. Have your contract ready:

- **Contract:** lease start and term in months. Alltagshub works out the last day, and you can change it. Dealer and contract number are optional.
- **Distance:** the agreed kilometres or miles per year or for the whole term, and the odometer at handover. If you like, add the free allowance and the price for each kilometre too many or too few.
- **Payments:** monthly rate, initial payment or deposit, and the final payment of a loan. Only admins see these amounts and the contract number. **Show amounts to all adults** shares them. Children and guests never see this section.
- **Before It Ends:** how many days earlier Alltagshub reminds you of the return.

![Lease with forecast and return list](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-vehicle-contract.png)

The vehicles page then shows how much of the time and distance is used, how much was planned until today and how much is left per month. The **Forecast at the end** takes your average since the contract started and begins after the first month. Below it you see where you end up if you keep driving as in the last three months.

If you are above the free allowance, Alltagshub estimates the extra cost. Only the distance above the allowance counts. Some contracts calculate it differently, and then your contract applies. The forecast is only as good as the latest odometer reading, so its date is shown.

**Prepare the Return** is a list to tick off: appointment, damage, papers, keys, second set of wheels and the next car. The reminder is on the vehicles page and under **Notifications** until somebody taps **Got It**. The **Vehicles** widget on the start page tells you when you will probably drive too far.

**Spritmonitor (optional):** You connect it once under **Settings → Integrations → Spritmonitor**. As long as nothing is connected, **Connect in the Settings** on the vehicle page takes you there. The application ID is built in, you only need your personal token:

1. Open [Change password](https://www.spritmonitor.de/en/my_account/change_password.html) at Spritmonitor and sign in.
2. Create a personal token there, also called a bearer token, and copy it. You do not have to change your password.
3. Paste the token into Alltagshub, confirm the note and tap **Connect**.
4. Pick the counterpart of each of your vehicles from the list. You do not need to look up a vehicle ID.

The token is stored only in Home Assistant, never in backups. **Sync Now** on the vehicle fetches up to 500 fuel ups from Spritmonitor and sends new fuel ups from Alltagshub there. No duplicates are created, not even on retries. Edits and deletions are not synced.

## 8. Reminders and Notifications

Home → Notifications shows due and upcoming items for up to 30 days where underlying schedule data is available. Create a reminder with title, date and optional time. Reopen completed reminders if necessary. Enable optional tablet hints; exact times use HA's timezone. These hints appear only while Alltagshub is open.

**Where Does Alltagshub Remind You?** This list on the **Notifications** page can be opened and shows for each of your areas whether a reminder goes to your phone or only stands in the app. Something only reaches the phone when a device for notifications is chosen for that person.

![Notification centre with sample data](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-notifications.png)

### Medicines

Alltagshub reminds you of medicines and shows who gave what and when, so nobody gives a dose twice. Turn on **Medicines** under **Settings → Modules** and open the page in the menu.

1. Tap **+ Medicine**, enter a name and choose who it is for.
2. Choose the schedule: every day, on certain weekdays, every few days or only when needed. Add one or more times.
3. Under **Reminder** choose whether the phone reminds you, whether it reminds again after a while and after how long others are told that a dose is still open.
4. Under **Stock** enter how much is left. Alltagshub counts along and tells you in time when it runs low.

On the day itself you tick off every dose with **Taken** or skip it in the three-dot menu. For medicines you only take when needed, you can enter the shortest gap and the most doses in 24 hours. Alltagshub then shows when the next dose is possible and asks before you record one too early. Only enter limits from the package leaflet or from your doctor or pharmacy.

**Privacy:** You see a medicine if it is for you, if you created it or if you help to look after it. By default the notification does not name the medicine, because others can read the lock screen. Children tick off their own medicine only if you allow it.

**Please note:** Alltagshub only reminds and does not replace medical advice. A phone, the internet or Home Assistant can fail. For vital medicines, do not rely on a notification alone.

![Medicines for today with stock](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-medicine.png)

## 9. Projects, Motivation and Statistics

Projects group related tasks. Statistics show distribution, time and progress based on recorded tasks. Enable progress hub and reward world in module settings if desired. Hubits, levels, achievements and shared goals help track progress. Personal rewards can be redeemed for available points. These modules are optional.

![Projects – demo](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-projects.png)

### Personal and Shared Goals

In **Settings**, open **Modules** and turn on **Progress Hub**. Switching it off preserves existing progress. **Minimal** shows your weekly goal. **Motivation** adds levels, achievements and missions. **Family Game** also shows your household level. You can switch the reward world, missions, achievements, seasonal suggestions and voluntary adult comparisons on or off separately. Switching a feature off preserves its existing data and individual preferences. Save your settings or discard the draft.

**Progress settings:** Mode, levels, scoring, bonuses and streaks have their own section **Settings → General → Household → Progress & Hubits** instead of sitting under Modules. It opens and closes like the other sections.

**Levels and fairness.** The level curve uses a base value and optional extra Hubits for each subsequent level. Zero retains the existing fixed step. Changing the curve recalculates levels from existing Hubits without changing the Hubits. Agreed difficulty (0, 1 or 2) and additional responsibility (0 or 1) can be entered in task planning; each step optionally adds 25% of estimated time. Previously awarded Hubits retain their original basis.

**Hubits and points.** With time weighting, a 15-minute task earns 3 Hubits. Fixed scoring awards the configured value (1 Hubit by default; for example, 25 Hubits). If you set a reward of 20 points for this task, those points are available separately in the shop. Spending points preserves Hubits. Reopening the occurrence reverses its credit. Previous spending stays in the history. New points cover any shortfall. Legacy tasks and weekly archives retain their gross earnings as historical Hubits. The available balance is never converted into Hubits.

**How do short tasks count?** When time is pooled, ten one-minute tasks by one person on one day earn 2 Hubits together. Without pooling they earn 10 Hubits. With both optional bonuses a high-priority substitution of 20 minutes counts as 30 minutes, or 6 Hubits. Fixed Hubits ignore these rules. Credits by task shows up to 100 entries from saved weeks. A pooled task may add 0 Hubits individually while its time still contributes to the day.

**Profile and visibility.** Choose a photo or an icon. House, leaf, mountain, star, crown and compass unlock at levels 1, 2, 5, 10, 20 and 50. Feature one earned badge. Personal achievements stay in your view. Only the voluntary comparison shows your name and goal percentage to other participating adults.

**Badges.** Every badge has a picture of its own. The shape shows what it is about: tasks are round and wavy, the kitchen is a circle, pantry and shopping a crate, home a house and shared ones a hexagon. The colour shows how rare it is. **Latest Badges** lists the newest ones, **Up Next** those that are close. The edge fills with the progress. **All Badges** shows the whole collection and what it takes. Children see their own badges in their view under **All My Badges**. The start page has the **Recent Achievements** widget.

![Badges in the progress hub](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-badges.png)

**Other goals.** Name a custom badge or replace a personal mission. The old goal ends only when the replacement is saved. Local suggestions use open tasks and account for absences. Kitchen, shopping and maintenance count household activity. Eligible records include first cooking dates for distinct recipes, days with meal plans or pantry use and recorded maintenance completions. Records must fall within the period. These goals have no room filter. A completed shopping list qualifies once per calendar day; reopening and checking the identical list again does not record a new receipt, and clearing the list preserves the recorded success. Tasks qualify on the actual completion date, or on their planned date for legacy records without a completion timestamp.

**Rewards.** Type and dates describe an agreement on the current account. Both boundary dates are included. Empty dates impose no time limit. Family items do not transfer points between accounts. Profile and avatar offers grant no permissions. An administrator can assign agreed offers to linked adult accounts through unlocked user management, with or without approval. Members can request or withdraw a reward. Points are debited only on approval; administrators see the offers and requests they manage, not unrelated personal rewards or the balance. Authorised administrators can correct a balance with a recorded reason. Correct your own balance under **Settings → General → Household → Progress & Hubits**. Household backups retain requests; restoring cancels pending requests to prevent accidental repeat approval.

**Rewards that switch a device.** An administrator can connect a reward with a TV, a console on a smart plug or a lamp, for example "30 minutes of TV". Open **Users & Devices → the person → Manage Child Reward World** (for adults **Manage Agreed Rewards**), choose the device under **Unlocks a device** and enter the minutes. The child requests the reward, you approve it, and the device turns on. After the time it turns off by itself, also after a restart of Home Assistant. Everyone involved sees the time left, and you can end it earlier with **Stop Now**. If the device is unavailable, the approval is refused and no points are lost. The device can still be used by hand, so this is an agreement and not a lock.

![A running reward in the administration](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-reward-device.png)

**Guest Wi-Fi as a reward.** Many routers, for example the FRITZ!Box, show their guest Wi-Fi as a switch in Home Assistant. Choose it for the reward under **Unlocks a device**, enter the minutes, open **Is this your guest Wi-Fi?** and store its name and password. When you approve the reward, the guest Wi-Fi turns on. The person opens their rewards and taps **Show Wi-Fi Access**. They see a QR code for the camera of another device and the password to copy. When the time is up, the Wi-Fi turns off and the details disappear.

![QR code for the guest Wi-Fi in a running reward](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-reward-wifi.png)

![Storing the guest Wi-Fi for a reward](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-reward-wifi-setup.png)

- **Use a guest network only:** whoever has seen the password knows it afterwards. Only the switch ends the access. Never use the network Home Assistant itself runs on.
- **Who sees it:** only the person whose reward is running. Administrators do not get the stored password back either, only the name.
- **It is stored locally** in Home Assistant, once per switch. The password is not part of Alltagshub backups. Home Assistant system backups can contain it. When no reward uses the switch any more, the details are deleted. Archived rewards still count.
- **Change or remove it:** open the reward with **Edit**. Empty fields leave the details as they are.

**Feedback.** Enable in-app messages in your profile. Weekly limits apply per session and calendar week. Personal events require household sharing in Family Game and your own separate consent. These events contain no names or titles. Only the separate event for redeemed rewards does, and only if an administrator switches it on. Home Assistant can see the time and type. Everyone involved must consent before a shared mission can generate an event. Quiet hours suppress feedback in the Home Assistant time zone without replaying it later.

`alltagshub_achievement_unlocked` · `alltagshub_challenge_completed` · `alltagshub_level_up` · `alltagshub_reward_redeemed` · `alltagshub_reward_requested`

**Missions.** Choose a number of tasks, a period of up to 366 days and an optional room. An agreed reward is a note. No booking happens automatically. With unlocked administrator access you can invite other people. Shared missions start when everyone accepts, no earlier than the start date. Pauses cover whole calendar days.

**Customise my profile.** Set your weekly streak target to 0 for the household default or choose 1 to 100 tasks. Optional grace covers one missed week after four successful weeks. The gap adds no credit. Earn four more successful weeks before another gap can be covered. Choose whether to participate and show your profile picture. Pause your streak for this week or opt into seasonal suggestions in Family Game. Celebrations have a separate switch. Streaks use the configured number of completed tasks per week. Full vacation weeks preserve the streak. Pick individual widgets under **Customise start page**. Routine streaks count recorded weeks with scheduled recurring occurrences. Unscheduled and protected weeks are neutral. Newly archived weeks retain verified routines and recorded completion dates. Legacy Hubits archives without task identities remain neutral; missing completion dates are never inferred.

**Hubits and reward points.** Every little task counts. Collect Hubits and grow with your everyday life. Hubits represent lasting progress towards your everyday level. You cannot spend them. Reward points are a separate optional currency. Existing XP keep their value; only the displayed name changes. Reward points are not automatically converted. Technical identifiers and stored records remain compatible.

**Set points back to zero.** Want a fresh start, for example for the new school year? Under **Settings → General → Household → Progress & Hubits → Set Points Back to Zero**, choose one person or everyone, and Hubits and level, reward points or both. In Family Game you can reset the family level as well. Alltagshub asks once more before it does so. Tasks, history, statistics, badges, rewards and past redemptions stay. **Bring Back** counts the earlier points again and keeps what was collected since. Only administrators can do this, in the unlocked settings.

![Set points back to zero](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-points-reset.png)

**Bonuses.** Agree on an optional Hubits bonus for a weekly goal (for example 250) and a streak (for example 100 after seven successful periods). Zero disables that bonus. Each person can earn at most one bonus of each kind per calendar week. Bonuses never credit the reward balance. Correcting a task may reverse a current bonus. Reopening and completing the same task cannot generate extra credits.

**Periods and titles.** Set your streak to daily, weekly or monthly. Days with no planned task are neutral in daily and monthly streaks. Holidays, absences and deliberate pauses are respected. Configure everyday level titles and thresholds centrally in German and English.

**Milestones across modules.** Classify tasks as morning or evening routines. Confirm a stock review only after checking all displayed lots at the selected location. At most one inventory day is recorded. Documented cooking, maintenance and completed projects can contribute to missions. Planned leftovers and actual use count separately. Confirm “Leftovers used” on a past or today’s meal after actually using them. A completed weekly meal plan is recorded when saved. Verified completed shared room weeks and shared weekly goals survive archiving. The date on which a personal weekly goal was actually reached is also archived. Private savings, budget and explicitly confirmed monthly review milestones are visible only to the finance book owner. They generate no household Hubits or HA events.

**Missions and profiles.** Choose a daily, weekly, monthly, seasonal or custom period of up to 366 days. Authorised administrators can invite participants and set a total bonus in Hubits and optional reward points. Confirmed participants share the amount. Custom badges, descriptions, rarity and hidden display are optional. Repeatable missions can be restarted in a new, non-overlapping period after completion. Shared repeats need new consent. In the managed reward catalog, select multiple recipients to distribute the same offer. Each redeems from their own balance and can be managed separately. Children always require approval. In the demo, open Family organization to try the child dashboard with fictional tasks, avatar selection, invitations and reward requests. Every change stays within the demo. Seasonal suggestions can be disabled by event. Cosmetic offers unlock an avatar icon or aurora frame without granting permissions.

**Notifications.** Optionally enable success messages in your personal profile through your previously configured Companion App reminder service. Notices can announce an everyday level increase, a completed mission, a weekly goal, a shared milestone or a newly affordable reward. Names, task titles and balances are never included. Frequency limits and quiet hours are respected. Nothing is sent when progress is switched off.

**Home Assistant.** If you enable sharing in Family Game, the existing weekly Hubits sensor includes household level, household Hubits, Hubits remaining, the household streak and counts of active and completed shared missions. Missions count only if all participants consent to automation events. Home Assistant can store these values in history. The `alltagshub_household_milestone` event contains only the new level. You decide whether to create automations. Under **Settings → Integrations → Automation Recipes**, choose an existing light scene or your Companion App notification service for a household milestone. The YAML preview includes a 07:00–22:00 time condition by default. No automation exists until you explicitly copy it into HA.

![My progress](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-progress-mobile.png)

![Personal progress settings](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-profile-settings.png)

![New mission with a time window and target](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-mission-editor.png)

![Progress widgets](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-progress-studio.png)

![Progress hub – demo](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-challenges.png)
![Reward world – demo](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-rewards.png)

## 10. Family and Finance

### Family Circles

Enable the family area. Open **Family → Family Circles** and create separate circles for different households or caregivers. Each circle has its own contacts, messages, documents and countdowns. Sharing a family profile does not grant circle access.

1. In **Members**, choose an existing HA account. Only the circle creator can grant or revoke access. Visits end at the selected time within 90 days. The entry uses your device's local time. An HA guest role may expire earlier. Other HA account permissions remain in effect.
2. Visitors see all contacts, messages and events in the circle and can explicitly confirm reading a message. Create a separate circle for limited sharing. The sender sees names and receipt times. **Countdowns** shows days until events and repeats birthdays annually.
3. **Documents** are for full members. Choose a JPG, PNG or PDF up to 512 KiB and a separate password of at least twelve characters. The browser encrypts the file before transfer. Use HTTPS and share the password separately. Titles stay visible. Lost passwords cannot be recovered. Limits are ten files per circle and 50 overall. Circle records live in private HA storage outside household exports. Back up the entire HA installation to keep them.
4. Select an HA account with the Alltagshub **Child** role and set a wake-up time and up to 16 steps each for morning and evening. The child opens **My Display**. The clock uses HA time and steps reset daily. Full screen depends on browser support. Children only see their own routine through a circle. **Shared Timers** on the family page apply to the entire household.

![Family circle](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-family-circles.png)

![Child display](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-child-clock.png)

The compact profile selector shows the selected profile initials. The family week follows below. Shared preview explanations are expandable; existing access boundaries and explicit family overview retrieval remain unchanged.

The family week uses more compact appointment rows and quick actions. The shared overview remains explicitly on demand and limited to authorized profiles. Personal spaces and sensitive contents are not aggregated.

Both modules are disabled initially. Enable them under Settings → General → Household → Modules. Create private areas and explicitly share them with individual active HA users if needed. Shared household views do not receive private content; restricted roles cannot access these modules.

### Family & Organization

All household members are at the top of the page. Tap a person to see their day: whether they are away, sick, off or working from home today, their school hours from the timetable, and their tasks. It only shows what your account may see in the household anyway.

![Household members on the family page](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-family-members.png)

The private profiles follow after the members, for example for a pet or a baby. A profile with the same name as a household member belongs to that person: it gets no circle of its own, and its appointments and notes are below the day. It stays private and is visible only to you and the people you share it with. If there is none yet, choose **Create Private Profile**, the name is already filled in.

For a profile without a matching member, open Home → Family & organization and choose **Private Profile** or **Another Private Profile**. Set a name and a suitable profile type. Birth date is optional. Use the circles to choose a space; **Private Appointments** shows loaded appointments over the next seven days. Note, packing list and handover open drafts. On a standard device, **Show Authorized Profiles** loads a bounded preview from up to eight accessible non-personal profiles (40 appointments maximum). Personal spaces, notes and health logs are not aggregated; only appointment title, profile and time are displayed, with no AI transfer. The preview is discarded when leaving or hiding the app. Existing baby profiles remain available and can later change to another non-personal profile type.

| Profile type | Purpose |
| --- | --- |
| Baby | Care, diapers, bottles, nursing, sleep, growth and packing lists. |
| Child | Appointments, routines, holiday childcare, notes and tasks. School has a page of its own, [School & Uni](#school--uni). |
| Adult / parents / relatives | Care appointments, routines, organizational notes and tasks. |
| Shared family | Appointments and tasks shared with explicitly authorized people. |
| Only me (private) | Personal to-dos and appointments. Cannot be shared or converted to a shared space. |

**Earlier school entries:** Grades, tests and homework you have already entered in a child profile stay there and can still be edited. Add new ones under **School & Uni**. If that area is switched off, you can still add them here in profiles that already have such entries. The latest 20 grades appear in the overview; older grades remain in the filterable history.

**To-dos:** Add a task with a title and due date. The overview shows open and overdue tasks. Check off completed tasks and reopen them from history. The first 20 open tasks appear directly.

**Appointments:** Add family or care appointments with date and time. The next twelve appear in the overview. Routines may repeat daily or weekly. 

**Linked HA calendars:** In the family profile, choose up to 20 calendars your HA account has permission to read. Optionally enable automatic loading when opening the profile. Events for this week and next are refreshed after five minutes while the view is open; expired events are hidden and overlaps deduplicated. Selection is stored locally per account and profile, but calendar contents are not. Other members see calendar contents only under their own calendar permissions. Use **Copy as Draft** to adopt an individual event into the profile. Review the title and dates, especially for all-day events, and save deliberately: the new event is independent and is not synchronized with the original calendar. Shared profile members can then see it. No calendar entries are permanently stored without confirmation.

![Linked calendars in a family profile](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-family-calendar-mobile.png)

**Access:** Only owners may share with authorized HA accounts. Shared profiles grant read and write access; personal profiles cannot be shared. HA administrators do not automatically gain access through their role. Private records never appear in the shared household view. In family profiles, administration, permissions, exports and reminders are grouped under **Profile & Privacy**. Ordinary JSON/CSV exports are unencrypted; an optional **Encrypted Backup** is available. Restore creates a new area without former access grants. Records support organization, not medical assessment.

![School profile on a phone](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-family-school-mobile.png)

![Family & baby – simplified demo](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-family.png)

**Pet in the private area:** Food, walks, health and heat have a page of their own, [Pets](#pets), which the whole household sees. If something should stay private, a family space can still be of type “Pet”. It offers “Fed”, “Walk / exercise”, “Vet” and “Hand Over Care” plus a “Cared for today” overview. If someone logs “Fed” a second time within three hours, Alltagshub asks first. There is no medical advice.

**Appointment from Text:** With “Appointment from Text” you paste a message, for example from a school email. Alltagshub reads title, date and time only in your browser and opens a draft that you check and save. If the time is missing or the text has several dates, a note above the draft says so. Nothing is created until you save.

**Preparation task:** While editing an appointment, “Add Preparation Task” creates a shared task “Prepare: …” for the day before, after you confirm. The title becomes visible to the household; notes stay private. If the task already exists, no second one is created.

### School & Uni

Everything about school and university is on one page: timetable, homework, tests and exams with a study plan, grades and parent meetings. For school, training and university: who has lessons when, what is cancelled, what to pack and what to study for the next exam. Switch on **School & Uni** under **Settings → General → Household → Modules** and open the page **School & Uni** in the menu.

**Entered in the family area before?** Tap **⋯ → School Entries from the Family Area**. Regular lessons become a timetable, and upcoming tests, homework, parent meetings and school dates come along. After that the whole household sees them, so Alltagshub asks first. Grades and notes stay private, and the original stays as it is.

![Timetable of one week](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-timetable.png)

**Create a timetable**

1. Tap **+ Timetable** and choose **School or training** or **University**.
2. Choose who it is for and enter when it starts. With an end date, the timetable for the next term can wait ready.
3. Set the weekdays and times. Alternating weeks come in turns of two (A and B), three or four weeks.
4. Under **⋯ → Fill In the Lessons** choose a subject and tap the lessons. Colour, room, teacher and everything to pack for that day belong to the subject.

You already have the timetable? **⋯ → Paste a Table** reads a table copied from Excel, Numbers or a web page. **⋯ → Bring In a Calendar File** reads an .ics file, which many universities offer. Both happen only on your device. **⋯ → Copy the Plan** helps with the next term or for a brother or sister, and **⋯ → Print** puts it on paper. Repeating lessons from a family area can be brought along as well.

**Single days**

Tap a lesson in the week or **+ Change**: the lesson is cancelled, the room or teacher is different, the whole day is off, or something special is on, such as a day out. The usual timetable stays as it is. If you enter another teacher for a changed lesson, it says who stands in for whom, for example “Substitute: Ms Vogel for Mr Winter”. You see that even if teachers are hidden otherwise.

**Days off for several children:** A closing day or staff training often applies to all of them. Choose **Whole day off** and tap all children under **Who is it for?** When you delete it, you decide whether the day goes for one child or for all. The phone gets one message for all of them together.

**Parents’ evening, school trip and project**

Tap **+ Change → School date**. Enter the date, time, room and a note and choose when Alltagshub reminds you. The lessons of that day stay. With **Until** the date covers several days, such as a project week. If the lessons are cancelled, use **Special day**. For university the entry is called **Date**.

![School dates above the lessons of the week](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-timetable-dates.png)

**In the family calendar**

Days off, tests and school dates are on the **Calendar** page as well, for everybody who may see the timetable. Homework and grades are not. A shared day off appears once with all names. Tap it to open the timetable. School and public holidays come by themselves if you like, as soon as your region is set under **Calendar**.

**Tests, exams and homework**

Under **Tests & Study** you enter what is coming up: exam, test, oral exam, presentation, homework or deadline. For university the area is called **Exams & Study**.

![Test with a study plan](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-timetable-tests.png)

- **Study Plan:** Write down what will come up, one topic per line. Alltagshub spreads the material over the days before. You decide on the study days, the minutes per step and whether everything is repeated on the last day. Every step can be moved and ticked off.
- **Grades:** Open **Grades** and tap **+ Grade**. Enter a grade or points and how much they count. If it belongs to a test you entered, choose that test along with it. Alltagshub works out the average per subject. Grades are only visible to the person the plan is for and whoever created it, unless you choose otherwise. They are never on the wall display.

**University**

A university timetable has courses instead of subjects, with the type of class, ECTS and a link to the online room. **Grades** shows the ECTS earned towards your degree and the average weighted by ECTS. You enter the break between lectures as days off.

![University with an exam and a deadline](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-timetable-study.png)

**Visibility and reminders**

Everything else is under **⋯ → Details, visibility and reminders**:

- **What is shown:** times, rooms, teachers and breaks, each on its own. New timetables show everything.
- **Calendar:** **Days off, exams and school dates in the family calendar** decides whether they are on the Calendar page.
- **Who sees the timetable:** everybody at home or only certain people. Timetables for everybody can appear on the wall display and be provided as a calendar in Home Assistant, for example for automations. Every Home Assistant account can see that calendar.
- **Children:** An account with the role child sees its own timetable in its view. If you allow it, the child enters cancelled lessons, homework and tests.
- **Reminders on the Phone:** the evening before with start, end and what to pack, when something changes, before tests and when the study plan has something for today.

When you switch the person, the day and the part stay open. **Today** stays within reach further down the page, too.

There is a **Timetable** widget for the start page. **Tomorrow at a Glance** names when lessons start and what has to go into the bag. For your own dashboard in Home Assistant there is a **Timetable** card, see [Dashboard cards](#dashboard-cards).

![One school day on the phone](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-timetable-phone.png)

### Pets

The **Pets** page shows the whole household whether food and walks are done, what is coming up and how long the food lasts. Turn on **Pets** under **Settings → General → Household → Modules & Time Tracking** and save. Or search the settings for “dog”. Then open **Pets** in the menu and create a profile with **+ Pet**. Only the name is required. You can add a photo at any time: in the profile tap the picture with the small camera. It is saved at once. To remove it, open **⋯ → Edit Profile**. The photo is made smaller on your device before it is stored.

![Pets with the fixed times of today](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-pets.png)

**Today:** Under **Fixed Times** you set when there is food, when you go out and which pill is due, with a last day if you like. Whoever does it taps **Fed**, **Done** or **Given**. Everybody then sees who it was and when. If there was food in the last three hours already, Alltagshub asks first. With **+ Entry** you also record unplanned things and notes. The history goes back 120 days.

**Food Stock:** Enter how much is eaten per day and how much there is. Then it says, for example, “Lasts for: 6 days”. If you like, the food goes on the shopping list by itself when it runs low. **New Pack** fills up the stock and, with a price, counts towards the costs right away.

**Heat Cycle:** This area is there for female dogs that are not neutered. Tap **The heat has started** and choose Today, Yesterday or another day. You then see which day it is and when the fertile days are, roughly. The start page, the wall display and the child view say **Please keep on the lead**, so that those who only take her out quickly know it too. You can hide the note on your own device. Bleeding, signs and a note can be kept for every day, nothing is required. If you enter **Accepts males**, Alltagshub counts the fertile days from that day.

![Heat with day, fertile days and daily entry](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-pets-heat.png)

Afterwards tap **The heat is over**. Alltagshub first estimates the next one roughly from the gap in the profile, and from the second one on from your own days. Add past ones under **Earlier Heats**. Four to eight weeks after the end the page reminds you of the warning signs of a womb infection. Everything here is an estimate. It does not replace veterinary advice and is not suitable for preventing a pregnancy.

**Health:** Vaccination, worming, tick protection, vet and grooming, once or at intervals. After **Done** Alltagshub works out the next date. Your vet knows the right interval. Below you see the weight over time.

**Vet:** Under **Health**, **+ Add Your Vet** takes the name, phone, address, opening hours and emergency number. One tap calls or opens the map. For another pet you copy the details. They are on the card for the sitter, too.

![Add your vet](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-pets-vet.png)

**Vet nearby:** On your pet's page under **Health** and on every trip with a pet you find **Vet Nearby**. Choose where to search: where you are now, the places of your trip, your home or another place. The first time it says what goes to whom, and you agree. After that one tap is enough.

At the top is the nearest practice that is open according to its hours, with the distance as the crow flies, **Call** and **Route**. More open practices and those with unknown hours are listed below and marked as such. Your own vet and the emergency service of your region always stay visible, even when the search fails. **Please call before you drive:** opening hours can be out of date, and open does not mean that they take emergencies. Practices that were found are not saved.

![Open vet nearby](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-mobile-vet-nearby.png)

An administrator switches the search on once under **Settings → Integrations → Find a Vet Nearby**. Before that Alltagshub asks nobody. You can choose:

- **OpenStreetMap:** no account and no costs. The opening hours of many vets are missing, and then it says **Opening Hours Unknown**.
- **Google Places:** mostly with opening hours. You need an API key of your own with billing set up. Google may charge for the search. Every search, refresh and wider search is one request. Set a limit per day at Google. Google sets the prices and may change them.

![Choose the service for the vet search](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-vet-settings.png)

> **What leaves the house:** Only when you search, your Home Assistant sends the search point, rounded to about 100 metres, and the radius to the chosen service. With OpenStreetMap that is the public service Overpass. The service also sees the internet address of your Home Assistant. If you type in another place, OpenStreetMap looks up that address. Names, pets, health and trips are not sent. The Google key stays in Home Assistant and is never shown. **Where I Am Now** only works when you open Home Assistant over https and the device shares its location. Children, guests and wall displays do not have the search.

![Check-ups and weight](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-pets-health.png)

**Costs:** Food, vet, insurance and accessories for this year, with last year to compare. Enter regular payments once.

**Card for the Sitter:** Below the name of the pet you find **Card to Share**, and on the card itself **Share**, **Copy** and **Print**. It holds food, walks, habits, intolerances, the vet and your number. You choose what goes on it. Chip number and insurance are off at first. Share, copy or print the card. Alltagshub never sends it by itself.

![Card for the sitter](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-pets-card.png)

**Reminders:** In the three-dot menu you choose who gets reminders on the phone and for what: food or walk still open, appointments, low food and heat.

**Start Page, wall and children:** The **Pets** card shows one pet or all of them on the start page. On the wall display, switch on **Pets** in the wall settings and tick off with one tap. Children only see what is to do today and can tick it off. They do not see health, costs or the heat, only the note about the lead.

**Earlier entries:** If you already have a pet in the inventory or in the private family area, bring it to the page with **Bring Earlier Entries Along** in the three-dot menu. The original stays. Afterwards the whole household sees private entries, so Alltagshub asks first. This only works with areas of your own.

**Door button and sensor:** Under **Buttons and Sensors** you choose a device and what it records, for example a button by the door for “Walk” or a sensor on the food cupboard for “Feeding”. Within 20 minutes only the first time counts. Only whoever manages Home Assistant may do this. For automations of your own see [Home Assistant](#13-home-assistant-lovelace-and-automations).

### Cycle Diary

The cycle diary belongs to one person alone. Turn on **Cycle Diary** under **Settings → Modules**, then open **Cycle** in the menu and tap **Start the Diary**.

**Start:** Tap the first day of your last period in the calendar. It may be weeks ago, ‹ takes you to earlier months. Not sure about the usual length? Leave the values as they are. If your period comes very differently each time, switch on **My cycle is irregular**.

**Record a period:** At the top you see which day of the cycle you are on. When your period is expected, Alltagshub asks there when it started: **Today**, **Yesterday** or **Another Day**. It fills in the usual days up to today. During the period, one tap on **Yes, still bleeding** or **No, it is over** is enough.

**Record the end of a period:** Tap **Record the End of the Period** and then **Today**, **Yesterday** or **Another Day**. Missing days before it are filled in, days entered after it are taken back. You can also tap the day in the calendar and choose **This was the last day of the period** there. For two weeks afterwards the line **Last period** shows the start and the end, with **Change** next to it. For older periods you find **Change the End** under **Evaluation**, **Your Cycles**, behind the three dots.

The rest of the time the top shows **Record the Start of a Period**. If a day is wrong, tap it in the calendar and change it.

**How you are:** Tap a day in the calendar or move with the arrows. Feeling and bleeding are always open, with a sentence on what the chosen strength means. From **Light flow** on, the day belongs to the period, spotting does not count. Open mood, symptoms, energy, sleep and note when you need them. For symptoms you first choose what you feel, and below that how strong it is. Nothing is required. In the settings of the page you choose whether intimacy, waking temperature, cervical fluid and tests appear too. Add earlier periods under **Evaluation**: first day, last day, done.

![Daily entry with feeling, bleeding and symptoms](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-cycle-day.png)

**Estimate:** From your entries Alltagshub estimates the next period, with the earliest and latest day. It uses the middle length of your last six cycles. A single unusual one hardly moves it. Your shortest and your longest cycle decide how wide the range is. If your cycles vary, you see the span instead of one single date, and the possible days are marked in the calendar. If a cycle is about twice as long as usual, a period was probably not entered, and it is not counted. **How the Estimate Works** shows your own numbers. Until three cycles are entered, Alltagshub uses what you told it.

If you like, it also shows fertile days. These are rough estimates. They are not suitable as contraception and do not replace medical advice. For pregnancy and breaks you pause the estimates.

![Cycle diary with calendar and daily entry](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-cycle.png)

**Evaluation:** Here you see on which cycle days you feel good or bad, which symptoms come up often and how long your cycles were. Leave out single cycles if something was unusual. Save everything as a table (CSV) if you want to take it to a doctor.

![How you feel on which days of the cycle](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-cycle-evaluation.png)

**Share:** In the three-dot menu under **Share** you choose for every person what they may see: your period and its estimate, fertile days, how you feel or your symptoms. A preview shows exactly what the person gets. They can have a note on their phone shortly before the period is expected. Notes, intimacy, temperature, cervical fluid and tests are never shared, and with **Keep this day to myself** a whole day stays out. You end a share at any time.

![Choose for every person what they see](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-cycle-share.png)

**Bring In from Another App:** Choose **Bring In from Another App** in the three-dot menu and then the file. Alltagshub reads the export of Apple Health, files from Clue and Flo, CSV tables from drip. and other apps, and its own table. You can also simply paste the days of your periods, one line per period. The file stays on your device, only the days found go to your Home Assistant. You see what was found first. What you already entered stays. This has not been checked with real exports from Clue, Flo and Apple Health yet. If your file is not recognised, paste the days and feel free to report it on GitHub, without attaching your file.

![Preview before bringing data in](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-cycle-import.png)

**Delete Data:** In the three-dot menu under **Delete Data** you choose what should go, for example only symptoms or notes, and from which time. You delete a single day below its entry and a single period with the three dots in the evaluation. **Delete Diary** removes everything including shares and the PIN.

**Protection:** Without a share nobody sees anything in Alltagshub, not even whoever manages the household. A PIN keeps the diary closed when someone else holds your phone. If you forget it, it is removed after 24 hours, and you see a notice about that. The diary is stored only on your Home Assistant, is not part of the Alltagshub household backup and goes to no AI. One limit remains: whoever has access to the Home Assistant server or its full backups could read the data there.

### Trips & Packing Lists

For holidays, a weekend or a school trip: who comes along, what goes into the case and what has to be done before. Turn on **Trips & Packing Lists** under **Settings → Modules** and open the page in the menu under **Work, School & Travel**.

**Plan a Trip:** Tap **+ Trip**. A name or place, the days and who comes along are enough. Everything else can wait: accommodation, kind of trip and weather, packing list and reminder only open if you want to fill them in now. **What Happens at Home** shows before you save what changes: whoever is away gets no tasks, is not counted for meals, and days working from home are left out.

Alltagshub turns your entries into a suggestion for every person: clothes to match the number of nights, swimwear by the sea, a travel cot for the baby, food for the dog, insect repellent only in the warm season. If a dog or cat comes along, they stand with you, with their picture and their own things on the list. If you change the kind of trip or the weather later, **Adjust the List** brings the list up to date. Without **Suggest things that fit** you start with an empty list.

![Trip with a packing list for every person](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-trips.png)

**No need to start from zero:** At the top of the form you take over a trip of several days **from a calendar**, open entries **from a to-do list** in Home Assistant, an earlier trip or a template of your own.

**Several trips:** Tap the name of the trip at the top. **Your Trips** lets you switch to another one, planned or already over. Time off that still has no packing list stands there, too.

**Next Up:** At the very top are at most three things that matter now: a payment before the trip, then preparation and packing, on the way the next stop with route and key, and afterwards the deposit, the trip kitty and the packing list for next time. You only see what you are allowed to see.

![What comes next](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-trip-next.png)

![Plan a trip](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-trip-form.png)

**How the trip page is laid out:** At the top you see how far you are with **Preparation**, **Packing** and **Leaving**. Below on the left stands **Your Journey** like a timetable: leaving home, every stop with its hour, the way in between, back home. On the right is the packing list, payments and the trip kitty follow below the journey. On a phone you switch between **Packing List**, **Journey** and **Costs**.

![The journey of a round trip beside the packing list](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-trip-course.png)

**Stopovers and round trips:** Do you leave a day early and sleep on the way? Tap **+ Stopover** and choose **Outbound**, **Along the Way** or **Return**. The days are filled in for you, and the trip gets longer by itself. Every stop has its own address, map, hours, contact and route. A stop without a night works too, arrival and departure are on the same day then. If you move the trip, the stopovers move along. The three dots of the journey open the **Whole Route in Google Maps**.

**Rental car, bikes and more:** Enter what you rent, from whom, and where and when you collect it and bring it back. It then stands at the right place in the journey and in the calendar of your trips. Alltagshub reminds you the evening before. Driving licence, credit card for the deposit or helmet go on the packing list.

**Address and map:** Under **Where do you stay?** you enter the accommodation and the exact address. **Find on the Map** looks for the spot. If there are several results, you pick the right one. The trip page then shows the map with the spot. Trips you already have get theirs with **Enter the Address**.

**Check-In and Check-Out:** Enter from when you can get in and by when you have to be out. Both stand in large figures on the trip page, a tap changes them. **Contact and Booking** has room for the name of the host, phone, email, their address (for example to collect the key), the booking number and a link. Phone number and email open with a tap.

**When to leave?** **Work Out When to Leave** counts back from your arrival: the driving time with the traffic at that hour, breaks and extra time. If school holidays begin or end that day, or it is a public holiday or a holiday weekend, more extra time is added and the reason is shown. With several stops, Alltagshub works out every leg on its own. For the way back it starts from the check-out and says when you will be home, roughly. **Use as Departure Time** enters the time in the trip.

- If the trip is more than a week away, the usual traffic on that day of the week counts. In the week before it becomes more precise, and on the day itself you also see when you arrive if you leave now.
- You need the free integration **Waze Travel Time** in Home Assistant, no account is necessary. Administrators set it up with **Set Up Waze** right from the trip page. It does not matter which route you enter there, Alltagshub asks for every trip itself.
- It remains an estimate. Have another look before you set off.

![Check-in, contact and departure time of a trip](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-trip-drive.png)

**Start the Route:** At the next stop one button opens the route in your map app. The others are under **Another Map App**: **Google Maps**, **Apple Maps** and, for trips by car, **Waze**. Alltagshub remembers on this device which one you used last. The route to any other stop and the way home open with its three dots. Without an address the route leads to the town. On travel days the button for the next leg is in the widget on the start page, too. **Leaving at** notes when you set off.

**Key and Access:** For every accommodation you enter where the key is and, if you like, the code of the key box. The code stays covered until you tap **Show Code**. After 15 seconds, or when you leave the page, it is covered again. Only adults who come along and administrators see it. It is never in the calendar, in notifications, on paper, in templates, on the wall display, in the child view or in the backup of Alltagshub. One week after the trip it is deleted.

> Like all data, the code is stored on your Home Assistant. Whoever has access to the server or its full backups could read it there.

![Key and access with the code covered](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-trip-access.png)

> **What leaves your home:** Only when you tap **Find on the Map** or **Show on the Map** does your Home Assistant send this one address to OpenStreetMap. The map pictures are also loaded by your Home Assistant, not by your phone. OpenStreetMap learns which part of the map is shown. Google, Apple or Waze get the destination only when you open the route there. If you switch on **Work Out When to Leave**, your Home Assistant asks Waze for the driving time. Waze only gets your home, your stops and the hour, no names and no booking. Without a search and without this calculation the address stays with you. Children and the wall display see neither the address nor the booking. The calendar `calendar.alltagshub_reisen` holds the address as the location.

**Payments:** Down payment, remaining payment, security deposit or something you pay on site: **+ Payment** takes the amount and the date. At the top you see **Still Open**, **Paid** and **Total**. Three days and the evening before the date, the adults who come along get a notification, and once more if something is overdue. **Mark as Paid** asks who paid and on which day. For a debit the button is called **Confirm Debit**. If the trip kitty or the shared kitty is on, Alltagshub splits the amount if you like. If that was a mistake, **Mark as Open Again** in the menu brings the payment back.

**Due today?** Then the payment also stands with the tasks: on the page **Tasks** under **Today** or **Overdue** and on the start page. You see the amount, the trip and the date, and tick it off right there. A tap on the name opens the payment on the trip. The adults who come along get it. If only children travel, for example on a school trip, all adults see it. Children and wall displays never get it.

![A payment that is due with the tasks](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-trip-due.png)

**Deposit back:** When the trip is over, Alltagshub asks about the deposit. Enter how much came back. If some of it is still missing, the rest stays open. If something was kept, tick the box and note what for if you like. Only that part counts as an expense.

![Deposit back with a part that was kept](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-trip-deposit.png)

**How is it paid?** Choose **By Invoice**, **Automatic Debit**, **Card**, **PayPal** or **Cash**. The notifications follow: for a debit Alltagshub tells you the evening before that the money will be taken, and asks afterwards whether it worked. For cash it reminds you to bring some.

**Upload an invoice:** Under **+ Payment** you can upload a PDF or a photo. Alltagshub reads the amount, the date, the IBAN and the reference and fills them in. If the down payment and the remaining payment are on one invoice, you can take over both at once. Have a quick look at the values before you save. Each payment takes three files of up to 2.5 MB. They are kept in the media folder of Home Assistant and stay with the payment. You can open, share or delete them at any time.

![An invoice is read](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-trip-invoice.png)

**Transfer:** If there is an IBAN, **Bank Transfer** opens all details to copy and a QR code that many banking apps can read. Alltagshub never transfers anything itself. The QR code is only available for amounts in euros. The amount stays open until you confirm the payment. Opening the QR code does not count as paid.

![Details and QR code for the transfer](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-trip-transfer.png)

Your device reads photos, your Home Assistant reads PDF files. Nothing of it goes to the internet. Only adults see invoices and bank details, not children, guests or wall displays.

**Trip kitty:** **Turn On the Trip Kitty** splits the costs on the way between everybody who comes along. Friends and relatives without an account are added by name under **Who else comes along?** For every **+ Expense** you choose who paid and who it was for. Alltagshub works out who owes whom, with as few payments as possible. **Settled** enters a payment back. **Share the Settlement** under the three dots sends the state as text to your friends.

- **Our household settles as one** shows one amount for all of you. Turn it off if you want to settle between yourselves, too.
- The trip kitty belongs to this trip only and is separate from the **Shared Kitty** of your household. Children and the wall display see no amounts.
- If you turn it off, the expenses stay stored until you turn it on again or delete the trip.

![Payments and the trip kitty on a phone](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-trip-phone-money.png)

Map pictures need Home Assistant 2026.12 or later. With an older version you see a short note in place of the map, the address and the route work anyway.

**The four steps:** **Preparation** (check IDs, tell the neighbours), **Packing**, **Leaving** (close windows, take the keys) and **After** (unpack, fill the fridge). **Only Open** shows what is still missing. Things you still have to buy go **to the shopping list** with the three dots.

**Only Me, Shared, All:** While packing you first see your own things. **Shared** holds what everybody needs, and under **All** you filter by person. For shared things you tap **I Take Care**, then your name stands beside them. They only count as packed with the tick. The entry stays on the shared list, and anybody else can still tick it off.

![Shared things and who takes care of them](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-trip-shared.png)

**Something missing?** **+ Add an Item** opens a window and asks one thing after the other: what, for whom and how many? Separate several things with a comma. **Add and Continue** keeps the window open for the next one.

![Window for adding an item](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-trip-item.png)

**Only for me:** You can hide an entry such as a present. Then nobody else sees it, not even an administrator, and it is left out of the list for Home Assistant. **Add My Medicines** takes over your medicines from the plan if you like, also visible only to you.

**Weather at the Destination:** When planning, choose a weather source from Home Assistant that belongs to the destination. Once the forecast reaches your trip, you see it on the page. **Adjust the List** adds what fits.

**Is everything at home closed and off?** Under **Leaving** Alltagshub shows which windows, doors and gates are still open, which locks are not locked and which lights and devices are still on. **Turn All Off** switches off the lights. It counts what Home Assistant knows. Please check the cooker and the taps yourself.

**Reminder:** A few days before and on the evening before you leave, everybody with open entries gets a notification. Their phone has to be set under **Settings → Members → Reminders**.

**Time off and trips belong together:** Leave **Enter as away for this time** on when you plan a trip, and you are away under **Home Office & Time Off** on these days, too. Tasks go to others, and you are left out of meals and work from home. If you move the trip or somebody stays at home after all, this changes with it. Your own entries stay as they are. Without administrator rights you enter only yourself, the others tap **Enter** on the trip.

**At Home While You Are Away:** The trip page also shows what is still open at home. If a meal is planned although nobody is there, **Take Off** removes it from the meal plan. If something in the pantry goes off during the trip or in the three days before it, **Use Up Before** puts it on the list under **Preparation**. What went off long before or only goes off after you are back is not listed here. If nobody is at home, it also says which bins are collected in that time. Maybe a neighbour can put them out.

**Time off becomes a trip:** If somebody is already entered as away, you find these days and people under **Your Trips → Time Away Without a Packing List** and turn them into a trip with one tap. **No Need** removes the suggestion.

**Next time:** **Save as a Template** remembers the list without ticks and without private entries. You can use earlier trips again, too, with their stopovers, rentals and fellow travellers if you like. **Print the List** puts it on the suitcase.

Children see their own case in the child view and tick things off themselves. There is a widget for the start page and a card for the wall display. An old packing list of the family plan is taken over there with **Bring to "Trips & Packing Lists"**.

### Health Readings: Blood Sugar, Blood Pressure and Pulse

A diary for readings, with a plan, hints and history. Turn on **Health Readings** under **Settings → Modules**, open the page in the menu under **Health** and tap **Start a Diary**.

> Alltagshub is a diary, not a medical device and not monitoring. It does not replace medical advice and does not work out a dose. Notifications may be late or missing. Keep the alarms of your own device on.

**Set Up:** Choose who the diary is for, whether you want to record blood sugar (mg/dl or mmol/l) or blood pressure and pulse, and who may read along. You can also keep a diary for your child.

**Enter a Value:** Type the number, tap **Record**, done. **With Time and Note** lets you add whether it was before or after a meal. After two values you see the history.

![Health readings with the plan for today](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-vitals.png)

**Plan for Today: what to do when.** The plan says when you measure, eat or take insulin, with times, weekdays and an end date if you like. Alltagshub reminds you, a second time if you want, and tells those who read along when something stays open. A measurement ticks off the matching entry by itself. Write down amounts and doses the way they are in the plan of your practice. There are ready-made entries for the **7-Day Measuring Week** for blood pressure and for blood sugar before meals.

**When a Value Is Off:** The top then says what to do now, when to measure again and when you need a doctor or emergency services. What you agreed with your practice goes into **Your Emergency Plan**. It then stands at the very top.

![Hint for a value that is off](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-vitals-hint.png)

| | low | high | very low or very high |
|---|---|---|---|
| Blood sugar | below 70 mg/dl (3.9 mmol/l) | above 180 mg/dl (10 mmol/l) | below 54 or above 250 mg/dl |
| Blood pressure at home | below 90/60 | from 135/85 | from 180/110 |
| Pulse at rest | below 50 | above 100 | below 40 |

These are usual values for adults. Other limits apply to children, in pregnancy and with some illnesses. Ask your practice and enter them under **Own limits**. The limits for very low and very high cannot be moved.

**Notifications:** You decide separately for yourself and for those who read along: not at all, only for dangerous values or for every value out of range. The value itself is only part of the notification when you switch on **Show the value in the notification**. If you like, a light turns on for dangerous values.

**Values from Home Assistant:** If your device has an integration, for example LibreLinkUp, Dexcom, Nightscout or Withings, choose its sensor under **Set Up → Values from Home Assistant**. New values then arrive by themselves. **Bring In Values** also gets the history from Home Assistant or reads a CSV file, for example from LibreView, Dexcom Clarity, Omron or Withings. The file stays on your device, only times and numbers are taken over. This was tested with rebuilt files, not yet with real exports of every maker.

**History and report:** Average, share in range and charts for 7, 30 or 90 days. For blood pressure, mornings and evenings are shown apart. Under **For the Practice** you print a report or save a table (CSV).

![History of the readings](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-vitals-history.png)

**Children:** With **May enter values in the child view** your child sees the plan and the latest values there. For a dangerous value it says in large letters what to do and to tell a grown-up.

![Health readings in the child view](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-vitals-child.png)

**Protection:** Only the person and those who read along see the diary, in the app not even administrators do. It does not appear on the wall display, goes to no AI and is not part of the Alltagshub household backup. Whoever has access to the Home Assistant server or its full backups could read the data there. Sensors you connect stay visible in Home Assistant to everybody with access there. Sensor values are kept one by one for 30 days and as daily values after that. Values you entered yourself stay until you delete them.

### Messages

A small chat just for you. It runs on your Home Assistant, without an account at another service. Switch on **Messages** under **Settings → Modules** and open **Messages** in the menu.

- **Who writes:** Each person needs their own Home Assistant account that is linked under **Members**. **Everyone at home** is there from the start. With **+ Conversation** you write to one person or create a group.
- **Photos:** Tap the camera, look at the picture and send it. Alltagshub makes it smaller first and removes place and camera data. A tap on the photo shows it large, and you can save it there.
- **Voice messages:** Tap the microphone, speak for up to three minutes and tap **Done**. It only goes out when you tap **Send**. Browser and app allow the microphone only if you open Home Assistant with an https address.
- **For one message:** Tap it to react, reply or delete it. If it did not arrive, you see **Send Again**.
- **History:** Messages stay for 90 days. In the three-dot menu of a conversation you choose 30 days, 90 days or one year, mute it, or clear the history earlier.
- **Notification:** At first, the phone only shows who writes. Under **Your Settings** you can add the text, switch notifications off, allow read receipts and create your own quick replies.
- **Children:** Under **Administration → Users & Devices** you allow messages for a child account. They then appear in the child view.

![Conversation with a photo and a voice message](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-messages-chat.png)

![Messages on a computer](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-messages-desktop.png)

### Connected Households

Two Alltagshubs in two homes can connect. You see, for example, whether a parent has taken their medicines today, or two parents plan when their child is where. There is no server in between. Both households talk to each other directly and encrypted.

**Connecting:** Switch on **Connected Households** under **Settings → Modules** in both homes. In each home, someone with administrator rights sets up the connection.

1. One household taps **Invite**, then **Create Invitation**. It sends the text or shows the QR code. The invitation is valid for 15 minutes and works only once. **Withdraw** at the top right makes it invalid right away.
2. The other household taps **Accept Invitation** and pastes the text. If you are in the same place, **Scan QR Code** works too. The button is there in the Home Assistant app and in browsers that can read QR codes. The camera only starts when you tap it, and the picture never leaves your device.
3. A number appears on both sides. Phone each other and compare it. The connection only counts once both confirm.
4. Every adult decides under **Who takes part?** whether to join.

**Who has to be reachable from outside?** Only the household that invites, for example with Home Assistant Cloud or your own https address. It does not matter which of you that is. If only one of the two can be reached, that one invites and the other accepts. The other one needs no open port. If you are in the same network or connected by VPN, it also works without an address from outside.

![First connection with the buttons Invite and Accept invitation](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-connected-start.png)

![Accept an invitation by scanning the QR code](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-connected-join.png)

![Grandma's medicines, a shared shopping list and shares](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-connected.png)

**Sharing:** At first, nothing is shared. With **+ Share Something** you decide what the other household sees, and who sees it there.

- **Medicines:** The time and whether something was taken, skipped or is still open. You add name, dose and stock one by one, for all medicines or only for selected ones. You can also allow someone to send a friendly reminder. You can share your own medicines and those you look after.
- **Call for Help:** When the person presses their help button, the chosen phones in the other household ring. Someone there answers with **I am coming** or **I am calling**, and the display in the room shows it.
- **Appointments:** Selected calendars for the next 7, 14 or 28 days, if you like only as "Busy". Hidden events always stay with you.

You can pause, change or end every share. When you end it, everything from it is deleted over there. After half a year Alltagshub asks whether it is still right. **History of Your Shares** shows when you changed what.

**Being told:** For medicines, **When am I told?** sets whether and when you get a notification, for example one hour after the planned time. The phone never says which medicine it is about. At night the quiet hours from your reminders apply. A call for help also comes through during quiet hours, as long as both households are connected.

**Planning together:**

- **Shared list:** For shopping or tasks, separate from your own shopping list. For tasks you enter who takes care of them and by when. One tap copies open items to your shopping list.
- **Care Plan:** Choose a rhythm, such as one week here and one week there, and adjust single days. The plan only counts once the other household agrees and the answer has arrived on both sides. It includes time and place of the handover, a packing list and swap suggestions for single days. You get a notification the day before a handover.
- **Messages:** Every connection comes with a conversation between the households. A group can also include several households. Everyone is asked first whether they want to take part. The household that creates the group passes the messages on.

![Care plan with handovers and packing list](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-connected-family.png)

**When answers cross:** If one household withdraws a proposal while the other one is agreeing to it, the previous plan stays in place on both sides. Both see a note and can make the proposal once more with **Suggest Again**.

![Without a connection: one answer is waiting, for another swap the answers crossed](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-connected-unsure.png)

**Without a connection:** Every connection shows under **Last sync** when you last heard from each other. If internet or power fails, the page shows it right away, or within three minutes if the line breaks unnoticed. What has been due since then says "Unknown". What was already open before says "Last seen open". So nobody thinks something was forgotten. If in doubt, ask.

- **Notifications on the phone** wait five minutes after a break, so that not every short outage sends one. The page itself does not wait.
- **Messages and changes** go out as soon as the connection is back.
- **A call for help** to the other household needs a connection. If it returns within 30 minutes, the call is still delivered, after that it is not. The phones in your own household ring anyway. So never rely on the other household alone.
- **Sync Afresh** appears when the other household could not take over a list or a plan. One tap sends the whole state again.

**No longer taking part:** Clear your check mark under **Who takes part?**. Alltagshub first shows what ends with it: your shares, plus lists and plans that nobody else in your home uses. After that you see nothing from the other household, and what you shared disappears there. If the other household cannot be reached right now, that happens there at the next contact. If you take part again later, you start afresh. Old shares and conversations do not come back.

**Privacy:** If you connect households, the data you share goes encrypted to that household. The people you chose see it there. Whoever runs Home Assistant in the other home could technically look into the stored data. So only share with people you trust. If you disconnect, everything from the connection is deleted in your home right away: shares, lists, plans, conversations and names. Only what is needed for the goodbye remains, for 30 days at most. The other household deletes its part as soon as it hears about it.

**Backup:** Connections and messages are part of the Home Assistant backup, but not of the Alltagshub export. Do not restore a backup to a second device while the first one is still running.

**Please note:** Alltagshub does not replace emergency services, a personal alarm or a care service. In an emergency call 112.

### Finance

Manage → Finances. The chosen finance book and **Add Booking** come first. Create another book from the book choice with **+ Create New Finance Book**. Select a month and record income or expenses with date, category, amount and planned or booked status. Manage budgets, savings goals and contracts. **Contracts & Subscriptions** is a view of its own: it shows what your contracts cost per month and year, the next dates to cancel, the end of a trial and the next payment, and finds a contract by name or provider. Ended contracts stay there, folded away. Enter provider, reference, interval, next due date and optionally **Cancel by**. Advance a contract due date without creating an entry.

**Expense Sharing:** In a shared household book, the owner can split booked expenses equally, by fixed amounts or by percentage. Choose the payer and participants. Balances and recorded settlements are visible to the members of that book. Record payments only after they happen. Remove related splits before changing a booking amount or removing a participant. Private JSON exports include a pseudonymised shared ledger archive for reference, but keep it inactive when restoring a private book. Share the restored book deliberately, then use Restore expense sharing to map each archived participant to a different authorized member and confirm. Monthly expense comparison shows booked category totals and changes from the previous month. Under Financial planning, review possible recurring expenses and use them as a draft template. Planned cash flow excludes contracts and templates until they become planned bookings; it is not a live bank balance. Enter the opening balance for the selected month to see projected month-end balances.

**Forms:** a booking, budget, contract or recurring booking opens on its own with its own title, without backup, export and access management. The cursor is in the first field. An invalid amount such as "12.345" is explained right at the field, the cursor moves there and all other input stays. The hint disappears after the correction. An untouched form closes without a question and focus returns to the button that opened it. An empty book shows one start hint instead of empty charts. Savings goals show the percentage and "Goal Reached", also above 100 %.

Apply booking templates once or repeat monthly, quarterly or yearly. Only the owner can enable automatic planned recurrence. The app creates local planned entries, not bank transactions. Annual reports separate planned and booked totals. Store private JSON/CSV exports securely. Importing a private area does not restore sharing permissions and automation remains off initially.

**Import a bank statement:** Under "Statements & Bank" choose a CSV export or a CAMT file (XML) from your bank. Alltagshub reads the file in Home Assistant, shows a preview with new and already existing bookings and imports only after you confirm. Importing the same or an overlapping file again adds nothing twice. The file never leaves Home Assistant.

**Category Rules:** under "Statements & Bank" → **Category Rules** you decide which category an imported booking gets, for example "REWE" → Groceries, optionally for expenses or income only. New imports and the bank fetch use the rules right away, and the preview already shows the category. **Apply to Earlier Bank Bookings** assigns all imported bookings that still have the category "Bank". Categories you changed yourself stay as they are. The monthly overview also shows how expenses changed compared with the previous month.

Screenshot: [Category rules](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-finance-rules.png)

**Automatic Fetch Through Enable Banking (Optional):** Enable Banking offers a free mode for personal use with your own accounts. An HA admin sets it up once: register at enablebanking.com, create an application, enter the redirect address shown in Alltagshub, link your own accounts in the Enable Banking portal and save the app ID and private key in Alltagshub. Then the owner of a finance book connects an account with "Connect Bank"; login and TAN happen on the bank's pages. "Fetch Now" gets booked transactions of up to the last 90 days. Alltagshub only reads, never starts payments and stores no bank login data. Access expires under the bank's rules, usually after 90 to 180 days, and is then granted again. Home Assistant needs an external HTTPS address for this.

![Finance – simplified demo](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-finance.png)

### Household Account: Share Costs and Put Money Aside

Do you have a shared account that everyone pays into? The household account works out who gives how much, puts money aside for bills that come rarely and shows whether it lasts until the next payment. You find it in your finance book under **Manage → Finances → Household Account**. Alltagshub transfers nothing and changes nothing at your bank.

**Set it up:** All you need is the account balance and your fixed costs. In four steps you enter:

1. the account balance on a **First day** and from which month on you pay in,
2. who pays in,
3. your costs,
4. what the money on the account is meant for.

Nothing is saved before **Done**. If you stop earlier, everything stays as it was. If you used a spreadsheet so far, copy two columns with name and amount into **Paste Several at Once** in the last step. Alltagshub does not read a whole Excel file.

**Costs:** For every item you choose whether the amount is for one month or a whole year and when the money leaves: **In fixed months**, **All the time, for example food** or **Just put aside**. Then you choose who pays in: everyone the same, one person, fixed amounts or in percent. An odd cent takes turns. Over the year the sum is right to the cent.

![Costs with payment months, shares and pot](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-account-setup.png)

**Overview:** The household account opens with one month. **Account balance** shows the calculated balance, what of it belongs to savings pots, the buffer and what is still to be paid in. **Monthly Balance** shows what came in and went out. Below are the contributions per person, the savings by category and the costs that are due. If several contributions have arrived, **Pay In Now** records them together. No money is transferred.

**Cost Plan:** At the top you see what everyone pays in this month. When the money has arrived, tap **Paid In**. All costs are listed below. When something gets more expensive, tap **⋯ → Change From a Month On**. Before saving you see what changes for whom. The months before stay as they were.

![Cost plan with contributions and costs](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-account-plan.png)

**Savings Pots:** A pot shows what part of the money is meant for. It carries on over the years, past New Year’s Eve too. Next to it are the next payment and whether there is enough by then. When you pay something, tap **Record an Expense**. With **Move Money**, money gets another purpose, and nothing changes on the account itself. A pot may be below zero, and then it says so clearly.

![Savings pots with the next payment](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-account-pots.png)

Tap a pot to see it month by month: **Actual** shows what is really booked, **Planned** the plan, and **Forecast** what is still expected. Open a month to see every single movement.

![One pot month by month](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-account-pot.png)

**Bank Check:** Here you see whether the pots add up to what is on your account. Now and then, use **Enter the Account Balance** to record what your banking app shows. Bookings you import or fetch from the bank are listed under **Not Assigned Yet**, often with a suggestion. **That Is Right** accepts it, **Assign** lets you choose. If something is left over, Alltagshub says it is not sorted out yet instead of quietly evening it out. **Compare With a Sum of Your Own** helps when you switch: tick what is in your spreadsheet, and you see which pots are missing there.

![Check against the account balance](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-account-check.png)

**Who sees what?** The household account belongs to the finance book. Only the members of that book see it, not the whole household. If you like, enter your income under **⋯ → What You Have Left**. Only you see it, nobody else in the same finance book does. None of it appears on the wall display, the home page, in sensors or in notifications.

**Tidy up:** Under **⋯** you close months so that nothing changes there by accident, and you can delete the household account again. The bookings in the finance book stay. The **History of Changes** under Bank Check shows who changed what and when.

## Living Together: Shared Flat and Couples

Kitty, booking, polls, board and moving in & out are separate areas. Each can be switched on and off under **Settings → Modules**, in a family too. Everything stays in your Home Assistant, there is no other service involved.

### Alone, Couple, Family or Shared Flat

The setup assistant first asks **How do you live?**. The areas that fit are then suggested, and you can change every one of them:

- **Alone:** only what you need for yourself. The kitty, polls, messages and rewards stay off.
- **Couple:** the shared kitty as well.
- **Family:** plus family, school and, as soon as there is a child, challenges & rewards.
- **Shared Flat:** kitty, booking, polls, board and moving in & out. The areas for children stay off.

Alltagshub needs at least one name for the next step. If it is missing, the field says so, and **Continue** takes you there.

![Setup: how do you live?](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-setup-household.png)

**Already using Alltagshub?** **Settings → Modules** starts with **How You Live**. Your choice switches the matching areas on and nothing off. It also changes the words: in a shared flat the menu group is called "Our Flat", for a couple "The Two of Us".

### Kitty: Who Owes Whom

Open **Kitty**. One sentence at the top tells you where you stand, for example "You get €4.47". Below it are the payments that are still missing. Alltagshub sets everything off against each other, so that you need as few payments as possible. Once money has changed hands, tap **Mark as Paid** or, if you received it, **Confirm Receipt**. Alltagshub transfers nothing, it only remembers that somebody has paid.

![Shared kitty with open amounts](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-flat-kitty.png)

**Adding something**

- **Quickly:** enter the amount under **I paid for everyone**, add "What for?" if you like, then tap **Add**.
- **Split Differently:** choose who it was for and how it is split: **Equally**, **Some items extra** (one person pays for something alone, the rest is shared), **By parts** (2 parts pay twice as much as 1) or **Enter amounts**.
- **From a receipt:** switch on **Into the shared kitty** when you save a receipt. Tap an item that is only for one person and choose them under "For whom?". The people you tick share the rest. In a shared flat the switch is already on.
- **From the shopping budget:** **Log Shopping** has the switch **Paid for everyone: into the kitty too**.
- **Fixed Costs:** add rent, power or internet once. The amount is then entered by itself on the right day.
- **Money back:** enter a deposit or a refund in the form under **Date, note, money back**.

**Entries** shows one month with its total, your share and the categories. **⋯ → Save as a Table** gives you the month as a CSV file. Deleted entries stay visible for 30 days and come back with **Restore**. A changed entry says who changed it.

Under **⋯ → Payment Details and Reminder** you say how you would like to get your money, for example an IBAN. It is shown to everyone who owes you something, with a button to copy it. If you like, Alltagshub reminds everybody with an open amount once a month at 6 pm.

Only adults of the household see the kitty. Children, guests and the wall display do not. An entry can be changed by whoever added it and by every administrator. The kitty is separate from **Finances**: that is where you keep your own ledger, here you only settle who paid for what.

### Own Supplies and "Just for Me"

When you add a supply, choose a person or **Everyone** under **Who does it belong to?**. At the top of the page you filter by **All**, **Shared** and **Mine**.

![Pantry with owners](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-flat-pantry.png)

Everybody sees supplies that belong to one person, so that nobody takes them by mistake. They do not count for cooking: recipe suggestions, "missing" and the warnings for the household only use what belongs to everyone.

On the shopping list you choose under **For whom?** whether an item is only for one person. The receipt then already knows this person, who pays for the item alone.

### Booking: Washing Machine, Bathroom, Parking Space

First add what you share. There are ready buttons for **washing machine, bathroom, parking space and living room**, anything else gets the name you choose. **At most at a time** limits how long somebody can book, if you want that.

![Booking with a bar for the day](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-flat-booking.png)

- Every entry shows right away whether it is free and until when. The bar is the whole day, the line is now.
- **30 min**, **1 h** or **2 h** next to "Now for" books at once. **Choose a Time** is for later, also over several days or every week.
- Two bookings cannot overlap. Alltagshub tells you who has already booked.
- If you finish early, tap **Done**. You cancel under **⋯**, for a series just once or for all following weeks.
- Alltagshub reminds you before your time if you like.

Home Assistant gets a calendar for each of these entries, for example for the washing machine. It is on while something is booked, so you can use it in your own automations.

### Polls

Tap **+ Poll**, ask a question and enter the options. **Yes or No** fills them in with one tap. Everybody who may take part taps an answer, another tap takes it back.

![Polls in the household](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-flat-polls.png)

You can set an end and decide whether **several answers** are allowed, whether the poll is **secret**, whether **everybody may add options** and whether it is **for children too**. In a secret poll Alltagshub shows nobody who chose what, not even administrators. If notifications are set up, there is one for a new poll, one shortly before it ends for everybody who has not voted, and one with the result.

On the wall display you tap an answer and then the name of the person who is voting. Secret votes only work on your own device.

### Board and Meter Readings

**Notes** is the place for house rules, contacts, the Wi-Fi and everything people keep asking about. You can tap a phone number, email address or link directly.

![Board with notes](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-flat-board.png)

- **Wi-Fi:** only adults of the household see the password, and only after tapping **Show Access**. A QR code to scan appears with it. Children, guests and the wall display never get the password.
- **Pinning:** pinned notes stay at the top and show on the wall display.
- **For children, guests and displays too:** without this switch a note stays among adults.

Under **Meters** you add power, gas or water and enter the reading. From the second reading on you see how much you use per day. The page can remind you to read the meter. If the meter was replaced, switch on **New meter: starts again** when you enter the reading.

![Meter readings with use per day](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-flat-meters.png)

### Moving In and Moving Out

Moves are recorded by an administrator of the household.

![Moving in, moving out and deposits](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-flat-moves.png)

**Record a Move In:** the name, the person in Home Assistant if there is one, the fixed costs they take part in, and a deposit. Open tasks of this week are shared out again right away.

**Record a Move Out** goes through everything that is easily forgotten:

1. **Hand Over Fixed Tasks:** tasks that only this person does go to somebody else or are shared out.
2. **Kitty:** if something is still open, you see the amount. Settle it first, or leave it on purpose. It then stays in the kitty under their name.
3. **Own Supplies:** they stay for everyone or move along.
4. **Deposit:** record the repayment, with a reason if you keep a part.
5. **Access:** access to Alltagshub can end here. You delete the Home Assistant account there yourself. Remember the Wi-Fi password and the keys, too.

Earlier tasks and entries keep the name.

Deposits are just a note for you. Only administrators and the person see them.

### Who may do what in a shared flat?

Whoever is an administrator in Home Assistant can do more than the others: manage members, see all deposits, change every entry of the kitty and every booking, and create backups that contain everything. There is no technical way around this, because the system belongs to that person. It is best to say so openly and to decide together who is an administrator. Alltagshub does not show personal to-do lists and the cycle diary to administrators either.

## 11. Themes, Phones and Wall Tablets

The design evolution aligns cards, fields, dialogs and focus indicators. Existing palettes and light/dark/system appearance remain available. Visual settings do not change sharing, tasks or stored records.

Under Settings → General → **Design & Colours** or More actions → Device settings, choose Sage, Ocean, Lavender, Sand, Terracotta or Graphite. The logo and interface follow the theme immediately. Light, dark and system modes are independent.

![Design and colour settings](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-themes.png)

Under **Device Settings**, choose standard, tablet or kiosk presentation, text size (100–130%), startup page and quick navigation. Reorder shortcuts with drag or arrows. Under **Phone & Wall Tablet**, assign four bottom navigation slots, also Finances when you have access. General shortcuts are configured separately under **Customize Shortcuts**. Choose Recipes instead of Calendar, for example. Selecting an already assigned area swaps the slots. The preview shows the order; More provides access to other areas. Supported browsers offer optional fullscreen and screen wake lock in visible tablet/kiosk mode. Preferences are local per HA account and browser. Kiosk presentation is not an authorization role; use a separate non-admin HA account.

![Device settings – sample view](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-device.png)

![Phone shortcut slots](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-shortcuts-mobile.png)

Checkboxes, labels and supporting text share a consistent spacing scale; phone and wall tablet settings are separated. Long labels can wrap.

The phone dock remains visible in regular settings. Leaving with unsaved edits requires confirmation; Done closes an unchanged view. Navigation stays hidden in locked access views. AI suggestions are validated against a structured response format. If access remains denied, check the signed-in HA account, session and relevant entity permissions.

**Accessibility:** Every control shows a clear outline when you use the keyboard. After a tap there is none. Text and the accent colour reach at least a 4.5:1 contrast ratio in every colour scheme, light and dark. With “reduce motion” on in your system, there are no animations.

### How Alltagshub Is Laid Out

Since 0.91.0 everybody sees the new, calmer look. There is nothing to switch on. Your colour, light and dark and your own start page stay, and your data does not change.

- **All pages:** quiet panels with the same edges and distances, large headings, the logo with the switch for light and dark at the top and a fixed bar at the bottom. Three dots stand to the right of every title. They hold **Customize Page** and everything you rarely need. The coloured **+** beside them adds something new on every page. The most important numbers stand in a card below the title. On the task page a bar there shows how far you are. Your colour, light and dark and the seasonal themes work as usual.
- **Today:** There is a house at the top. Every finished task switches on another light. This also works when you have arranged the start page yourself. On tablets and phones held sideways you start the **Wall Display** right in the greeting. On a phone held upright it is in the three-dot menu at the very top right, together with **Customize Start Page**.
- **Family:** Choose a person at the top, their week follows below. Everything new goes in through **Add**.
- **Finances:** The top shows what is left until the end of the month. Budgets and the ledger follow, the rest waits in rows that open. Edit and delete are behind the three dots.
- **Child view:** A tree house in the colours of the chosen child design, the next task large below it and the others after that.

The wall display has calm surfaces without borders as well. On a phone held sideways, time, date, display and person share one line there, so tasks and appointments get more space.

![Today](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-look-today.png)

![Finances](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-look-finance.png)

![Child view](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-look-child.png)

### Languages

Alltagshub follows the language of your Home Assistant profile (Profile → Language): German, English, French, Dutch, Polish, Danish, Spanish, Italian or Swedish. Every account can use its own language; shared data stays the same. Task names, recipes and other entries you type yourself are not translated. Assist answers and push reminders are available in all nine languages. Push reminders follow the HA language by default; each member can pick a fixed language in their push reminder settings under Settings → Members.

### Currency and Units

Alltagshub uses the currency and units you set in Home Assistant under **Settings → System → General**. To choose differently, open **Settings → General → Household → Modules & Time Tracking**:

- **Currency:** 68 currencies, for example euros, Swiss francs, British pounds, US, Canadian and Australian dollars, or Swedish, Norwegian and Danish kroner. It applies to shopping, receipts, pocket money, inventory, finances and vehicles. Amounts already entered stay the same and are not converted.
- **Vehicle Units:** kilometres with litres and l/100 km, miles with US gallons and mpg, or miles with litres and UK mpg. Electric cars show kWh/100 km or mi/kWh. This choice appears when the vehicles module is on. You can switch at any time: existing entries are shown to match, nothing is lost. Before 0.89.5 all fields counted in kilometres and litres. If you typed miles or gallons there anyway, choose kilometres to see your old numbers, and correct them before you switch.

![Choose currency and vehicle units](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-currency-units.png)

An odometer sensor may count in kilometres or miles, Alltagshub reads its unit. With US units, a receipt date such as 12/11/2026 is read as 11 December.

Good to know: Some currencies are used without cents, for example yen or forint. Check the amounts after scanning such a receipt. Spritmonitor receives kilometres and litres, and the currency of the fuel ups already stored there. If you do not pay in euros, enter your first fuel up at Spritmonitor itself before you link the car.

### Contact & Support

Do you have a question, an idea, or is something not working? Write to [info@alltagshub.app](mailto:info@alltagshub.app). The address is in the app too: in the three-dot menu at the top under **Write an Email** and under **Settings → General → Help & Information → Contact & Support**. Please do not send passwords, tokens or full backups.

Alltagshub is free and stays free. Under Settings → General → Help & Information → Contact & Support you can give the project a star on GitHub. Below, **More ways to help** links to feedback in the community forum, bug reports, Buy Me a Coffee and GitHub Sponsors. Support does not unlock anything; every feature is available to everyone.

![Support Alltagshub with a star on GitHub](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-support-star.png)

After a few weeks of active use, the start page shows the same invitation once. **No, Thanks** hides it for good, and so does following the star link. It never comes back, earns no Hubits and never appears in child views or on the wall tablet. The note is stored per Home Assistant user and browser.

### Wall Display

The wall display turns any tablet into a family display. It shows a large clock, today's chores in one column per person, today's appointments from the calendars you selected, what's for lunch and dinner, and the shopping list. Tap a chore to tick it off; tap again to undo.

![Wall display with sample data](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-wall.png)

**Start:** On a tablet, tap **Wall Display** on the Today page, or tap **Start Here** at the display in the settings. The browser switches to fullscreen and keeps the screen on where it supports that. For a fixed wall tablet, **Open on the Tablet** shows a QR code. With that address the display starts by itself after every reload.

**The whole household on one page:** This is how you get the view:

1. Open **Settings → General → Access & Wall Display → Wall Display** and tap your display.
2. Under **What the screen shows**, choose **One Page**.
3. If something is missing, it is listed under **Would fit as well**. **Switch All On** adds the weather, the seasons, the shopping list and the rest.
4. Tap **Save Changes**. The picture above shows the page with your own data before you save.

![Choosing one page, with the preview](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-wall-setup-page.png)

A new display with the template **Family** has all of this from the start. With **Cards** you arrange everything yourself and choose a background, with **Calendar Only** the calendar fills the whole screen.

Time, date and weather stand at the top, below them a strip with what matters today, such as an all-day event or a dog that has to stay on the leash. Then come the people with their open tasks and minutes, and next to them the week. What is empty today, for example the shopping list, takes just a few words at the bottom. As soon as there is something in it, its card comes back. The minutes of a person only show when every open task has a duration. The page adapts to its size, from a phone to a very wide screen, and turns dark when the display is dimmed at night. The weather comes from a weather entity in Home Assistant. The bar of the week needs the module **Missions & Rewards**, the line for the dog an entry under **Pets**.

![The household on one page, with sample data](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-wall-household.png)

If you moved cards, changed their size or the split of the areas, set cards for certain times of day or chose a background picture, your display keeps its own arrangement. **One Page** brings the fixed view back at any time and removes the arrangement and the background for it. Nothing is saved until you confirm it.

**A picture for every season:** Switch on **Seasonal Effects** under **Content → At the Top**. A home then stands at the top, and the date chooses one of nine pictures: winter, spring, Easter, summer, autumn, Halloween, Advent, Christmas and New Year’s Eve. With the dark theme, at night and after sunset each of them has a night version. The switch is off by default.

**Done makes room:** Ticked off tasks move into one line per person, for example **3 done**. A tap brings them back. If a card does not fit on the screen, its end says how much is left, and a tap opens the rest.

**Set up displays**

Open **Settings → General → Access & Wall Display → Wall Display**. Every display has a row with a small picture of it.

1. Tap **New Display** and choose what it is for: **Family**, **Kitchen**, **Calendar**, **Picture Frame**, **Children** or **By the Bed**. Under **This is how it looks for you** you see the template with your own data before you create it. It is ready to use then, and you can change everything.
2. Save and open **Open on the Tablet**. Sign in to Home Assistant on the tablet and scan the code with the camera.

![Templates for a new display](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-wall-setup-new.png)

**Default** is the display without a name of its own. Whatever you do not change on another display follows the default. **Same as Default** takes back values of its own. Rename, copy and remove are behind the three dots. Every display has five areas:

![A display with its five areas](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-wall-setup.png)

- **Content:** which cards appear, for which people and which calendars. New cards are **Timetable**, **Waste Collection**, **Note**, **Countdown**, **Devices**, **Taken or Free**, **Polls** and **Board**. With devices you show lights and temperatures, for example, and switch them with a tap if you like. The rights of the account on the tablet apply. Under **Morning and Evening** the cards change with the time of day, such as timetable and tasks before school.
- **Appearance:** background, size of the clock, text size, font, layout and spacing, plus everything that makes seeing and tapping easier.
- **Idle and Night:** when the screensaver starts, what it shows and when the display gets dimmer.
- **Lock:** who sees appointments and whether people sign in with their PIN.
- **Open on the Tablet:** QR code and address for this display. If the code cannot be loaded right now, the reason is shown and the address works just as well.

The child lock, personal PINs and the bell for the call for help apply everywhere. They are under **For All Displays**.

![Display for the kitchen](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-wall-editor.png)

**Picture Frame:** Under **Idle and Night** you choose after how many minutes without a touch the screensaver starts. Pick the photo folder from **Media** in Home Assistant, without typing an address. You decide how long a photo stays, what is shown with it and where. With **Start as a picture frame right away** the display shows photos first. A touch leads to the day view. Without a folder the clock appears.

![Photo frame with a sample picture](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-wall-photo.png)

**At night** the display gets dimmer, from the start between 10 pm and 6 am. Change the times and the brightness under **Idle and Night**.
**Movement:** Under **Idle and Night** choose up to four motion sensors from Home Assistant. The display wakes up as soon as somebody stands in front of it, and if you like it goes all black when nothing moves any more. If no sensor answers, it stays on. Movement does not extend a PIN session. Alltagshub draws a black picture. Only the tablet itself can switch off its backlight.

**Protect against burn-in** moves everything a tiny bit every two minutes and lets the clock wander on the screensaver.

![Motion sensors for the wall display](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-wall-motion.png)

**Who Is Home:** Under **Content** you can show only the tasks of those who are home, and single cards only when certain people are there. For this the person needs to be linked with Home Assistant under **Household Members**. If Home Assistant does not know where somebody is, nothing is hidden. This does not protect private things, the **Lock** does.

![Cards that only appear when somebody is home](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-wall-home.png)

**Arrange the display live**

Tap **Arrange** at the display or its small picture. The editor shows your real contents as cards you can take hold of. If you change nothing about places and sizes, the tablet keeps the single page. The editor never ticks off tasks or starts anything by accident.

- **Move:** Drag a card to its place with a finger or the mouse. This works within the side column and between the side column and the main area. Drag the tasks to the other side to swap both areas.
- **Size and width:** Tap a card and choose **Small**, **Normal** or **Large**. Use the divider to set the width of the side column.
- **Content:** Turn cards on and off under **Content**. Besides appointments, meals, shopping and weather there are timetable, waste collection, note, countdown, devices, Hubits and weekly goal, missions, overdue tasks, unassigned tasks, pantry, home maintenance, projects, shared places and things such as the washing machine, polls and the board. Cards of modules that are switched off are listed below.
- **View:** Check landscape and portrait. If not everything fits at a glance, the editor tells you.
- **Keyboard:** Select a card with Tab. Arrow keys move it, plus and minus change the size, Delete hides it.
- **Going back:** **Undo** reverts the last step, **Reset Layout** restores the default arrangement and keeps content and people.

![Arrange the wall display live](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-wall-live-editor.png)

**Done** closes the editor. Nothing is stored until you save the settings. The progress of individual people appears as a percentage only, and only if they agreed to share it in their own profile.

**Member profile photos:** In **Settings → Members**, select a JPEG, PNG or WebP (up to 10 MB) for each household member or remove the current upload. The browser resizes the photo to 128×128 pixels and the server validates and re-encodes it without metadata. Save or cancel the settings draft as usual. Photos are shared with authorized household views, appear as round avatars on the wall and member views and are included in household backups; linked local HA person images or initials are used as fallback. Restricted accounts cannot edit household profiles.

**Calendar Only**

The display can also show nothing but a family calendar, for example in the hallway. Choose the template **Calendar**, or **Calendar Only** under **Content** of a display. Range and arrangement are right below, the assignment of calendars is under **Arrange**.

- **Range:** day, week or month. You can switch on the display at any time. After three minutes without a touch it returns to the chosen view and today.
- **Arrangement:** **By Person** gives everyone their own column or row. **Together** shows everything in one schedule.
- **Whose calendar is it?** Assign each calendar to a person, show it for everyone or leave it out.
- **Show tasks of the current week** adds the planned tasks.
- **People:** On the display, tap a name to hide that person and tap again to show them.

![Wall display with calendar only](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-wall-calendar.png)

![One day by person](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-wall-calendar-day.png)

Every display can have its own view: cards in the kitchen, only the calendar in the hallway.

**Background: a scene or your own picture**

Under **Appearance → Background** of a display, **Alltagshub scene** offers six ready-made landscapes: hills, mountains, sea, forest, sunset and winter. There is nothing to upload. With the dark theme, the display shows the scene at night.

![Scenes for the wall display](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-wall-scenes.png)

For a photo, choose **Own Picture** and upload it. **Soften picture** makes it calmer so the cards stay easy to read. Every display can have its own picture or follow the default.

![Own background picture](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-wall-background.png)

- JPEG, PNG and WebP are allowed, up to 12 pictures. The browser shrinks large photos before the upload.
- Pictures stay in your Home Assistant. Location and other extra data are removed.
- High contrast and e-ink show no picture.
- Pictures are not part of the Alltagshub backup. A Home Assistant backup contains them.

**Switch on the display:** With several displays, the **Layout** choice sits at the top right, directly next to the exit button. It decides which layout this display shows. **Default** is the layout without a name of its own. It has nothing to do with the person next to it. If the new layout shows more than the current one, for example normal instead of discreet, the display asks for the wall PIN if one is set. Turn the choice off under **For All Displays → Switch between the displays**.

**Screensaver:** Under **Idle and Night**, choose photos, a video from HA media, a camera, a sandboxed HTTPS website or only the clock. Cameras use the native HA player when loaded, or a local MJPEG stream, with still-image fallback on errors or reduced motion. You set the picture size, the fit, one of nine positions for the details and what is shown there as well, for every display on its own. External sites must permit framing; a blank frame can always be dismissed by tapping.

**Your Own Buttons:** Under **Content → Your Own Buttons**, add up to eight named buttons for public household information, emergency contacts, babysitter notes, HTTPS links, an existing HA `image.*` guest Wi-Fi QR image, a locally generated QR code or a protected note. With an active child lock, external links are view-only. Settings are never shown on the wall surface itself.

**Protected content:** Set a wall PIN, then add a Protected note or Generate guest Wi-Fi QR code button under **Content → Your Own Buttons** and save the general settings. Reopen the button configuration and, as an HA administrator, enter the protected text or network name and password separately. Existing secrets are never loaded back into the settings form. Revealing the content on the wall requires the PIN; protected notes also require an HA administrator account. Content is hidden after 60 seconds, on dismissal or leaving the mode. QR codes are generated locally without an external QR service. Credentials and private text are kept in local HA storage, excluded from ordinary Alltagshub projections and household exports, and must be re-entered after restoring a household export. Home Assistant system backups may contain local storage. The PIN is not a substitute for HA account permissions. Public buttons and button titles remain visible; do not put secrets there.

**Who may see what?** Under **Lock** you choose **Everything Visible**, **Appointments as times only** or **Only After the Wall PIN**. Appointments as times only shows calendar times and colored markers; event titles are omitted server-side from the wall calendar response. Only after the wall PIN starts with the display locked. Lock manually or allow the configured 1–30 minute session to expire; hiding the browser tab locks it again. The HA account and permissions remain unchanged. This display privacy is not additional encryption or restriction of the underlying HA account data.

**Personal sign-in:** As an administrator, set a separate PIN of 4 to 8 digits for each household member under **For All Displays → Personal PINs**. Then switch on **Personal sign-in** under **Lock** of the display. At the display choose a person and enter the PIN. The session is time limited; sign out to end it. Wall task actions record household member, HA account, task and timestamp in a local audit. Administrators can view the last 100 actions in settings. PINs and audit are excluded from ordinary Alltagshub exports. A person's PIN never grants additional HA permissions.

**Quick switch between people:** For a shared wall tablet with one account such as "Family", also turn on **Switch without a PIN if somebody has none**. The switch sits immediately to the left of the exit button. Tap it to open the picker, tap a profile to switch right away. People with a personal PIN still enter it, for example the adults, so children cannot pose as someone else. If the active person completes a task assigned to someone else, statistics, Hubits and rewards count for them. The wall display and the statistics history show "Done by …". The original assignee stays visible. If someone ticks off another person's task on their own phone, for example a parent for their child, credit stays with the assigned person as before.

![Switch profiles next to the exit button](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-wall-switch.png)

**Old and slow tablets:** Alltagshub draws only what is visible on the wall display and measures how long a page takes. If a device is clearly slow, motion and blur are switched off there. Choose it yourself under **Device Settings → Effects**: Automatic, All or **Calm and fast**. The choice and the measurement stay in this browser.

**E-ink displays:** Turn on **For e-ink displays** under **Appearance**. Everything appears in pure black on white, without shadows, colours and motion, so the picture does not ghost.

**Appearance:** For every display, configure high contrast, e-ink, shapes and patterns, font, text scale up to 160%, larger touch targets, reduced motion, background and card opacity. E-ink and high contrast force opaque cards. E-ink/reduced motion suppress video, external animated content and animations, with still images for cameras.

**Typing without a keyboard:** If no keyboard appears when you tap, for example on a Raspberry Pi, Alltagshub brings its own. Open the display, then **Typing**, and choose **Alltagshub Keyboard**. **Try Typing** shows at once whether it fits. On the display, tap the add button at the bottom and write for example "milk and bread" or "dentist tomorrow at 3 pm". Then choose shopping list, appointment or task. PINs and login details keep their own fields. If the display changes or locks, unfinished text is gone.

![Writing on the wall display with the Alltagshub keyboard](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-wall-typing.png)

**Small and upright displays:** If not everything fits on the screen, what matters today stands first. The arrow at the bottom leads to the end step by step. Clock and date follow the time zone of Home Assistant, even if the tablet is set differently.

**Child Lock:** Set a PIN of 4 to 8 digits under **For All Displays → Child Lock**. Leaving the wall display then asks for the PIN. Home Assistant checks it; only a salted hash is stored, and after five wrong tries the tablet waits one minute. The PIN keeps children in the wall view. It is not an access control: what the tablet account may change is decided by its Home Assistant account and its Alltagshub role. Leaving the wall display always checks the lock status again. If Home Assistant is unavailable, the wall display stays active; select **Try Again** after reconnecting. Account or access-session changes clear the wall display, PIN entry and cached calendar and photo data. Delayed responses from a previous session or media selection are discarded. Enter PIN digits using the keyboard, use Backspace to remove a digit, or Escape to cancel the PIN dialog without leaving wall mode. The browser may first use Escape to exit native fullscreen; wall mode and the PIN lock remain active. Tab stays in the active view. The screensaver can also be dismissed using the keyboard.

**Recommended account:** Give the tablet its own non-admin Home Assistant account. Under **Users & access**, role **Member** with “may change other people's tasks” lets everyone tick off their chores on the wall. Role **Kiosk** or **Display** shows the view without ticking off.

### Display in a Room

A small tablet by the bed becomes a display for one person. Set it up under **Settings → Wall Display → New Display → By the Bed**, separately for every person.

- **For children:** A calm clock with colours shows when it is still night, when morning is near and when they may get up. You set the times for weekdays and for weekends and holidays, and bedtime can be announced beforehand. In the evening it shows what is still to do before bed.
- **For grandparents:** Clock, date, today's appointments, tasks and medicines in very large type, with one big button each.
- **Call for Help:** The buttons **Can you come, please?** and **I need help** send a notification to the phones you choose. You see on the display who answers. This does not replace emergency services or a personal alarm.
- **Real buttons:** Under **For All Displays → Call for Help: bell and buttons** you connect a button from Home Assistant for each person, for example a wireless button by the bed or on the wrist. It calls right away, without asking.
- **Something rings here:** In the same place you choose what should happen in your home when someone calls for help, from a connected household too: a doorbell, a light, a scene or a script.
- **Messages:** If you like, new messages appear in large type, with reply buttons and read aloud. Whoever is in the room can read them.
- **E-ink:** The display also comes in black on white without motion, for e-ink devices.

Then tap **Show QR Code** and scan it with the device on which you signed in to Home Assistant. **Start Here** opens the display on this device.

![Display for a child: getting up](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-room-child.png)

![Display for grandparents with medicines and help button](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-room-care.png)

![Message with reply buttons in the room](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-room-message.png)

## 12. Users and Security

### Optional Child Dashboard

The child views are colourful and playful, with big cards, an emoji per task and a small celebration when everything is done.

An administrator can assign the Child role to a non-admin HA account in **Manage → Users & Devices**, link the account to a household person and choose a presentation: Standard (off), Adventure (approx. ages 4–7), Explorer (approx. ages 8–12), or Teens (approx. ages 13+). Age bands are guidance; no birth date is needed. The child signs in using their own HA account and sees their own tasks today, checklist steps and weekly progress. Stars indicate completed tasks, not a balance. When shopping is enabled, the existing shared shopping list remains optionally expandable. No new permissions to private profiles, finance, direct reward redemption or HA devices. Restrictions apply within Alltagshub, not the rest of Home Assistant.

Under task management → task templates → Children & family routines there are eight editable routine checklists. They are added as unscheduled drafts; an adult adjusts, assigns and explicitly saves them. The personal reward world includes 22 editable ideas for different age groups and shared activities. Basic needs or affection must not depend on points.

**Child shop with parent approval:** Enable progress hub and reward world as well as the child dashboard. Under Users & Devices → child account → Manage child reward world → Load rewards, an unlocked HA administrator can add, edit or explicitly delete offers and approve or reject requests. Age-appropriate suggestions are available. In the child account, My rewards → Load rewards shows available points, own offers and request status. Requests can be withdrawn. Points are debited exactly once from the existing ledger only on explicit approval and sufficient current balance. If an offer changes, a pending request must be rejected and requested again. No real purchases, payments or device actions occur. Requests are local operational household state; they are not included in the standard reward backup and are lost on a full restore. Recorded redemptions retain the existing backup behavior.

**Their own design:** With **🎨 Design** at the top of the child dashboard, children pick a design themselves. Adventure and Explorer offer Colourful, Space, Under the sea, Dinos & Jungle, Magic forest, Clouds & Rainbow and Sports field. Teens choose between Classic, Retro, Night and Nature. In the younger designs a small companion joins the day and a picture grows with every finished task. It never shrinks, and there are no streaks to lose. The choice applies per child on this device.

![Choose a design](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-child-design-picker.png)

![Space design](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-child-design-space.png)

![Dinos & Jungle design](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-child-design-jungle.png)

**Picture routines:** When a child's task has a checklist, the colourful child dashboards show the current step with a large picture and all steps as small pictures below. Done steps get a tick. Pictures come from the step name, for example “Brush teeth” 🪥, “Put on shoes” 👟 or “Pyjamas” 🌙.

**Big pictures:** For children who cannot read yet, the child dashboard shows every task as a big picture. Tapping the picture reads the name aloud if the device has a local voice. It starts switched on in the Adventure style; the **Big pictures** button switches it per device.

**Routine mode:** Tasks with at least two checklist steps get a **Let’s Go** button (Explorer: **Start routine**). It opens a full screen view with one step, a big picture and a **Done!** button. At the end the child reports the task done. With review it goes to the parents as usual.

**Savings jar:** Under **My Pocket Money & Wishes** every wish shows a jar that fills with the current balance. Fulfilled wishes get a 🎉.

### Pocket Money, Wishes and Shared Activities

An unlocked HA administrator can enable “Pocket money & wishes” separately for each child account. The section appears in the child dashboard when linked to a household person. Under Users & Devices → child account → Manage Pocket Money & Wishes, record regular weekly or monthly allowances, cash received and expenses. All amounts use integer euro cents, with no bank connection, transfers or automatic payment. The current period can be recorded once after explicit confirmation; no automatic back payments. Children can add wishes with savings targets and remove open wishes, but cannot change money entries. Adults can mark wishes fulfilled without automatically deducting money. Each savings progress indicator compares with the same balance and reserves no money. Data is local and bound to account and person in the separate access store. A changed person link does not automatically transfer the prior balance. Standard Alltagshub household backups exclude this store; use full HA backups. A household reset does not automatically clear it.

With the family module enabled, explicitly shared goals and activities are available on Today and Family and in the enabled child dashboard. Administrators create goals with a target count, correct shared progress and plan activities with date and type. Only household participants receive this shared view; private profiles are not included. An optional saved public Komoot tour link can be stored for hikes and cycling tours. Only adults can explicitly open it; no automatic API synchronization, live location tracking, access tokens or external lookup. The shared plan also resides in the separate access store and is excluded from standard household backups. No automatic calendar booking.

HA administrators open Settings → General → Access & Wall Display → Users & Devices. Existing active accounts without explicit assignments retain their previous access; HA administrators remain administrators.

**Forget old devices:** Under **Devices & Sessions** every device says when it was last used. **Approve** and **Revoke** change its access, **Forget** takes it off the list completely. Whoever still uses it registers it again. **Forget revoked devices by themselves after 90 days** keeps the list tidy on its own. Approved devices always stay. If all 2,000 places are taken, Alltagshub says so and names the way here.

| Role | Access |
| --- | --- |
| Member | Shared modules; own tasks and optionally other people's tasks. |
| Child | Own tasks for today and shared shopping list. |
| Guest | Time-limited access to shared shopping list. |
| Kiosk | Read today's tasks; edit shared shopping list. |
| Display | Read today's tasks only. |
| Blocked | No household access. |

For managed accounts, set a personal password, save a role with device requirement, sign into HA on the device and request approval. Once approved, unlock with the personal password. Sessions expire after 15 minutes of inactivity or 12 hours at most. Blocking, password changes or device revocation terminate applicable sessions. Device identifiers are not HA access tokens. Switch HA accounts to switch users.

Optional settings protection is under Password & Security; enter the new password twice. HA administrator rights remain required. Alltagshub roles only protect Alltagshub. Roles and devices are stored separately and survive household ZIP restoration and household resets; use native HA backups as well.

## 13. Home Assistant, Lovelace and Automations

After selecting a HA entity in task planning, **Capture Previous State** and **Capture New State** copy the currently observed state into the draft. Observe a successful device operation yourself, use two distinct valid states and explicitly save. Replacing an existing value requires confirmation. No device is controlled and state capture is not proof of successful execution.

Under Tasks → Edit → **Automatic Completion**, expandable examples explain safe device links. A robot vacuum must reliably confirm successful cleaning and a washing machine must confirm program completion; docking or a drop in power alone is insufficient. Choose actual entities and states manually and test before saving. This link itself controls no devices.

Under Devices & services → Alltagshub, find native sensors for tasks, shopping, pantry, maintenance and meals. The recipe title sensor is disabled by default for privacy. Use entities in your own HA dashboards and automations. Reminders and automatic task completion require explicit configuration.

### Devices Create Tasks

The washing machine is done, and "Hang up the laundry" is on the list of someone who is at home. You need no automation and no YAML.

1. Open **Settings → General → Household → Devices, Lights & Voice** and tap **Connect a Device**.
2. Choose washing machine, dryer, dishwasher or another device. Alltagshub suggests a matching sensor from Home Assistant.
3. Choose when it is done. For a status sensor that is a state such as "finished". For a power meter it is a value, for example below 5 watts for 3 minutes. The value has to be above it first, so only a real run counts.
4. Choose what is to do and who does it: whoever is home, shared fairly or always the same person.

![Connect a washing machine](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-device-task.png)

- **Whoever is home** uses the people from Home Assistant that you linked under Members. If nobody is there, the task waits and the first person to come home gets it.
- Only one task of a kind is open at a time. Without **Several times a day as well** there is at most one per day.
- During household vacations no tasks are created. The device itself is never switched.
- You can change the same options in the task editor under **Intelligent Task Assignment**.

### Celebrate with Lights and a Voice

Under **Settings → General → Household → Devices, Lights & Voice** switch on **Celebrate achievements**. Choose lamps, a colour, a voice and speakers, and when to celebrate: all tasks of the day are done, someone has finished everything, a reward is redeemed or there is a new level. The last one appears once progress events for Home Assistant are switched on. After a few seconds the lamps are exactly as before.

![Settings for celebrations](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-celebrations.png)

Celebrations are off at first and only run between the times you set, 8 am to 8 pm by default. Names are only spoken if you allow it. Some voices use a service on the internet, and the sentence is sent there. With a local voice such as Piper it stays at home. **Try It Now** plays the celebration once.

### Lists, Calendars, Actions and Events

Alltagshub provides four native entities. Switch them off under **Settings → Integrations → Alltagshub in Home Assistant**.

| Entity | What it does |
|---|---|
| `todo.alltagshub_einkaufsliste` | The shared shopping list. Adding, checking, renaming and deleting works directly in Alltagshub. “Milk (2 litres)” becomes item and quantity. |
| `todo.alltagshub_aufgaben` | All tasks of this week with due date and person. You can add new ones, tick them off and move them to another day of this week. |
| `calendar.alltagshub_haushaltsplan` | Scheduled tasks as all-day events (“Vacuuming · Alex”). |
| `calendar.alltagshub_essensplan` | Planned meals (“Dinner: Soup”). |
| `calendar.alltagshub_reisen` | Your trips with their destination. Appears with the first trip. |
| `todo.alltagshub_packliste` | The packing list of the next trip, without private entries. You can add and tick off here, too. |
| `sensor.alltagshub_tage_bis_reise`, `sensor.alltagshub_packliste_offen` | Days until the next trip and number of open things. |

**Dashboards:** For wall tablets and dashboards use Home Assistant's built-in cards, such as the to-do list card with `todo.alltagshub_einkaufsliste` or the calendar card with both calendars.

**Voice (Assist):** Give the shopping list an alias such as “shopping list” in the entity settings and expose it to Assist. Built-in sentences like “Add milk to the shopping list” then work. The task list works the same way: with the alias “Tasks” you can say “Add take out the trash to the tasks list”. Questions such as “What's for dinner today?” work without setup, see [Voice questions with Assist](#voice-questions-with-assist).

**Adding tasks from Home Assistant:** Whatever you add to `todo.alltagshub_aufgaben`, on a dashboard, by voice or through an AI agent, becomes a one-time task in Alltagshub.

- Without a date it is due today. A task for a later week shows up in the list once that week begins, and in Alltagshub right away.
- It is shared out fairly like any other task and gets 15 minutes. For a certain person, another duration or a repeat, use the action `add_task`.
- The same open task is not added twice.
- Names, repeats and deleting stay in Alltagshub, so nothing gets lost by accident.
- Restricted accounts, such as those of children, cannot add or move tasks here while signed in. Voice does not tell Alltagshub who is speaking. If only some people should add tasks by voice, do not expose the list to Assist.

**Actions for automations:**

```yaml
action: haushalt_planer.complete_task
data:
  task: Take out the trash   # name as in Alltagshub
  person: Alex               # optional
```

`complete_task` completes the matching open task of this week, today first, and returns task, person and date. `haushalt_planer.add_shopping_item` with `name` and optional `quantity` adds an item. Typical uses: an NFC tag on the bin, a button at the door or “robot vacuum finished” as a trigger.

`add_task` creates a task, for example when the vacuum's water tank is empty:

```yaml
action: haushalt_planer.add_task
data:
  name: Refill the water tank
  person: Alex               # optional, shared fairly without it
  minutes: 5                 # optional
  skip_if_open: true         # nothing happens while it is still open
```

`add_recipe` saves a recipe from a public web page (`url`) or from `title`, `ingredients` and `instructions`. With `url`, your Home Assistant fetches that page once. The same address is never saved twice. `plan_meal` adds a dish to the meal plan with `title` and optional `date`, `slot` and `servings`. A recipe of the same name is linked. All fields are described in Home Assistant under **Developer tools → Actions**.

`log_pet` records something for a pet:

```yaml
action: haushalt_planer.log_pet
data:
  pet: Luna        # name as in Alltagshub
  kind: walk       # food, walk, medicine or other
  person: Alex     # optional
```

Every pet also has entities of its own, for example `button.alltagshub_luna_fed`, `button.alltagshub_luna_walked`, `sensor.alltagshub_luna_last_fed`, `sensor.alltagshub_luna_last_walk` and `binary_sensor.alltagshub_luna_on_lead`. Use them, for example, for an announcement “Luna has not been out for eight hours”.

`add_packing_item` puts something on the packing list of the next trip with `name`, optionally with `person` and `trip`. `log_reading` writes a reading into a diary, also `glucose` with `unit` instead of blood pressure:

```yaml
action: haushalt_planer.log_reading
data:
  person: Alex
  systolic: 128
  diastolic: 82
  pulse: 66        # optional
```

People who are signed in can only write into diaries they may see. If you switch on the event under **Set Up → When a Value Is Off**, Alltagshub sends `alltagshub_reading_warning` with `person`, `kind` (glucose, blood_pressure, pulse) and `level`, never with the value.

**Events as triggers:** `haushalt_planer_task_completed` (data: `task`, `person`, `date`, `source`: app, todo, action or device) and `haushalt_planer_shopping_item_added` (`name`, `quantity`, `source`). Notes and private areas are never included. `haushalt_planer_pet_logged` (`pet`, `kind`, `person`, `time`, `source`) fires with every entry for a pet. `alltagshub_help_requested` (`person`, and for a call from a connected household also `household` and `connected`) fires when somebody calls for help. `alltagshub_reward_granted` (`person`, `reward`, `points`, `entity_id`, `minutes`, `until`) tells your automations who redeemed what. It is off at first, because every automation can read these names. Switch it on under **Settings → General → Household → Devices, Lights & Voice → For Your Own Automations**.

Native entities still follow Home Assistant permissions. Direct user calls to these actions also require an active Alltagshub account with unrestricted shared access and no personal session requirement. Restricted accounts and password-protected households must use the authorized panel. Home Assistant automations without a user context continue to work.

### Voice Questions with Assist

Alltagshub teaches the built-in Assist agent a few sentences, with no setup and no automation. They work in German, English, French, Dutch, Polish, Danish, Spanish, Italian and Swedish, on voice satellites, in the Companion App and in the Assist dialog.

| Ask | Answer |
|---|---|
| “What's for dinner today?” · “What are we eating today?” | Today's planned meals |
| “What chores are left today?” | Open tasks of today with person |
| “What does Mia have to do today?” | Open tasks of that person |
| “What's on the shopping list?” | Up to ten open items |
| “Take out the trash is done” · “Mark vacuuming as done” | Ticks off the matching open task of this week, today first |

German examples: „Was gibt es heute zu essen?“, „Was muss Mia heute machen?“, „Was steht auf der Einkaufsliste?“, „Müll rausbringen ist erledigt“. Ticking off by voice fires `haushalt_planer_task_completed` with `source: voice`. With an AI conversation agent (OpenAI, Anthropic, Google), expose the Alltagshub to-do lists and calendars to Assist; the agent can then answer free questions as well.

### Dictation

The shopping list, tasks, to-dos, meals and events have a microphone in the field. Tap it and speak, for example "milk and bread". You see the recognised text first and can change it. Several items are recognised one by one, and a new event also takes the day and time, as in "dentist tomorrow at 3 pm". Nothing is saved until you confirm it.

![Dictating a shopping item](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-dictation.png)

The wall display has a microphone, too, as long as entries are allowed there. After speaking you choose whether it becomes an item, a task or an event.

![Dictating on the wall display](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-dictation-wall.png)

Two things are needed for the microphone to appear:

1. Home Assistant has an assistant with speech recognition under **Settings → Voice assistants**.
2. You open Home Assistant at a secure address that starts with `https://`. Only then does the browser allow the microphone.

Your recording goes to the speech recognition you chose in Home Assistant. If it runs at home, it stays there. If it uses a service on the internet, the recording goes to that service. Alltagshub does not store recordings.

### Automation Recipes

**Recipes in the app:** Under Settings → Integrations → Automation recipes, pick a recipe (NFC tag, washing machine, robot vacuum, button), the trigger and the task. Alltagshub shows the trigger, the effect and how to undo it, and builds the YAML to copy. In Home Assistant, paste it under Settings → Automations → new → Edit in YAML. Alltagshub creates nothing itself.

Ready to paste into **Settings → Automations → New → Edit in YAML**. Replace entities such as `vacuum.robby` or `person.alex` with your own.

**NFC tag on the bin:** tap it and “Take out the trash” is done.

```yaml
triggers:
  - trigger: tag
    tag_id: trash_bin
actions:
  - action: haushalt_planer.complete_task
    data:
      task: Take out the trash
```

**Robot vacuum finished:** a successful run checks off “Vacuuming”.

```yaml
triggers:
  - trigger: state
    entity_id: vacuum.robby
    from: returning
    to: docked
actions:
  - action: haushalt_planer.complete_task
    data:
      task: Vacuuming
```

**Praise for the kids:** a message when Mia completes a task.

```yaml
triggers:
  - trigger: event
    event_type: haushalt_planer_task_completed
    event_data:
      person: Mia
actions:
  - action: notify.mobile_app_mias_tablet
    data:
      message: "Great, {{ trigger.event.data.task }} is done!"
```

**Shopping list on the way home:** a reminder when leaving work and the list is not empty. The list's state is the number of open items.

```yaml
triggers:
  - trigger: zone
    entity_id: person.alex
    zone: zone.work
    event: leave
conditions:
  - condition: numeric_state
    entity_id: todo.alltagshub_einkaufsliste
    above: 0
actions:
  - action: notify.mobile_app_alex
    data:
      message: "{{ states('todo.alltagshub_einkaufsliste') }} items on the shopping list"
```

### Dashboard Cards

1. Add the JavaScript module `/haushalt_planer_static/overview-card.js` once under **Settings → Dashboards → Resources**. If already registered, update the existing URL and reload the page.
2. Open your dashboard, for example Fluvy. Choose **Edit → Add card** and search for **Alltagshub**.
3. Pick a card, title, row limit, compact layout and link. Select calendar sources, a specific shopping list or a time range where applicable.

The cards refresh on opening and every minute. Use the link to edit items in Alltagshub. My tasks requires a unique linked person. The calendar uses your saved selection or up to 20 HA calendars selected in the editor. Family progress counts weekly chores. Family overview shows absences and open work without private profile information. The timetable card shows one day or the whole week, for one person or for everybody. It only shows timetables that the signed-in account may see, and never grades. Restricted, locked and additional personal sign-in accounts cannot load card data.

| Card | Type |
|---|---|
| My tasks | `custom:alltagshub-tasks-card` |
| Family calendar | `custom:alltagshub-calendar-card` |
| Meal plan | `custom:alltagshub-meals-card` |
| Shopping list | `custom:alltagshub-shopping-card` |
| Family progress | `custom:alltagshub-progress-card` |
| Pantry | `custom:alltagshub-pantry-card` |
| Maintenance | `custom:alltagshub-maintenance-card` |
| Family overview | `custom:alltagshub-family-card` |
| Timetable | `custom:alltagshub-timetable-card` |

![Dashboard cards](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-dashboard-cards.png)

The original sensor card remains available as a manual card.

```yaml
type: custom:alltagshub-overview-card
view: tasks
# Optional: entity: sensor.<your_entity>
# Optional: title: Tasks
```

Alternatives: `shopping` or `calendar` (date of the next planned meal, not external appointments). Check the actual sensor entity ID in HA. The read-only card uses existing HA sensor permissions.

System Diagnostics & History under Settings → Integrations → Help: connection status, backend/frontend version, and up to 300 shared writes over 30 days. Only unchanged shopping status actions can be undone. Only local shopping additions and check-offs are queued. After the existing live subscription reconnects, the connection indicator returns to live and shared data refreshes as soon as no active draft, dialog or protected view blocks the refresh.

## 14. Backup and Troubleshooting

**Diagnostics and repairs:** Settings → Devices & services → Alltagshub → Download diagnostics gives counts, version and module status without names, notes or private entries. If a setting points to an entity HA no longer has (AI provider, waste calendar, device of a task), Settings → Repairs shows a note with the next step. It disappears by itself once things match again.

The Today overview uses the linked HA person or the accessible household when no person is linked. Quick actions open existing editors without automatically saving. Recipe categories filter the entire library; the cooking timer uses an absolute deadline, survives step changes, and stops when leaving cooking mode. Background notifications are not guaranteed. Family profile cards only show accessible profiles. The wall-tablet overview respects HA roles. Offline mode warns about potentially stale data and only queues local shopping additions and check-offs.

Settings → General → Data & Security → Backup & Restore: choose scope and export ZIP. Full household backup includes shared inventory and reminders. Back up private areas separately. Household ZIP, ordinary JSON and CSV are unencrypted. Choose **Encrypted Backup** in an owned family or finance profile, enter a separate password of at least 12 characters twice and save the file. Encryption is local in a secure browser context (HTTPS), using AES-256-GCM and PBKDF2-SHA-256 (600,000 iterations); the password is not stored and cannot be recovered. To restore, choose the encrypted JSON file under **Import Private Backup**, enter the password and explicitly confirm import. Legacy unencrypted JSON files remain supported. This protects the exported file, not the Home Assistant database or CSV exports. Maximum 8 MiB decrypted JSON. Use native HA backups as well. Restoration may change data; first export current data and create a native HA backup. After restoring, reminders and automatic restocking of the shopping list stay off. A note tells you so, and you switch them on again once everything is right.

| Problem | Solution |
| --- | --- |
| Old interface after update | Restart HA, reload the view, compare backend/frontend versions in diagnostics. |
| "Alltagshub is still starting" | Home Assistant is still loading. The page opens by itself after a moment. |
| "Alltagshub cannot open right now" | Your data is safe. Tap **Try Again** or restart Home Assistant. Administrators find the reason under **Open logs**, and **Technical Reason** shows the short text for a bug report. |
| Missing module | Check enabled modules and role permissions. |
| Empty calendar | Check read permission, availability, selected week and calendar source; load events. |
| Tablet does not stay awake | Enable tablet/kiosk mode; check browser support and tab visibility. |
| Incomplete Mela import | Review import report, file size, recipe count and image limits. |
| Missing reminder | Check date/time, HA timezone and tablet hints or HA notification settings. |
| Access denied | Verify HA account, role, device approval and session; contact administrator. |

Report bugs and suggestions in [GitHub Issues](https://github.com/checkner89/alltagshub/issues) with version, device, browser and anonymized screenshots. Without a GitHub account you can write to [info@alltagshub.app](mailto:info@alltagshub.app) instead. Do not publish passwords, tokens, private data or complete backups.

### Setup Presets
The setup assistant only enables the modules that follow from your answers. You see all of them in the overview before anything is saved. AI, private finances and notifications are never activated automatically.

**AI interface:** The assistant refers to the selected AI Task entity as the AI provider. Contextual input hints are examples only, are not inserted into the input, and are never sent to a provider automatically.

**AI prompt templates:** Two generic prompts per supported AI mode populate only an empty text field. They contain no household data. Your own text remains intact; each request still requires explicit confirmation.

**No connection for a moment:** When the phone wakes up or changes networks, Alltagshub tries again by itself. Only if the connection stays away does it say "No connection to Home Assistant. You see the last known state." Once it is back, the note disappears and everything is up to date. If you tap something that has to be saved while there is no connection, Alltagshub tells you that it was not sent.

**Calendars and connectivity interruptions:** Weekly and family calendars suppress requests when offline connectivity is detected. Previously loaded, still authorized events remain visible while refreshing. When automatic refresh is enabled, reconnection triggers a read on the next eligible refresh cycle; manual mode remains manual. Profile, account, week, source or permission changes discard the affected cache. Event content is not persisted. In family profiles, filter already loaded upcoming calendar events by source and title. Searches are not stored and are discarded on profile or account changes. **Copy as Draft** requires current, authorized event data and edit permission. The action is disabled when offline or refreshing.

**Cross-device interaction:** The More sheet retains focus on an available item when rerendered. Screen wake lock is retried after an interrupted request if the view is visible and the feature is enabled; browser support remains required. Kitchen shortcuts link shopping, pantry, meal plan and recipes when enabled, without automatic stock or list writes and without bypassing active drafts. Known offline connections refuse new requests; review and retry unsent changes after reconnection.

### Settings

**Find things faster:** Type a word into the search field at the top, for example holidays, PIN or background. Tap a result to open the right place, which is highlighted for a moment. One sentence below each group tells you what is inside.

![Search the settings](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-settings-search.png)

Rarely used options are folded: **Progress & Hubits** starts with the mode and the switches, followed by levels, counting and bonus. Barcodes, receipts, recalls and weather are together under **Product Data & Warnings**.

In Settings → General → Household → Modules & Time Tracking, the modules are sorted into groups, for example **Kitchen & Shopping** or **Health**. Every row has a symbol, a name and one sentence on what the area is for. Next to each heading you see how many areas of the group are switched on. Select the external meal calendar in the separate row below. Rooms and notifications are displayed side by side and stacked on narrow devices. Edit room names, HA links and notification settings directly; changes are saved with settings. Backup uses a styled native file picker. Password status shows On (green) or Off (red); password changes are still saved separately and require matching entries. Find system diagnostics in the reorganized integration section.

![Active modules](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-settings-modules.png)

![Room cards](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-settings-rooms.png)

![Notification cards](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-settings-notifications.png)

![Password protection](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-settings-security.png)

![File picker](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-settings-backup.png)

![Integration](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-settings-integration.png)

**Integrations:** Every connection has its own row, sorted by Home Assistant, artificial intelligence, vehicles, recipes and pantry. Beside it or below it you see whether it is set up. Tap a row to open it. What is set up on another page is listed under **Set Up Elsewhere**.

![All integrations at a glance](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-integrations.png)

![Modules on mobile](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-settings-modules-mobile.png)

### Today Overview on Desktop and Tablet

The personal Today overview uses separate content cards from 680 CSS pixels of available card width. Tasks receive more space on wide views; appointments, shopping and planned meals appear in separate cards. Suggestions appear in the "Good to Know" strip above the cards. The grid follows content width, not viewport width, accounting for the HA sidebar. Narrow views retain the single-column layout. Calendar preview stays opt-in and access permissions are unchanged.

![Today overview · desktop](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-today-overview-desktop.png)

![Today overview · tablet](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-today-overview-tablet.png)

![Today overview · mobile](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-today-overview-mobile.png)

### Shopping and Pantry

Choose a list and select **Shop** for the focused check-off mode; **Plan** returns to the normal view. Add individual items or paste multiple lines without AI. The separate AI assistant explains its purpose and proposes reviewable items from your text after explicit consent. Management and AI tools are hidden in focused mode. Pantry shows item, quantity, unit and category directly; **Advanced options** groups stock rules, shopping destination, automatic list replenishment, storage and notes. Reorder threshold determines when to buy more, warning threshold when to warn, target stock the desired quantity. Stock history is expandable. Wide views use side-by-side areas; narrow views stack them. Update stock manually after shopping if needed; completed items are not transferred automatically.

![shopping-desktop](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-shopping-desktop.png)

![shopping-mobile](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-shopping-mobile.png)

![pantry-desktop](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-pantry-desktop.png)

![pantry-mobile](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-pantry-mobile.png)

### Today – Compact Overview

From 680 CSS pixels of content width, tasks and directly visible quick actions sit on the left; appointments, planned meals and shopping sit on the right. Relevant suggestions appear above in the "Good to Know" strip; a single suggestion uses the full width. Columns have independent heights. Narrow devices retain a single column and expandable quick actions, now directly after tasks. Calendar preview stays opt-in; no additional automatic data reads.

### Recipes, Meal Plan and AI Settings

Recipe details align the back button and action menu with the content width. On wide content areas, image and title, as well as ingredients and instructions, appear side by side. Cooking mode and serving calculations remain unchanged. The meal plan prioritizes the week, with ingredient check, weekly templates and AI help alongside it on wide views and below it on narrow views. AI help explains its purpose and stays optional. Manage → Integrations opens a distinct view with AI configuration and HA integration; Manage → Settings opens household and system settings. Both use the same settings draft and permission and password checks.

![recipe-detail-desktop](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-recipe-detail-desktop.png)

![meal-plan-desktop](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-meal-plan-desktop.png)

![meal-plan-mobile](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-meal-plan-mobile.png)

![settings-ai-desktop](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-settings-ai-desktop.png)

### Personalized Meal Planning

In Settings → People → Food preferences, record ingredient exclusions, dislikes, favourites and dietary style with each person's consent. Data stays in household storage (and full administrator backups); only unlocked admin views receive it. The AI assistant lets you select people and copy consolidated ingredient rules into editable text. Only after explicit send confirmation does the chosen provider receive that text; exclusions can still reveal health information. Search the local recipe library first and choose an existing recipe. New generated suggestions include original servings, ingredients, instructions, description, estimated times and categories. Adopt a suggestion as a meal draft, review ingredients, set date, servings and optional diners. Save Recipe & Meal and confirm: both records are committed together, an identical recipe is reused, and the meal is linked. AI-generated recipes are not researched sources and do not guarantee allergen safety. The existing weekly ingredient report compares linked recipe quantities against stock. Unclear ingredients require manual review; add missing items to shopping only on command. Suggestions are adopted individually; there is no automatic full-week adoption yet.

![meal-editor-desktop](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-meal-editor-desktop.png)

![meal-editor-mobile](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-meal-editor-mobile.png)

![food-profiles](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-food-profiles.png)

### Visual Meal Planning

Today displays local recipe thumbnails, times (if available) and planned servings. A single dish has a large preview; multiple dishes use compact cards. Open the recipe or cooking mode directly. The weekly plan shows small local previews. The daily ingredient check only reports unambiguous amounts; verify manual quantities and units. Weekly comparison remains separate. For an optional AI recipe illustration in the recipe editor, an administrator configures an image-capable AI Task in HA, selects the provider and consents to sending the dish title. Provider fees may apply; this is an illustration, not a photo of the actual dish. Adopt and save explicitly to change the recipe. HA may also keep a copy in its media directory. No automatic external image requests.

### Household Members and Family Organization

**Household Members** are people used for shared chore scheduling, availability, weekly budgets, absences and food preferences. Settings show each member in a separate card. **Family Organization** contains separate private or explicitly shared profiles for babies, children and school, adults, relatives, shared family tasks or personal tasks. A family profile does not automatically create a household member. **Inventory** tracks devices, furniture, warranties and maintenance; reset the search when nothing matches. Existing data and permissions remain unchanged.

**Family Noticeboard:** Open the shared family plan under Family. An unlocked administrator can create, edit, pin or remove a notice, optionally enter an inclusive expiry date and explicitly enable visibility on child dashboards (off by default). Do not enter private profile information. Children can only read notices shared with them. On an unfinished routine, **Undo Step** unchecks the last checked step in checklist order; completing the entire task remains a separate action.

**Shared family rewards:** In the shared family plan, an unlocked administrator creates a goal with target value, unit (count, minutes or goal points) and an optional shared reward, e.g. a game night. Record progress in steps of one or enter the exact total. After the target is reached, explicitly confirm that the family has received its reward. Confirmation is one-time and closes progress editing. Goal points are manually recorded progress, not spendable personal reward points; personal earnings and balances remain unchanged. Children can see shared goals but cannot edit or confirm them.

**Individual task points:** In an administrator's task planning editor, enable challenges and set Points per task: -1 uses the original effort-based formula (one point per started five minutes), 0 awards no points, and 1–1000 sets an explicit value. Completed occurrences retain their old value; current and future open occurrences follow normal planning rules. Device-only tasks without human effort remain unscored. Existing personal reward redemption and archival behavior remains in use.

**School calendar adapter:** If your school offers an ICS feed or CalDAV, configure [Remote Calendar](https://www.home-assistant.io/integrations/remote_calendar/) or [CalDAV](https://www.home-assistant.io/integrations/caldav/) in Home Assistant. In the child profile, open Calendar events → Connect calendars, choose the authorized entity and refresh. Copy as homework opens an editable draft with the event start as the proposed deadline; review and save explicitly. No direct school credentials, automatic sync or access without HA permissions. The school must support the relevant export or integration.

**Smartwatch:** In the HA entity registry find the Alltagshub tasks today (open) and tasks completed today sensors. In [Apple Watch complications](https://companion.home-assistant.io/docs/apple-watch/complications/), an HA administrator can create a template using the actual entity ID, for example `{{ states('sensor.REPLACE_WITH_ENTITY_ID') }}`. In [Wear OS](https://companion.home-assistant.io/docs/wear-os/), select the desired sensor for an entity-state complication. Watch updates depend on the OS and connectivity; these are household-wide counts, not private or per-child records. No separate watch app or write permission is granted. Do not expose private entities on a shared watch.

![Shared family reward – fictional fixture](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-family-goal-reward.png)

**Homework and availability:** In a school-age child profile, open Homework & Study Plan. Enter a due date, optional study day no later than the due date and estimated study minutes (0–480). Open homework is sorted by study day or due date; check off or edit from the plan. Today’s planned minutes only count unfinished assignments explicitly scheduled today. These records remain in the private profile, not the child dashboard. Open Other shared family profiles → Show authorized profiles for seven days of recorded appointment counts and absences. Personal profiles are excluded. No entry means availability is unknown; holiday pauses are not reconciled in the availability summary.

**Read aloud and ask for help:** On the child dashboard, select Read aloud on an open task to hear its title and next routine step; **Stop Reading** only appears while something is read aloud and ends playback. Only matching local voices are used; if none is installed, text remains available. In Users & Devices, an administrator can enable Allow help requests for a linked child account using an age-specific dashboard and enabled Family module. The child checks help status and sends or withdraws a request. An unlocked administrator opens Users & Devices, loads requests and acknowledges them. Refresh to see the status. No push notification or emergency service is provided; seek an adult directly if help is urgent.

![Child help – fictional fixture](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-child-help.png)

![Family noticeboard – fictional fixture](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-family-noticeboard.png)

Backups with invalid schema versions, duplicate JSON keys or unsupported numeric values are rejected before restore. Use an unmodified Alltagshub backup; existing data is not changed by a failed preview.

When using a keyboard, phone shortcut focus survives refresh. If a module is disabled, focus falls back to More.

### Pantry-Based Recipe Suggestions

Open a meal, choose servings, then select **Suggest Recipes from Pantry** in the recipe library picker. Counts refer to matched ingredient entries, not guaranteed availability. Review uncertain ingredients and allergens yourself. Selecting a recipe only updates the draft; use Save to persist it.

### Suggest Week from Your Own Recipes

You find the suggestions as the **My Recipes** source in the **Suggest Week** card. In Meal plan, choose lunch or dinner and servings under **Suggest Week**. The preview skips occupied slots, past dates and loaded external calendar dates. Known upcoming meal requirements are deducted from pantry stock in the calculation. Suggestions use distinct recipes and may leave days empty. Open, review and save each proposal individually; recalculate after saving. No actual stock reservation occurs. Unknown ingredients or external meals may make requirements incomplete; review allergens yourself.

### Intelligent Household

Optionally select existing food profiles in the meal plan (unlocked administrator session). Local matching filters detected exclusion terms and considers preferences; no allergy or dietary-style guarantee. The weekly draft displays estimated shortfalls. Save individual meals and then confirm shopping in the ingredient check. AI recipes can be assigned to free slots after explicit consent. In the calendar, **Task focus** offers administrators prioritized tasks, workload and proposed reassignments. Confirm every change individually. Optional device review reads only permitted states of already linked entities; it neither controls devices nor marks tasks complete.

### Family Progress and Phone Rotation

The phone navigation remains available in portrait and landscape. Recipe filters, search text and drafts are intended to survive rotation. **My week & shared goals** on Home and Family shows progress for your linked household tasks, your own reward points if enabled, and aggregated shared goals. Child view displays only its own task progress. Shared appointments are loaded on demand through a minimal server-side agenda; personal profiles, notes and grades are excluded. Existing sharing permissions remain authoritative. Physical-device acceptance remains open.

### Android Connect (Test Build)

The separate Android test app opens your existing Alltagshub in a browser tab. You sign in there, not in the app. You can start 19 areas directly and your usual permissions apply.

**Open device tools** reads barcodes and QR codes, takes shared text as a draft and sets simple reminders. Drafts stay on the device and are never sent automatically. Saving them encrypted needs a secure screen lock. Installation and privacy: [test app guide](../android-connect/README.md).

Today’s tasks, events and shopping come first on the home screen. Expand “My week & shared goals” or “Household overview” for details. Warnings expand the overview by default. Screen readers announce the date on meal plan add buttons.

## Intelligent Planning

- **Meal Plan → Suggest Week → My Recipes:** Choose lunch/dinner, servings, days and optional food profiles. Enable meals requiring grocery shopping if desired. Past days, existing meals and loaded external calendar entries remain untouched. Food matching is a text check, not an allergy guarantee.
- **Calendar:** When all selected calendars are current and successfully loaded, an expandable section flags possible overlapping timed appointments. All-day and identical mirrored events are excluded; conflicts do not identify which person is affected.
- **Task focus:** Administrators with unlocked settings can review the before/after workload of suggested reassignments. Explicit confirmation is required.
- **Today:** Review unassigned work and the day with the most known open planned minutes. Optional AI briefing uses the configured HA AI Task provider and sends only the displayed aggregate counts after consent. No names, task/event titles or private notes. Provider charges may apply; suggestions are advisory.
- **Meal Plan:** Preview changes to grocery deficits before saving a newly linked recipe or editing an existing meal. Shopping stays unchanged until separately reconciled.

## Smart Reminders and Automation

- **Notifications → + Reminder:** once, daily, weekly or fortnightly. Completing a due recurring reminder schedules its next occurrence on the original cadence. Missed occurrences do not accumulate. “Tomorrow” postpones the current occurrence without shifting its cadence.
- **Notification centre:** filter by category and load further batches of 30. “Plan Reminder” copies a visible item’s title and date into an editable draft; saving creates an independent reminder. Changes to the original item do not update this copy.
- **Settings → Notifications → Person → Smart household rules:** five opt-in rules at the selected daily delivery time (due shared reminders, warranties ending within 30 days, missing lunch/dinner plan, due unassigned tasks and open shopping items). These rules send counts or notices only, not titles or private notes. Existing separately enabled rules may still send titles. Quiet hours and absences are respected; missed delivery times are not replayed. Push requires a configured Companion App notification service.
- **HA automations:** new entities (suggested IDs; verify actual IDs in HA): `sensor.alltagshub_erinnerungen_bis_heute` (date-based open reminders, including timed reminders later today), `sensor.alltagshub_aufgaben_ohne_zuweisung`, `sensor.alltagshub_garantien_30_tage`, `binary_sensor.alltagshub_essensplan_lucke`. They expose state only; configure automations and their actions separately. HA entity permissions remain independent of Alltagshub roles.
- **Tablet hints:** still require Alltagshub to be open on the device; no new push infrastructure. Android uses the connected HA browser interface.

## Regional Calendars and Household Insights

- **Settings → General → Dates & Reminders → Calendar**: select a region, then switch on school breaks and/or public holidays. The setting applies to the whole household on every device. The calendar tints those days in the date strip, shows them in the day cards and names the next break and holiday when the week has none. Both are independent of the five HA calendars. Only state, holiday type, year and fixed language are sent to [OpenHolidays API](https://www.openholidaysapi.org/) (ODbL 1.0). No personal events, coordinates or account details. Home Assistant requests the current and the next year once per state and type and keeps the result in memory for up to 24 hours. An unavailable source is not proof of no holidays. Local or school-specific discretionary days may be missing; check official local dates. No automatic task or calendar changes. Germany is the initial supported country.
- **Statistics → Household Insights:** current month through today plus three prior months, based on retained task records. Personal views require a linked person; household views require authorization. Planned/actual differences only compare completed tasks with recorded actual time. No measured app time savings, fairness judgement or invisible mental-work score.
- **Shopping Overview:** currently retained open and checked list items by category, not full purchase history or spending.
- **Inventory → Discard:** explicitly record actual disposal separately from consumption and adjustments. Monthly analysis includes only documented records, converts kg/g and l/ml, and keeps pieces and packs separate. The last 1,000 history entries are kept individually. Older consumed and discarded amounts are kept as monthly totals (up to five years) and count in the monthly summary and in backups. Passing a best-before date does not automatically mean spoiled food.
- **Customize Insights:** show/hide workload, kitchen and advice, optionally show a monthly dashboard card. Preferences are per account and browser. Android uses the same connected HA browser UI.

## Family Life

- **Family / Dashboard → Shared Goals & Activities → Load Family Plan:** shared family week with deliberately shared occasions, outings and trips. Shows the next seven days (up to 50 shared items); ongoing trips appear on the current day.
- **Birthdays & Anniversaries:** add an occasion with title, date and type. Recurs annually; 29 February is displayed on 28 February in non-leap years. Private birth dates are never imported automatically.
- **Holidays & Packing Lists:** the page [Trips & Packing Lists](#trips--packing-lists) does more, the simple list here stays. Enter trip start and inclusive end dates. Choose an empty list or a day trip, weekend or holiday template, add custom items, check them off and confirm deletions. Editing trip dates keeps the packing list. Household members can see the shared plan; changes still require an unlocked administrator. Children with opt-in family plan access see shared occasions and trip dates, not packing details, original birth years or Komoot links. No booking or location sharing.
- **Planned Family Activities:** edit future outings, walks and other activities. Komoot links remain limited to public tour URLs; no automatic route search.
- **Family → authorized profile → Lesson / timetable, Regular activity or Holiday childcare:** enter title, start, optional end, school subject if applicable and once/daily/weekly/fortnightly recurrence. Recurrences use HA local time until changed manually; optional school break classification is available below; individual exceptions are not skipped automatically. Enter a date range for extended childcare. Private notes stay in the profile.
- **Family Week:** dedicated seven-day profile calendar with up to 100 occurrences; the upcoming preview remains capped at twelve. The on-demand cross-profile agenda shows up to 40 authorized events from eight non-personal profiles without notes or health data. Private profile backups include the new event types using validated export/import; shared plan data remains in the access store, not the regular household backup.
- Android uses the same connected HA browser interface; no new native sync or store release.

## Automatic School Holiday Status in the Timetable

This section is about lessons in a private family area. For the timetable everybody sees, use the page [School & Uni](#school--uni). New lessons can only be added in the family area when it already has school entries and **School & Uni** is switched off. It can bring the existing lessons along.

1. **Settings → General → Dates & Reminders → Calendar:** select a region and switch on **School Breaks**. The setting applies to the whole household.
2. **Family → authorized child profile → Timetable:** create or edit a lesson and choose “Cancel during school holidays” in the school holiday pause field. Existing lessons are off by default; holiday childcare and other activities are unchanged.
3. **Family Week:** the next seven days are automatically compared with the authorized regional OpenHolidays API source (ODbL 1.0). Confirmed occurrences during school breaks are struck through and explicitly marked cancelled; upcoming events and the authorized cross-profile preview show the same status. Lessons return to their normal display after the break.
4. With no consent, offline connection, provider failure or dates outside the confirmed seven-day interval, the status stays unknown. Only state, calendar type and date range are sent externally; no profile names, lesson subjects or private events. Responses are cached temporarily and not stored permanently.

This is a local read-only planning view, not an automatic cancellation in HA calendars or modification of stored recurrence. A lesson set to “Cancel during school holidays” does not trigger a private reminder on confirmed school-holiday days. Confirmed means the school holidays for the state were loaded once in the calendar since the last restart. Without that data the reminder stays. Holiday childcare and other entries are not affected. School-specific movable days and public holidays not included in school breaks are not detected automatically. The opt-in is preserved in private JSON backups.

## Smart Family & Home

- Timetable: choose Every two weeks (from start) for alternating weeks. Enter individual cancellations as comma-separated dates such as 12.06.2027 or 12/06/2027 (ISO dates like 2027-06-12 still work, impossible days such as 31 February are rejected); the series remains intact. Add replacement appointments as one-off entries.
- Authorized family profile: enter personal vacation/absence with start and end. This private appointment does not automatically alter household task-planning absences. The editor has a **Mark as Away for Task Planning** button: after you confirm, only the date range is added to the household member linked to your account. Title and note stay private.
- Settings → Notifications: for a linked HA person, optionally deliver only when confirmed home. Unknown or unavailable states block delivery, no location history or delayed delivery.
- Settings → Modules & Time Tracking: manually switch on vacation mode to pause household push, then switch it off after returning. Tasks, deadlines, calendars and private reminders remain unchanged. The Today view shows the mode.
- Shared family plan → Holidays & Packing Lists: select Departure & Return or add custom items to packing, departure and return sections. No automatic device action.
- In HA, enable the vacation mode binary sensor in entity settings if desired and use it in your own automations. Disabled by default; no automations created automatically.

### Shopping – Quantity Controls

Item search opens a unified dropdown that scrolls when necessary. Each result shows its name, category and suggested amount. Tap a suggestion or select it with the arrow keys and Enter; Escape closes the list. Adjust quantity with minus/plus, direct numeric input and unit selection. Quantity, category and shopping destination are grouped as primary fields. More details contains the custom category, note and free-text quantity. Selecting the custom unit opens this section directly. Select Add to save the item.

## Drafts, Calendars and Quantities

Save or cancel the open start page draft before navigating to another area. After resizing, the editor identifies the device layout still being edited. Use Retry to reload calendar data after an error. New calendar widgets show the week strip. Existing widgets retain their saved size.

Choose New task when starting a project. An unscheduled task appears under All tasks. The shopping preview names ambiguous ingredients individually for review before adding them. Simple additional amounts in parentheses scale with servings. Explicit per-item amounts such as „each 180 g“ remain unchanged.

## Tasks for Today and Projects

Choose Task for today from Create new or + For today in My tasks. Enter a title and press Enter or Save for today. This creates a one-time task for today with a default duration of 15 minutes. Your linked household member is preselected. Without a unique link, automatic assignment is used.

Choose Date, assignment and more details to open the full task editor. Your title and scheduling remain intact. You can also change the duration there. Create library templates with Task in Create new or through the task library. Without active scheduling they do not appear in the daily plan.

In Projects, search project and task names and use Open, Overdue, Due today, Unscheduled or Completed to narrow the list. Deadline labels and counts use the household date and include only open scheduled tasks with a date. Counts cover the entire project. Sort tasks by Default, Due date, Priority or Name. Due date and Priority put open tasks first. Reset filters also restores the default order. Each card shows progress and initially five matching tasks. Show more reveals five additional tasks at a time; Show fewer collapses the preview to five at any point, even when additional tasks remain hidden. Search and status filters work together and search ignores accents and ß/ss spelling. Show all tasks opens the complete filtered task library. + Task for today and + Task with details carry this project into the new draft. Edit opens an existing task. Existing editing permissions still apply.

![Quick task for today](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-tasks-quick-light.png)

![Projects with search and filters](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-tasks-projects-light.png)

### Quick Tasks for Today or Tomorrow

Open **Task for today**, enter a title, and select **Tomorrow** if needed. The actual due date is displayed. Enter or Save submits the task for the selected date. Project, assignment and title remain intact when switching dates. More details still opens the full editor. Today remains the default.

### Seasonal Greetings

On special days the start page greets you to match, for example with "Merry Christmas, Alex" or "Happy New Year, Alex". This covers New Year, Valentine’s Day, Easter, Pentecost, Halloween, the Sundays of Advent, St Nicholas Day, Christmas (24 to 26 December) and New Year’s Eve, also in the child views. On all other days it stays with "Good Morning", "Hello" and "Good Evening".

To turn it off for the whole household: **Settings → General → Household → Modules & Time Tracking → Seasonal Greetings**.

### When Ticking Off

A short effect can appear when you tick something off. It is off at first. Set it under **Settings → General → Design & colors on this device → When Ticking Off**:

- **Off:** only the tick.
- **Confetti:** a few pieces of paper.
- **To Match the Season:** snow crystals in winter, blossom in spring, a sun in summer, leaves in autumn. **Include Holidays** adds an egg at Easter, a bat at Halloween, a paper star in Advent, Santa at Christmas and a rocket on New Year’s Eve and New Year’s Day.

![Set the effect for ticking off](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-tick-effects.png)

Under **Preview** you try out every picture without saving anything. The effect belongs to this device. If motion is reduced in the settings of your device, it stays with the tick. Children choose for themselves in their view, and every wall display has its own choice under **Appearance**. A task that still waits for approval is not celebrated.

### Year in Review

From 30 December the start page shows the card **Your Year Together**. Tap **Take a Look** and go through your year with **Next**, a swipe or the arrow keys. With every chapter another light goes on in your home. The review comes back every year by itself.

![Year in review card on the start page](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-year-review-card.png)

![One page of the year in review](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-year-review-months.png)

- **What you see:** finished tasks, all twelve months to tap on, what came up most often, your favourite dish, shopping trips, vehicles and what you looked after and repaired. Areas you do not use are simply left out.
- **Guess Along:** some chapters let you guess first. **Show Answer** skips a question, and the next tap goes on.
- **Amounts** only appear once you tap **Show Amount**.
- **Your trips:** if you travelled, a chapter of its own tells how many trips and nights it was.
- **Read It as a List Instead** shows the whole year calmly on one page, without turning. Tap a heart there, and that moment stands in large letters at the top of the card.
- **As a Keepsake:** on the last page you choose up to three numbers and print them as a card. It never shows names or amounts.
- **When:** on the start page from 30 December to 6 January. Under **Statistics** it is there all year, and you can choose older years as well. In December it is still the year so far.
- **Hide:** with the three dots on the card. This applies to this year, this account and this browser. In the child views the card stays until 6 January.
- **Who sees what:** nobody is compared with anyone else. You see the household together and your own share. Children and people who may only see their own tasks get only their own task numbers. Children also see neither shopping nor costs. The review does not appear for guests or on the wall display.
- **What is never in it:** private tasks, medicine, cycle, messages and finances.
- **When it starts to make sense:** as soon as one area has enough to tell, for example ten finished tasks, five days with a meal plan or three shopping trips. Before that the card under Statistics shows a first look.
- **Counted Since:** Alltagshub counts the names of finished tasks since 0.90.1, and ticked items, restocked supplies and bookings since 0.92.0. If counting only started during the year, the date is shown. Everything stays for three years, locally in Home Assistant and in your backup.

### A Year at Your Front Door

![Choose the picture on the start page](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-start-picture.png)

Your home stands at the top of the start page, as a house or as a flat. The garden and the sky follow the year:

- **Seasons:** winter, spring, summer and autumn, with scenes of their own for Easter, Halloween, Advent, Christmas and New Year’s Eve. In Advent one more candle burns every Sunday. South of the equator the seasons are turned around. The holiday scenes follow the switch **Seasonal Greetings**.
- **Light:** for every part of your day that is done, a window lights up. After the last task everything glows, and there is a small surprise.
- **Day and Night:** the picture follows light and dark. With **Day and night in the picture follow the sun** it goes by the sun in Home Assistant, with warm light in the morning and in the evening.
- **Rest:** the picture moves for a few seconds when you open the page and then stays still. You can switch off **The picture moves briefly when you open the page**. With "Reduce motion" in the system it is always still.
- **Choice:** under **Settings → General → Design & Colours on This Device → Picture on the Start Page** you choose **With Garden**, **Home Only** or **Off**. This only counts for this device.

### Seasonal Themes

Under **Settings → General → Design & Colours on This Device** you find **Seasonal Themes**: Christmas, New Year’s Eve, Winter, Easter, Summer, Autumn and Halloween. They colour the whole app, and the picture on the start page then shows that season, whatever the date. Every preview shows the real colours, and the chosen one is marked "✓ Active". All of them work with Light, Dark or System.

**Decorate the header to match the seasonal theme** hangs a small garland below the header. It stays away on the start page, because the picture is there already. Both only count for this device.

![Christmas, playful](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-season-christmas-playful.png)

![Easter, playful](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-season-easter-playful.png)

![Summer, playful](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-season-summer-playful.png)

## Everyday Use: Tasks, Meals and Themes

New tasks support arbitrary due dates. Feedback distinguishes creation, deletion, completion and reopening, and preserves the originating page. A gear beside page titles opens layout settings. Compact settings navigation and calendar filters support narrow devices. Empty past weekdays can be shown in the meal plan. Ambiguous recipe quantities require clarification before scaling, while package weights are preserved.

The AI daily briefing is hidden by default. With AI enabled, add it through Customize start page → Widget. It only requests planning ideas after explicit consent to data transfer. Autumn and Halloween themes include leaves, pumpkins and bats and honor existing decoration and motion controls. Shopping reconciliation provides a server-calculated preview of additions, changes and removals for the selected list (up to twelve examples per change category plus the remaining count). Manual and purchased entries remain unchanged. Goals show the current week and remaining points.

![Autumn, playful](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-season-autumn-playful.png)

![Halloween, playful](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-season-halloween-playful.png)

![Choose settings section on mobile](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-settings-section-mobile.png)

### Mobile Controls

- Mobile header: light/dark mode stays directly accessible.
- Calendar: one disclosure indicator per filter, distinct task and event filters, and a compact event view selector.
- Metrics and points: equal-height cards and aligned values, including cards without progress bars.
- Meal plan: past days can be shown from the ⋯ menu when past days exist.

![Calendar on mobile](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-calendar-polish-mobile.png)

![Points and goals on mobile](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/en-goals-polish-mobile.png)

**Cooking voice commands:** Open **More Functions**, tap Voice command and allow the microphone if needed. Say Next, Back, Start timer, Timer 5 minutes (1–60), or Stop timer. Listening begins only when tapped; browser speech recognition may use external services. If unavailable, all navigation and timer controls remain accessible by buttons.

**Paprika and Tandoor import:** Select the export file in recipe import. Individual JSON/GZIP recipes, JSON recipe collections and ZIP archives with up to two nested archive levels are supported. Explicitly referenced photos inside the archive may be imported; external image URLs are not fetched. Size limits and an import report protect against malformed archives.

**My Cooking Journal:** Open a recipe and choose Show notes or + Cooking note. Create, edit or delete multiple personal notes. They are tied to your signed-in HA account, stored separately on the HA server, and excluded from shared recipe files and household backups.

**Pantry consumption while cooking:** In cooking mode choose Review consumption under **More Functions**. Alltagshub scales unambiguously matched ingredients to the chosen servings and suggests lots (earliest best-before date first). Review shortfalls and ambiguous ingredients, select the lots actually used and confirm Record Cooking & Deduct Selection. Stock changes require a fresh preview. The shopping list is not changed. You can still record cooking history alone.

**Batch cooking and leftovers:** Plan a recipe with extra servings to prepare. In a later meal, choose the original batch under Leftovers / batch cooking. Available portions are validated; ingredients are counted only for the original cooking meal. Delete or replan linked leftovers before deleting the original batch. Check storage and food safety yourself; the plan is not a claim about safe storage duration. Copies and weekly templates create independent meals.

**Kitchen devices and actions:** Administrators link recipes to HA entities (read-only status) and scripts/automations. Every execution requires explicit confirmation.

**Recipe sharing and cooking videos:** Android share sheet → Copy recipe and open → Import shared recipe. Clipboard access is explicit. Video import uses public structured metadata or pasted recipe text/transcripts; no automatic audio transcription.

**Manage Calendars:** Choose personal Home Assistant calendars directly in Settings → Integrations → Home Assistant calendars. Configure regional holidays under Settings → General → Dates & Reminders → Calendar. Non-administrators choose their personal sources in device settings. The calendar retains a direct settings shortcut and manual refresh.

**Mobile views:** Meal entries place their actions below the title when space is limited. Personal reward points are distinguished from shared goals.

**Supermarket profiles:** Administrators manage profiles under **Settings → General → Household → Shopping**. Select aisle order directly on the shopping list. Independent aisle ordering per store, selectable per list. Administrators may opt in to an arrival reminder using a HA zone and a person with mobile notifications enabled. Only on entry with open items, once daily; no location history.

**Preparation and thawing:** Create a shared reminder with date, time and note from a saved meal. It is independently editable in the notification center. Mobile delivery uses the existing reminder settings.

**Recurring Mealie Sync:** Administrators can enable a one-way sync every 6, 12 or 24 hours, run it manually or disable it. The token is stored separately in HA. Local changes, deletions and conflicts are not overwritten; missing remote recipes are not deleted locally. Images remain part of the manual import.

### Intelligent Task Assignment

In the full task editor, choose **Intelligent Task Assignment** to select fair assignment, rotation or voluntary task pool. Rotation considers up to twelve previous weeks; pool tasks remain open until an available, uniquely linked household member claims them. Enter required skills as comma-separated tags and choose substitutes for fixed assignments. In **Settings → Members → Assignment & Reminders**, configure skills, preferred skills and optional HA presence. Presence is checked only when requesting or accepting today's suggestions and is not stored as location history. In the weekly view, open **Optimize Task Assignments** to see workload and suggestions; confirm each reassignment. Recorded actual effort is distinguished from planned effort. Optionally select high-priority-only task reminders or generic push text. Existing quiet hours and daily deduplication remain in place.

**Prerequisites and device triggers:** Which task comes before another is set in the task editor under **Belongs Together With**, see [Plan Tasks](#plan-tasks). The latest occurrence up to that day counts, from this week or the one before. If there is none or it was skipped, the task is free. Optionally select Create only on device event, an entity and previous/new states. Each template allows at most one open occurrence and one creation per day, does not control devices and pauses during holidays. Recheck and enable device triggers after restoring a backup. In Members → Assignment & Reminders, set an additional overdue reminder after 1–30 days and a time (0 = off). It sends only a count to the existing notification device and respects quiet hours.

### Kitchen Pro: Allergens, Nutrition Sources and Cooking Steps

In the recipe editor, use **Allergen Declarations** to record known contains/may-contain categories and their source. Under **Members → Food Preferences → Exclude Allergens**, select individual exclusions. Weekly suggestions exclude declared conflicts including possible traces for selected diners. Missing declarations do not establish safety; always check ingredients and product labels. Nutrition values per serving can be marked as estimated, product-label, recipe-source or unspecified; the app does not independently verify them. The shared recipe comment is visible to authorized household users; personal cooking journals remain separate. In cooking mode explicit durations produce timer suggestions that only start on tap. Duration ranges are not guessed. Weekly suggestions do not count stock dated before today; a date alone does not determine food safety. On Android the existing share flow passes text through the clipboard for review in recipes; on other devices paste the shared text/link into Shared recipe.

**Share a shopping list with a guest:** In Users & Devices, select an existing non-admin HA account, set role Guest, expiry date/time and shared shopping list, then save. The guest can only see, add and check off items in that list. Existing guest accounts without a scope are limited to the default list. To revoke access, set the role to Blocked or let the expiry pass. Deleting a scoped list removes access to it. HA authentication is required; no public link or QR access is created. These settings do not alter rights elsewhere in Home Assistant.

### Connected Household Services 

`haushalt_planer.connected_overview` returns local seven-day aggregate planning counts for recorded weeks, available household members and enabled kitchen modules. Missing future weeks are not forecasts. `connected_preview` accepts a task occurrence ID and returns its name, date and a two-minute confirmation token. After reviewing it, call `connected_confirm` with that token and `confirmed: true`. Tokens are single-use and bound to the authenticated caller and household revision. Managed or restricted accounts and password-protected households must use the panel. No private records or external AI transfer are involved.

In the optional AI dashboard briefing widget, choose **Suggest a Weekly Plan** to review seven days of aggregate task counts, planned minutes, available members when known, and enabled kitchen counts. Future preview rows may change. Review the exact counts before consenting to send them to the selected AI Task provider. Suggestions do not change any tasks or meals. Whole-household access is required.

**Connected Assist:** Ask “Alltagshub weekly overview” for recorded seven-day task counts. Voice requests now require an authenticated whole-household account without a managed session or household password. Say the exact name of a unique task due today followed by “is done” to preview completion. In the same conversation say “Alltagshub confirm task” within two minutes. If Assist cannot supply a user or conversation ID, use the panel. No private information is exposed. The old immediate fuzzy-name completion is replaced.

#### Connect Tandoor and Grocy

Open **Settings → Integrations → Recipes & Pantry** and choose **Tandoor** or **Grocy**. You need an account with administrator rights.

1. Create the key. In Tandoor under **Settings → API** with the scope “read”, in Grocy via the wrench under **Manage API keys**.
2. Enter address and key and tap **Check Connection**. Inside the home network `http://` works, from outside only `https://`. If you use the Grocy app in Home Assistant, give it a port in its network settings, for example 9192.
3. See what will be added. Then choose **Connect Permanently** or **Take Over Once Only**.

- **Tandoor:** New and changed recipes follow on their own with their picture, every 6, 12 or 24 hours. What you changed or deleted here stays that way. Nothing changes in Tandoor.
- **Grocy:** The stock arrives every hour, every 6 or every 24 hours. Matching items are linked. With **Send Changes Back to Grocy**, whatever you use up, throw away or buy again here is booked there too. Items Grocy weighs with their container are booked there. If Alltagshub does not know a unit, it counts pieces and puts the unit into the note.
- **If something does not fit:** **Not taken over** lists every item with the reason. If Grocy suddenly reports no stock at all, Alltagshub changes nothing to be safe.
- **Disconnect:** Address and key are deleted, recipes and pantry stay. Both are stored in Home Assistant only and are never part of an Alltagshub backup.

**Connected HA lists and calendars:** Use `connected_todo_preview` with an external HA to-do entity and optional Alltagshub list ID, then review counts and call `connected_todo_apply` with the returned ticket and `confirmed: true`. Stable source IDs prevent duplicate retries and locally deleted entries from being re-added. This is a one-way manual import, not bidirectional sync. `connected_calendar_overview` reads one to five authorized calendars and returns daily event counts for seven days; failed sources are reported. Neither service writes upstream.

**Optional read-only AI tools:** In Home Assistant, use `connected_mcp_configure` as an administrator with `enabled: true` to opt in. Choose the separate Alltagshub read-only tool set in your conversation agent or the official Home Assistant MCP Server integration. Use only its individual URL (`/api/mcp/alltagshub_readonly`) rather than exposing all HA tools. The sole tool returns aggregate counts, never private records or write actions. Disable again with `enabled: false`. The tool is unavailable for password-protected households. External AI clients receive the returned counts when you use them. The administrator-only `connected_audit` action returns up to 200 successful confirmed changes; no credentials or private content are recorded.

### Automatic Settings Recovery 

Alltagshub creates a local settings-only snapshot when set up and checks hourly whether twelve hours have elapsed. The default history keeps 14 snapshots; administrators can set 2–60. The `haushalt_planer/backup` endpoint supports `settings_history`, `settings_capture` (confirmation `BACKUP`), `settings_retention` (confirmation `RETENTION`), `settings_download`, `settings_preview` and `settings_restore` (confirmation `RESTORE`, snapshot `id` and preview `ticket`). The existing administrator and settings unlock checks apply. Restore requires a fresh preview and saves a recovery point first. Ordinary snapshots exclude passwords, PINs, AI and bank credentials, private records, personal layouts and wall profile details. They are not a full household backup. A dedicated UI is pending.

In **Settings → Backup & Restore**, load the automatic settings history, adjust retention, create a snapshot, download JSON or review changes before restoring. Under **Settings → Backup & Restore → Back Up Personal Layout** (device settings for non-administrators), you can download and inspect a JSON file for the same HA account. It may contain private widget notes; keep it safe. Restore replaces only your own layout after a current preview. Personal layouts with an existing saved configuration are also backed up locally every twelve hours, keeping 14 per account. Load the automatic history to review a prior layout. Downloaded settings JSON can be inspected and restored in the backup panel. Wall profiles include display preferences but not media source URLs or quick-action contents; existing bindings for matching profiles are preserved.

**Profile Photos:** In the ZIP backup scope, select **Profile Photos** to back up only the saved household member photos. Restore changes only the photos included in the file and only for existing matching member IDs. A full household ZIP also contains profile photos and local recipe images; a kitchen ZIP includes recipe images. Keep these unencrypted downloads private. Automatic settings and layout histories do not store image files or external wall media sources.

### Bottom Navigation on Small Screens
On phones and touch tablets, long shortcut labels can wrap instead of being cut off. The content reserves space for the dock. On short landscape screens the compact horizontal bar remains in use.

### Daily Progress and Pantry
The Today card shows completion in a horizontal progress bar. Open tasks are counted once. In Pantry, enter item, quantity, unit and category first; expand Stock Rules & More Details for storage type and the optional freezer date.

Quick task creation lets you choose the assignee directly after the due date, without opening More details.

The detailed task editor keeps due/start date, assignee and effort visible. Open the labelled sections for recurrence, description and checklist, room/project/priority, and automatic completion.

Calendar event views and Filters share a compact toolbar. Expand Filters to search events or choose a calendar; the number shows how many criteria are active.

Recipe search and filters lead directly to results. Cooking statistics, cookbook management and food aliases are below the recipe list; active bulk-edit controls remain beside the results.

The optional AI daily briefing shows concise planning ideas on request. Weekly planning is in a separate expandable section. The exact aggregate counts remain visible before consent, and no household changes are made automatically.

General settings are grouped by everyday life, household setup, data and security, help, and reset data. Notifications and vacations are near the top; destructive actions remain at the end.

Search the local FAQ from Help & Tutorials. Selected answers now include step-by-step instructions and a related tutorial when available.

The finance overview distinguishes booked and projected balances. Open Filter bookings to search or filter by direction and status; active criteria are counted. The top Add booking action remains primary.

In demo mode, assign sample tasks to Alex, Sam or Mia and filter tasks by person on the dashboard and task views. Changes stay in the demo and are discarded on reset.
