# Changelog

Release notes on GitHub and in the Home Assistant Marketplace come from this file. German version with the full history: [CHANGELOG.de.md](CHANGELOG.de.md).

## 0.93.0-beta.7

The shopping list gets a second, compact view: many items at a glance, several added in one go, and one window to change everything about an item. The page you know stays as it is until you switch.

### New

- **Shopping list:** The compact view shows one small row per item, sorted by store, with drop-downs for the list and windows instead of long sections. Switch it on under ⋯ on the shopping page or in the settings, for your device only (#241).
- **Shopping list:** With Multiple you write or paste one item per line. Alltagshub reads the amount and takes category and store from your products (#241).
- **Shopping list:** Filter by text, category and store in the compact view (#241).
- **Shopping list:** One Edit window for items and products holds name, picture, note, quantity, category, store, price, barcode and favourite (#241).
- **Shopping list:** Add a picture to an item, for example to buy the right one. A small icon in the row opens it (#241).
- **Shopping list:** Choose how often you need something. One-time items leave after shopping, staples are open again right away, recurring items come back after the days you set (#241).

### Fixed

- **Household account:** On a phone the title is no longer broken in the middle of the word, and amounts in Savings by Category line up on the right.

### Under the hood

- **Data:** Pictures and the new repeat setting are part of backups and moves. Older versions ignore them, so going back stays possible.
- **Tests:** Added checks for the compact view in both languages, on phone and desktop, and for recurring items.

## 0.93.0-beta.6

On departure day, tap the trip name to open it. In your finance book, you can now find a contract by provider.

### New

- **Contracts:** Search by name or provider and schedule payments every six months.

### Improved

- **Today:** A simple row with a suitcase icon shows departures below the greeting. Your own trips come first.
- **Finances:** The account balance, reference date and contribution month are easier to distinguish.

### Fixed

- **Trips:** Switching windows keeps a pending access code hidden.
- **Languages:** Added missing translations for the new views.

### Under the hood

- **Data:** Startup stops before saving if it detects structural errors in the household, private books and profiles, bank data or calendar rules. Back up your installation before updating.
- **Shopping list:** External product lookup starts disabled on new installations. Existing preferences are preserved.

## 0.93.0-beta.4

The household account has a calmer monthly overview, a way to confirm several contributions together and savings totals by category. Contracts and subscriptions have their own view in the finance book.

### New

- **Household account:** See actual savings balances by category, for example all the pots for your car, and open the individual pots.
- **Household account:** Use Pay In Now to review and record several contributions that have already reached your account. No money is transferred.
- **Contracts & Subscriptions:** Track contracts in a separate finance view with trial end, cancellation status and confirmed end.
- **Settings:** Privacy & Security brings saved data source settings and links to access, integrations and backups together.

### Improved

- **Household account:** Switch between the calculated account balance and the booked monthly balance. See outstanding contributions and planned expenses separately.
- **Today:** Appointments come before meals in the calm layout. Redundant branded page labels are removed.

### Fixed

- **Household account:** Future incoming payments cannot be confirmed as received in bulk. Bills due show only explicitly assigned amounts.
- **Contracts & Subscriptions:** No further payments or reminders after the confirmed end date. The contract view no longer shows unrelated ledger reports.
- **Finances:** A matching bank credit can be assigned rather than booked again. Bank status and statement previews stay with the selected account.
- **Household account:** Advance contributions count in their intended month, and category totals count each pot only once.

### Under the hood

- **Tests:** Added checks for contributions, reserve categories, the contract lifecycle and the bank view.

## 0.93.0-beta.3

You see at a glance what is in the account and how the month went.

### Improved

- **Finances:** Switch between the account balance and the monthly balance. The cost plan suggests the outstanding contribution for each person.

### Fixed

- **Finances:** Advance contributions and assigned bills appear in their target month. Long book names wrap on phones.

## 0.93.0-beta.2

Your shared account now has a plan of its own that carries on over the years, and in an emergency you find an open vet with one tap.

### New

- **Finances:** The household account shows who pays in how much, what the money is meant for and whether it lasts until the next payment. Savings pots carry on from year to year, and a check against your account balance tells you when something does not add up.
- **Finances:** Change a cost from a chosen month on. Before saving you see what changes for whom, and earlier months stay as they were.
- **Pets:** Vet Nearby shows practices that are open according to their hours, with call and route. Search where you are, at home or at another place. An administrator chooses OpenStreetMap or Google Places first, and nothing is asked before that.
- **Trips & Packing Lists:** With a pet on board you find the vet near your stops as well.

### Under the hood

- The search for a vet sends only the rounded search point and the radius, and it never saves what it found.
- Opening hours and public holidays are worked out in Home Assistant. If something is unclear, it says unknown instead of open.
- You can go back to 0.92.1 at any time. The household account stays saved there but is not shown.

## 0.93.0-beta.1

Ticking off is faster and can be a little treat, recipes know their season, and the demo lets you try three households right away. The wall display brings its own keyboard, and your year in review tells more.

### New

- **Tasks:** Choose what happens when you tick something off: nothing, confetti or a picture that matches the season, from a snow crystal to a rocket on New Year’s Eve. It is off at first, and every device and every wall display has its own choice.
- **Recipes and Meal Plan:** Say in which months a recipe is in season. When you plan or ask for suggestions, dishes that are in season on that day come first.
- **Demo:** Look around in three sample households, with child and dog, in a shared flat or living alone, and tick off tasks right on the first page. Nothing of it ends up in your household.
- **Wall Display:** If no keyboard appears on your display, for example on a Raspberry Pi, choose the Alltagshub keyboard under Typing.
- **Users & Devices:** Every device says when it was last used. Forget old ones, by hand or by themselves 90 days after they were revoked.
- **Trips & Packing Lists:** A dog or cat that comes along stands with you, with picture and its own things.
- **Search:** It now also finds trips, vehicles, pets and notes on the board.
- **Year in Review:** New are your trips, your busiest week and the dishes you cooked in season. Read the whole year as a calm list and put your favourite moment on the card.

### Improved

- **Tasks:** Ticks in long lists show faster, and no row jumps while you tap. While something is still being saved, a short note says so.
- **Tasks:** On the phone, an overdue task takes one short row. Everything else is in the three-dot menu.
- **Calendar:** You can use it at once, even while school holidays are still loading.
- **Setup:** Home and household are on one page, and it moves on by itself. At the end you choose whether to start with suggestions or without tasks.
- **Wall Display:** On upright and small screens you reach everything, and what matters today comes first.
- **Receipts:** If the prices do not add up, you see which rows are in question and accept a suggestion with one tap. With Total Only, no wrong item gets into your pantry or prices.
- **Receipts:** Before a photo goes to the AI, the consent says clearly who can see it in the meantime.
- **Trips & Packing Lists:** Payments show more clearly what is paid, what is due and what is still open.
- **Settings:** If two of you change different settings at the same time, both changes stay.
- **All pages:** After reloading you are back on the same page and in the same week. Many buttons now say exactly what they do.
- **Users & Devices:** The device list says whether it is loading, really empty or without a connection.

### Fixed

- **Wall Display:** Clock, date and night mode follow the time zone of your home, even if the tablet is set differently.
- **Home:** On devices in a time zone far to the east, the week showed the wrong day.
- **Meal Plan:** Expired stock no longer counts as available for suggestions.
- **Points & Levels:** Discard Changes brings back your saved quiet hours, and an empty time says which field is missing.
- **Backup & Restore:** After restoring, a note says that reminders and automatic restocking stay off until you switch them on again.
- **Child and guest accounts:** They now load a new version by themselves as well.
- **Languages:** The button for saving settings keeps its whole text in French, and small gaps in other languages are closed.

### Under the hood

- Four sample households ran through a whole year in a test, with restarts, backups, leap day and time changes. Every day was checked.
- The finished download is checked for completeness before every release.
- Alltagshub's own use of other integrations stays within public interfaces, with more tests that watch over it.
- You can go back to 0.92.1 at any time. New details it does not know stay hidden there.

## 0.92.1

Scan your groceries, see your whole household on one calm wall display, and plan a trip that shows by itself what comes next. For calendars and other apps, Alltagshub now only uses the official ways of Home Assistant.

### Action needed

- **Calendar:** Events in Apple and other CalDAV calendars can no longer be changed or deleted in Alltagshub, because Home Assistant does not offer that for CalDAV yet. Use your calendar app for it. Adding new events still works, and so does everything with Google and local calendars.

### New

- **Pantry and Shopping List:** Hold a barcode in front of the camera, and name, amount and category are filled in. A photo or the number works too. What you scanned once is recognised without the internet the next time. New products are only looked up after you agree, and only the number is sent.
- **Wall Display:** Time, weather, what matters today, everybody's tasks and your week share one page, from a phone to a very wide screen. At the top of every display you choose between One Page, Cards and Calendar Only. A display you arranged yourself stays as it is.
- **Wall Display:** Nine new pictures follow the year, each with a night version. Switch on Seasonal Effects under Content.
- **Trips & Packing Lists:** Next Up shows at most three things at the very top, from the first payment to packing, the next stop and the deposit after the trip.
- **Trips & Packing Lists:** Upload the invoice for a payment as a PDF or photo. Alltagshub reads amount, date, IBAN and reference on your device and in your Home Assistant.
- **Trips & Packing Lists:** Say how you pay, and the reminders fit. For a transfer you get all details to copy and a QR code for your banking app. After the trip you enter how much of the deposit came back.
- **Trips & Packing Lists:** Every accommodation has room for the place of the key and the code of the key box. The code is covered and shows for 15 seconds after a tap. Only adults who come along and administrators see it.
- **Tasks and Home:** A payment of a trip that is due today or overdue stands with your tasks. Tick it off right there. If only children travel, all adults see it.
- **Packing List:** You switch between Only Me, Shared and All. For shared things, I Take Care shows who looks after them.
- **Trips & Packing Lists:** If nobody is at home, the trip shows which bins are collected in the meantime.
- **Contact:** You can now write to info@alltagshub.app. The address is in the three-dot menu at the top and in Settings under Contact & Support.

### Improved

- **Import Data:** To move from KidsChores, ChoreOps or Family Hub you now choose a copy of its data yourself. Short steps for every app show how to get the file. Alltagshub no longer looks into the storage of other apps, and history and statistics stay in the file.
- **Calendar:** If a calendar only takes new events, the event says so and shows no buttons that cannot work.
- **Receipts:** Before you send a photo to the AI, you now read that it is briefly in the shared media folder of Home Assistant. The media browser does not show it there, and it is deleted afterwards.
- **Plan a Trip:** A name or place, the days and who comes along are enough. You add everything else whenever you like.
- **Your Journey:** The next stop has one button for your map app, and Alltagshub remembers your choice on this device.
- **Pantry and Trips:** Use Up Before only names what goes off during the trip or in the three days before it.
- **Home:** The picture is lower on phones. If nothing is planned, an open shopping list moves up. If you live alone, the Family card is gone.
- **Recipes, Meal Plan and Shopping List:** Pages with little on them are shorter and show the next step.
- **My Tasks:** If no person belongs to your account yet, the page asks for your profile and shows the way there.
- **Family:** A pet wears its photo from the Pets page on the Family page too, as long as both have the same name.

### Fixed

- **Calendar and Tasks:** If everybody entered their own vacation, recurring tasks stayed in the calendar without a person. Now they are left out while nobody is there. One-time tasks and tasks you marked for vacations stay.
- **Setup:** Without a name, the shortcut to the summary did nothing. Now the field says what is missing.
- **Pantry:** Products can also be looked up when the shopping list is switched off.
- **Menu:** Write an Email now has a symbol like every other entry.

### Under the hood

- **Way back:** 0.92.0 can still read your data. The new details are simply missing there.
- **Public interfaces:** Alltagshub no longer uses internals or storage of other integrations. A new test fails as soon as code does it again, and the rule is in AGENTS.md.
- **Voice:** The sentences for Assist now use the same trigger as automations.
- **Tests:** New checks cover barcodes, invoices in nine languages, the wall display in six sizes, the key box code, deposits and every stage of a trip.
- The pictures in the README and in the guides show the current look.
- The steps from 0.92.1-beta.1 to beta.5 are listed below.

## 0.92.1-beta.5

This version follows the review for the Marketplace: Alltagshub now only uses the official ways of Home Assistant to reach calendars and other apps. Payments of a trip now also stand with the tasks of the day.

### Action needed

- **Calendar:** Events in Apple and other CalDAV calendars can no longer be changed or deleted in Alltagshub, because Home Assistant does not offer that for CalDAV yet. Use your calendar app for it. Adding new events still works, and so does everything with Google and local calendars.

### New

- **Tasks and Home:** A payment of a trip that is due today or overdue now stands with your tasks, with amount, trip and date. Tick it off right there. If only children travel, all adults see it.

### Improved

- **Import Data:** To move from KidsChores, ChoreOps or Family Hub you now choose a copy of its data yourself. Short steps for every app show how to get the file. Alltagshub no longer looks into the storage of other apps, and history and statistics stay in the file.
- **Setup Assistant:** Move from Another App is now always there for administrators.
- **Calendar:** If a calendar only takes new events, the event says so and shows no buttons that cannot work.
- **Receipts:** Before you send a photo to the AI, you now read that it is briefly in the shared media folder of Home Assistant. The media browser does not show it there, and it is deleted afterwards.

### Under the hood

- **Voice:** The sentences for Assist now use the same trigger as automations.
- **To-do lists and pets:** Who tapped is now remembered without private fields of Home Assistant.
- **Tests:** A new check fails as soon as code reaches into another integration or its storage. The rule is in AGENTS.md.
- **Guide:** New steps and a picture for moving from another app.

## 0.92.1-beta.4

Planning a trip now takes a minute, and the page always shows first what comes next.

### New

- **Trips & Packing Lists:** Next Up shows at most three things at the very top, from the first payment to packing, the next stop and the deposit after the trip.
- **Trips & Packing Lists:** Every accommodation has room for where the key is and the code of the key box. The code is covered and only shows after a tap, for 15 seconds. Only adults who come along and administrators see it.
- **Packing List:** You switch between Only Me, Shared and All. For shared things, I Take Care shows who looks after them. Something only counts as packed with the tick.
- **Payments:** After the trip you enter how much of the deposit came back. If some of it is still missing, the rest stays open. Only what was really kept counts as an expense.

### Improved

- **Plan a Trip:** A name or place, the days and who comes along are enough. You add accommodation, kind of trip, weather and packing list whenever you like. Before you save, you see what changes at home.
- **Trips & Packing Lists:** Tapping the name of the trip opens all trips. Time off without a packing list now stands there and no longer on the page.
- **Packing List:** Preparation and leaving are counted apart from packing.
- **Your Journey:** The next stop has one button for your map app, the others are under Another Map App. Alltagshub remembers your choice on this device.
- **Payments:** Still Open, Paid and Total stand side by side at the top. Mark as Paid asks who paid and when, for a debit the button is called Confirm Debit. Invoices have the same symbol everywhere.
- **Pantry and Trips:** Use Up Before only names what goes off during the trip or in the three days before it.
- **Packing List:** Alltagshub only suggests insect repellent in the warm season of the destination.

### Under the hood

- **Tests:** New checks for the access code, the deposit, taking care of shared things and every stage of a trip, in all nine languages, too.
- **README:** The picture of the trips shows the new view.
- **Guide:** New pictures for Next Up, key and access, shared things and the deposit.

## 0.92.1-beta.3

One tap now sets up the new wall view, and pages with little on them show right away what comes next.

### New

- **Wall Display:** Every display lets you choose between One Page, Cards and Calendar Only at the top, with a preview. If something is missing on the page, Switch All On adds it. The template Family shows the whole page from the start.
- **Recipes:** Without recipes the page only shows three ways to begin: write one down, import a collection or start with a template.

### Improved

- **Wall Display:** The moon also comes after sunset, not only with the dark theme or the night dimming.
- **Home:** The picture is lower on phones. If nothing is planned, an open shopping list moves up. If you live alone, the Family card is gone. A start page you arranged yourself stays as it is.
- **Meal Plan:** Empty days take just one row.
- **Shopping List:** After Shopping appears once something is in the cart. Before that, all of it is in the menu with the three dots. List by Category is now called Numbers for This List.
- **Pantry:** If only one item is low, the note stands right next to it.
- **My Tasks:** If no person belongs to your account yet, the page asks for your profile and shows the way there.
- **Family, Finances and Home Maintenance:** The texts on empty pages are shorter and say what you can do.
- **Year in Review:** Before the end of the year, the card already says how many tasks you have finished so far.

### Fixed

- **Setup:** Without a name, the shortcut to the summary did nothing. Now the field says what is missing, and Continue takes you there.
- **Wall Display:** Switching a card on or off in the editor no longer ends the view One Page.
- **Wall Display:** Temperature and unit stand together in one size again, and the three days of the forecast stay side by side even in a hard frost.

### Under the hood

- **README:** The picture of the wall display shows the new view.
- **Tests:** New checks for the setup without a name, the choice of the wall view and pages with little on them.

## 0.92.1-beta.2

The wall display shows your whole household on one calm page, with a picture of its own for every season.

### New

- **Wall Display:** Time, weather, what matters today, everybody's tasks and your week now share one page, from a phone to a very wide screen. What is empty takes just a few words at the bottom. If you arranged your display yourself or chose a background, it stays exactly as it is.
- **Wall Display:** Nine new pictures follow the year, from spring to New Year's Eve, each with a night version. Switch on Seasonal Effects under Content. They replace the small floating symbols.

### Improved

- **Wall Display:** The page turns dark together with the night dimming, and a list you scrolled stays where it is when something changes.

### Fixed

- **Menu:** Write an Email now has a symbol like every other entry, and the subject names the version you have installed.

### Under the hood

- **Tests:** The new page is checked in six sizes, with none to six people, long names, warnings and behind the lock. All nine pictures are checked by day and by night.

## 0.92.1-beta.1

Scan your groceries, keep the invoices of a trip in one place, and have an empty calendar while everybody is away.

### New

- **Pantry and Shopping List:** Hold a barcode in front of the camera. Alltagshub recognises the product, fills in name, amount and category, and goes straight on to the next one. A photo or the number works too. What you scanned once is recognised without the internet the next time. New products are only looked up after you agree, and only the number is sent.
- **Trips & Packing Lists:** Upload the invoice for a payment as a PDF or photo. Alltagshub reads amount, date, IBAN and reference, and takes over down payment and remaining payment together. This happens on your device and in your Home Assistant.
- **Trips & Packing Lists:** Say how you pay: by invoice, automatic debit, card, PayPal or cash. The reminders fit. For a transfer you get all details to copy and a QR code for your banking app.
- **Trips & Packing Lists:** If nobody is at home, the trip shows which bins are collected in the meantime.
- **Contact:** You can now write to info@alltagshub.app. The address is in the three-dot menu at the top and in Settings under Contact & Support.

### Improved

- **Family:** A pet wears its photo from the Pets page on the Family page too, as long as both have the same name.

### Fixed

- **Calendar and Tasks:** If everybody entered their own vacation, recurring tasks stayed in the calendar without a person. Now they are left out while nobody is there, also in weeks that were already planned. One-time tasks and tasks you marked for vacations stay.
- **Pantry:** Products can also be looked up when the shopping list is switched off, and the name comes in your language if the database has it.

### Under the hood

- **Tests:** The reader for barcodes is tested with drawn codes in front of a camera, tilted, upright and in uneven light. Invoices are tested in nine languages and against a real Home Assistant.

## 0.92.0

Alltagshub now fits people who live alone, couples and shared flats too. New are trips with packing lists, a diary for health readings, a home that lives through the year with you, and a setup of a few short questions. Everything new is optional.

### New

- **Setup:** Say how you live: alone, as a couple, with family or in a shared flat, in a house or a flat. Tap what belongs to your everyday life, and Alltagshub switches on what fits. Vehicles, pets and timetables are created along the way, and an overview shows everything before it is saved.
- **Kitty:** See in one line who owes whom. Add expenses with a few taps or straight from the receipt, let rent and power enter themselves, and settle everything with as few payments as possible.
- **Booking, Polls and Board:** Reserve the washing machine or the parking space, vote on things together, and keep house rules, Wi-Fi and meter readings in one place. All three are on the wall display too.
- **Moving In & Out:** One flow for tasks, kitty, own supplies, deposit and access.
- **Trips & Packing Lists:** A packing list for every person that fits the trip, the nights and the weather, and a check of what is still open or on at home before you leave.
- **Trips & Packing Lists:** The whole journey in order, with address, map, stopovers, rental cars and the route for Google Maps, Apple Maps and Waze. Alltagshub suggests when to leave with the traffic of that hour. This needs the free integration Waze Travel Time.
- **Trips & Packing Lists:** Down payment and remaining payment with reminders, and a kitty for the trip that friends without an account can be part of.
- **Health Readings:** A private diary for blood sugar, blood pressure and pulse, with a plan, reminders, charts and a report for the practice. It is a diary, not a medical device and not monitoring. Keep the alarms of your own device on.
- **A Year at Your Front Door:** The home on the start page has nine scenes of its own, from spring flowers to Advent candles. Every part of your day that is done lights a window. You can switch the picture off.
- **Year in Review:** A story to browse and guess along, with all twelve months and a card to print. It is on the start page from 30 December to 6 January and under Statistics all year.
- **Tasks:** Two tasks can belong together: one comes first, both fall on the same day, or both.
- **Tasks:** You see what is due tomorrow and can tick it off today.
- **Shopping List:** Give any store your own picture instead of the badge with its name. It stays in your Home Assistant. Alltagshub brings no brand logos along, because they belong to the companies.
- **Pantry and Shopping List:** Say who something belongs to. Own food does not count for recipes and warnings.
- **Page Style:** Choose under Device Settings between lists on light panels and one sheet with lines only.

### Improved

- **All pages:** Fewer tiles and boxes. Numbers are part of a sentence, every page has one filled button, and rare actions wait behind the three dots.
- **Modules and menus:** Sorted into groups, with a symbol and one sentence that says what each module is for. The collapsed side bar shows only symbols.
- **First Steps:** One step at a time, and it takes you to exactly the button it is about. Everyone else at home gets a short hello on their own device.
- **Tasks:** Finished tasks are folded away, the checklist clearly belongs to its task, and after creating a task you see at once who has it and when.
- **Shopping Mode:** Only the open items and your cart remain.
- **Receipts:** When items and total do not match, you see the difference and decide yourself. If one misread digit explains it, that item is pointed out.
- **Family:** All household members stand at the top. A tap on a person shows their day.
- **Cycle Diary:** Start and end of the last period stand in one line, and you change them right there.
- **Notifications:** A list shows for each area whether a reminder goes to your phone or only stands in the app.
- **Vehicles:** A leased or financed car can exist without its contract. You add the details later.
- **English:** Headings, buttons and menus are in Title Case everywhere.

### Fixed

- **Reminders:** They come once and at the right hour when the clocks change, and they are no longer lost when Home Assistant restarts at that moment.
- **Medicines:** A reminder counts as sent only when a phone was connected. Otherwise Alltagshub tries again, and the page says so.
- **Vehicles:** A service that is due soon no longer appears as due today.
- **Tasks:** A weekly task without a fixed day no longer comes up on Sunday and again on Tuesday.
- **Cycle Diary:** You can record the last day of your period and change it later.
- **Backup:** After importing a backup, old reminders are no longer sent again, and checklists that complete their task keep doing so.
- **Phone:** Date fields stay inside their window on the iPhone, and the field you type in stays visible above the keyboard.
- **Demo:** Badges, page heads and buttons look the same as in the app again.
- **Side bar:** The header no longer covers the top corner of the open side bar.
- **Languages:** The button that opens something now says so in all languages, instead of the word for an open task.

### Under the hood

- **Way back:** 0.91.0 can still read your data. The new areas are simply missing there.
- **Privacy:** An address is sent to OpenStreetMap only when you tap search. Map pictures need Home Assistant 2026.12 or later.
- **Home Assistant:** Trips and bookable places have calendars, the next trip has a packing list, and there are the new actions `add_packing_item` and `log_reading`.
- All new texts are available in nine languages. New tests cover setup, kitty, bookings, trips, health readings, reminders, linked tasks and both page styles.
- The pictures in the README and in the guides show the current look.
- The steps from 0.92.0-beta.1 to beta.12 are listed below.

## 0.92.0-beta.12

Your supermarkets can now wear a picture of your own.

### New

- **Shopping List:** Give any store your own picture instead of the badge with its name. Open the three dots next to the store, or go to Settings and Shopping. It works for well-known chains as well as for your bakery or farm shop. Alltagshub trims empty edges, and the picture stays in your Home Assistant. Alltagshub itself brings no brand logos along, because they belong to the companies.

### Improved

- **Shopping List:** The three dots next to a store also lead straight to the order of its categories.

### Under the hood

- **Speed:** The pictures are read once and on their own, so the start of the app stays as fast as before.
- **Backup:** Store pictures are part of the full backup and of the shopping backup.

## 0.92.0-beta.11

Your home on the start page now lives through the year with you, and the year in review becomes a story to browse and guess along. Tasks can belong together, and shopping mode is only for shopping.

### New

- **A year at your front door:** The home on the start page has nine scenes of its own, from spring flowers to Advent candles. Light and sky follow the time of day if you like, every part of your day lights a window, and the last task brings a small surprise. The picture moves briefly and then rests. Under Device Settings you choose with garden, home only or off.
- **Year in Review:** A story in your own home, with all twelve months to tap on, a few guesses, vehicles, repairs and a card to print. It is on the start page from 30 December to 6 January and under Statistics all year, also for older years.
- **Tasks:** Two tasks can belong together. Choose that one comes first, that both fall on the same day, or both. The task that comes up more often sets the days.
- **House or Flat:** Say where you live, during setup or under Modules. Texts and suggestions then fit, and a flat no longer gets gutters and lawns.

### Improved

- **Family:** All household members now stand at the top of the page. A tap on a person shows their day with time off, school and tasks. Private profiles with the same name belong right there and stay private.
- **Page Style:** The chosen page style is clearly marked with a frame and a tick.
- **Shopping Mode:** Only the open items and your cart remain. Adding something is one tap away, and budget, lists and receipts wait until you are done.
- **Cycle Diary:** The last period stands in one line with start and end, and you change the end right there.
- **Setup:** A paused setup stays saved on your device for 60 days. Before you finish, you see who gets which first task and when each maintenance job is due, and can change those dates.
- **First Steps:** What is still open stands on top, sorted by topic.
- **Receipts:** If one misread digit explains the difference, that item is pointed out together with the price that fits. If much was misread, Total Only comes first and no longer lands in the pantry.
- **Notifications:** A new list shows for each area whether a reminder goes to your phone or only stands in the app.
- **Start page:** Show All leads to every open task. Admins see tasks nobody has and can share them out from there.
- **Trips:** Packing progress shows everybody together and your own share.
- **Calendar:** The marks below a day are explained, and weekdays without the task are easier to read.

### Fixed

- **Languages:** The button that opens something now says so in all languages, instead of the word for an open task.
- **Reminders:** If Home Assistant restarts while a reminder is being sent, it is sent again and appears only once on the phone.
- **Tasks:** A task no longer stays locked because the one before it was not planned that week or was skipped.
- **Charts:** Turning the phone keeps the chosen value and the keyboard focus in the chart.
- **Year in Review:** Only kilometres driven within the year count, for each vehicle on its own, and a year with little in one area no longer hides the whole review.

### Under the hood

- New counts for the year in review stay for three years, only in your Home Assistant.
- All new texts are available in nine languages. New tests cover paused setup, linked tasks, charts, receipts, the scenes and the year in review with long names on small phones.

## 0.92.0-beta.10

Every page looks calmer and more like Alltagshub, in two page styles to choose from. Setup and first steps are shorter, and reminders only count as sent when a phone was really there.

### New

- **Page Style:** Choose how pages are built under Device Settings. Panels puts lists on light panels and is the default, One Sheet is like paper with lines only. Both work on every page, with every colour theme, in light and dark.
- **Receipts:** When items and receipt total do not match, you see both sums and the difference. Correct the prices, take the total only, or apply the rest as an adjustment.

### Improved

- **All pages:** Numbers are part of a sentence instead of tiles, filters are words with a small arrow, and every page has one filled button. Rows show one thing to do, everything else is in the three dots.
- **Start page:** The greeting is a calm band with your home, and the day below it starts higher up.
- **Windows:** Receipts and prices, recipe import, the weekly menu, stocktaking, device costs and the tutorials look like the pages: lines between the parts and the same buttons.
- **Shopping List:** The name of the list, what is open and what is in the cart stand together at the top. Every item has the usual three dots.
- **Setup:** Shorter questions with clear answers. If a name appears twice, the assistant asks what to call that person. A pause and a lost connection keep your answers, and saving carries on where it stopped.
- **First steps:** One step at a time, and it takes you to exactly the button or field it is about. Everything else waits behind More to Explore.
- **Maintenance:** After ticking off you see when it is due next.
- **Recipes:** Managing cookbooks and editing several recipes are two separate areas now.
- **Integrations:** The page starts with your connections right away.

### Fixed

- **Medicines and Health Values:** A reminder counts as sent only when a phone was connected. Otherwise Alltagshub tries again and the page says that it was not sent.
- **Reminders:** Reminders come once and at the right hour when the clocks change.
- **Vehicles:** A service that is due soon no longer appears as due today. You see the day or the distance it waits for, and the reminder comes when one of them is reached.
- **Setup:** Trying to save again after a lost connection creates nothing twice.
- **Shopping List:** Without internet, a change now says that it is saved on this device and still waiting to sync.
- **Notifications:** Only a date that has passed is red.
- **Booking:** Day names fit on small phones.

### Under the hood

- New design layer with both page styles, documented in the design rules, and browser tests for both on every page.
- Tests for reminders without a phone, clock changes, repeated setup requests, car services and the targets of all first steps.
- Screen readers no longer read the tick in filter menus as part of the name.

## 0.92.0-beta.9

Trip windows and buttons now fit the iPhone, and every leg of the trip has the same buttons for your map app.

### Improved

- **Trips & Packing Lists:** Apple Maps, Google Maps and Waze are real buttons on every leg of the trip, side by side in one row.
- **Trips & Packing Lists:** Who comes along stands on the left, and what the trip is about stands beside it as one short text.
- **Trips & Packing Lists:** Outbound, Along the Way and Return fit into one row in the stopover window.

### Fixed

- **All windows:** On the iPhone, date and time fields no longer run over the edge or over each other, and the date sits in the middle of its field.
- **All windows:** Areas that fold open, such as Contact and Booking, keep their distance from the first field.
- **Trips & Packing Lists:** The note below Find on the Map no longer sticks to the button.
- **Tabs:** After a tap, no second tab stays highlighted on the phone.

### Under the hood

- New browser tests for the trip windows and route buttons on phones of 360 and 390 px, in German and English.

## 0.92.0-beta.8

The trip page is put in order: your journey now reads like a timetable, with stopovers, rental cars, payments and a kitty you can share with friends.

### New

- **Trips & Packing Lists:** Stopovers and round trips. Spend a night on the way there, along the way or on the way back. Every stop has its own address, map, hours, contact and route, and Alltagshub works out every leg on its own.
- **Trips & Packing Lists:** Rental car, bikes and more, with company, contact, booking and where and when you collect it and bring it back. A reminder comes the evening before.
- **Trips & Packing Lists:** Payments such as down payment, remaining payment and security deposit. You see what is still open, and the adults who come along are reminded three days and the evening before.
- **Trips & Packing Lists:** A trip kitty, if you want one. Split the costs on the way between everybody, also with friends who have no account in Home Assistant. In the end you see who owes whom and can share it as text.

### Improved

- **Trips & Packing Lists:** Leaving home, stops, accommodation and the way back stand below each other in the order of the trip, each with its hour, route and button. On wide screens the packing list stands beside it, on a phone you switch between Packing List, Journey and Costs.
- **Trips & Packing Lists:** Progress is split into Before, Pack and Leaving, so you see at once where something is still open.
- **Trips & Packing Lists:** Using an earlier trip again can take over its stopovers, rentals and fellow travellers.
- **Start page:** The trip widget shows the next payment that is due and, on every travel day, the route of that day.

### Under the hood

- New tests for stopovers, rentals, payments and the trip kitty, on the server and in the browser.

## 0.92.0-beta.7

Trips now know when you should leave, and they think along with your time off, your meal plan and your pantry. The English app got consistent capital letters.

### New

- **Trips & Packing Lists:** Check-in, check-out and the contact of your host (name, phone, email, address, booking) are right on the trip page.
- **Trips & Packing Lists:** Alltagshub works out when to leave. It counts back from your arrival with the traffic at that hour, breaks, and extra time around school holidays and public holidays. For the way back it tells you when you will be home. This needs the free integration Waze Travel Time in Home Assistant. An administrator sets it up from the trip page.
- **Trips & Packing Lists:** Whoever is on a trip counts as away for that time: no tasks, no meals, no work from home. If the trip changes, this changes with it.
- **Trips & Packing Lists:** The trip page shows meals planned for days when nobody is home and food that goes off before you are back. One tap takes the meals off the plan or puts the food on your list.
- **Trips & Packing Lists:** Is somebody entered as away without a trip? Alltagshub suggests one with these days and people. **Plan a Trip** is also right beside the entry in Home Office & Time Off.

### Improved

- **Trips & Packing Lists:** Adding something to the list now opens a window that asks what, for whom and how many. You can add several things in a row.
- **Trips & Packing Lists:** Waze stands beside Google Maps and Apple Maps.
- **English:** Headings, buttons and menus are in Title Case everywhere, explanations and questions are normal sentences. The README and the guide follow the same rule.

### Fixed

- **Trips & Packing Lists:** The hint for missing map pictures no longer gets lost when the page updates at that moment.
- **School & Uni:** "Breaks" between lessons is no longer translated as holidays.

### Under the hood

- A new rule for capital letters in the design rules, with a test for code, README and guide.
- New tests for the departure time, the days away and the suggestions, also inside Home Assistant.

## 0.92.0-beta.6

Trips now show where exactly you are going: with the address, a map and the route in your map app.

### New

- **Trips & packing lists:** Enter the accommodation and the exact address and see it on the map. The address is sent to OpenStreetMap only when you tap search. Map pictures need Home Assistant 2026.12 or later.
- **Trips & packing lists:** Google Maps and Apple Maps open the route with one tap. Waze and the route home are under the three dots.
- **Trips & packing lists:** Room for the time you leave, check-in and check-out, phone, booking number and a link. The address, phone and booking number are on the printed list, too.
- **Start page:** On the day you leave, the trip widget holds the buttons for the route.

### Improved

- **Trips & packing lists:** The page has a new order, with days to go, progress and map at a glance. On a computer the entries now stand in two even columns.
- **Calendar:** Trips show the accommodation and the address as the location.
- **Wall display:** A weather warning says what the number means, for example "Warning level 2: Storm" instead of "2 · Storm".

### Fixed

- **Side bar:** On wide screens the header no longer covers the top corner of the open side bar.

### Under the hood

- New tests for the address search, the map, the routes and the view without map pictures.

## 0.92.0-beta.5

The first start is now a few short questions. Alltagshub switches on what fits your answers, and your home is ready to use right away.

### New

- **Setup:** You say how you live: alone, as a couple, with family or in a shared flat. The suggestions follow from that. Living alone, you get no kitty and no polls.
- **Setup:** Tap what belongs to your everyday life, such as a car, a pet, school, working from home, medicines or trips. Only then do the questions that go with it appear.
- **Setup:** Vehicles, pets, timetables, days at home, home maintenance and things you share are created along the way. Lease or loan details can wait.
- **Setup:** An overview shows what will be switched on before anything is saved. **Skip the rest** takes you there at any time.
- **Start page:** Everyone else in the home gets a short hello on their own device, with the three places that matter first.

### Improved

- **Setup:** The first day starts with two small tasks instead of a full list. Children who already help only get tasks that suit them.
- **First steps:** At most five steps count, and what you told the setup is already ticked off. Every module now has a first step.
- **Vehicles:** A leased or financed car can exist without its contract. **Enter** adds the details later.
- **Settings:** **How you live** now also offers living alone.

### Fixed

- **Setup:** After a lost connection, a second try no longer starts over. Your answers stay and nothing is created twice.
- **Setup:** Starter tasks are now saved in your language, not only in German or English.

### Under the hood

- **Tests:** The setup is checked for all four kinds of homes. A test also makes sure that every module can be reached.
- **Going back:** Version 0.91.0 still starts with the data of this version.
- **Languages:** All new texts are available in all nine languages.

## 0.92.0-beta.4

Your task list is tidier, and what is due tomorrow can be done today. This version also takes care of the findings of an external review.

### New

- **Tasks:** You see what is due tomorrow and can tick it off today. With little left to do, the start page offers it too.
- **Tasks:** What the others have to do today is folded away below your own list.

### Improved

- **Tasks:** Finished tasks are folded away. A tap shows the last 10, and more if you want them.
- **Tasks:** The checklist now clearly belongs to its task instead of sitting in a box of its own.
- **Tasks:** After creating a task, you see at once who has it and when.
- **Receipts:** If items and total do not match, you see the difference and decide yourself. Before, Alltagshub filled it in as an adjustment, which could hide a misread price.
- **Receipts:** A missing date, total or item is named right away.
- **Shopping list:** Without a connection, 100 changes can wait. When that is reached, one clear message says so, and what you typed stays.
- **Side bar:** The page you are on stays in view when the window gets lower, and long account names fit.

### Fixed

- **Tasks:** A weekly task without a fixed day could be up on Sunday and again on Tuesday. Now it starts on the day you choose, with at least five days in between.
- **Backup:** After importing a backup, old reminders are no longer sent again.
- **Backup:** Checklists that complete their task keep doing so after an import.
- **Phone:** The field you type in stays visible when the keyboard opens on small screens and in landscape.
- **Phone:** Day names under Booking and the week in the meal plan have enough room on very narrow screens.

### Under the hood

- **Children:** The child view no longer asks for a start page layout it is not allowed to have.
- **Build:** The release package can also be built on Windows. Reading photos and PDFs on a system without memory limits now says clearly that it is not possible there.
- **Going back:** Version 0.91.0 still starts with the data of this version. A task you did a day early can show up there once more on its original day.
- **Languages:** All new texts are available in all nine languages.

## 0.92.0-beta.3

Menus and settings are easier to find your way around in, above all on a computer. Every module now says in one sentence what it is for.

### Improved

- **Settings:** The modules are sorted into groups such as Kitchen & shopping, Living together and Health. Each one has a symbol, a clear name and one sentence that explains it.
- **Menus:** Side bar, phone menu and setup follow the same groups. Trips, home office and school have their own group, and so do health and living together.
- **Side bar:** Collapsed, it shows only symbols in groups, without a scrollbar next to them. The name appears as soon as you point at a symbol. Settings and your name always stay visible at the bottom.
- **Side bar:** It keeps its place when you change the page and always shows the area you are in.

### Fixed

- **Start page:** On a computer the gap between the hints and Progress & goals was missing.
- **Setup:** On a computer the setup no longer leaves an empty column on the left and is easier to read.

### Under the hood

- **German name:** Booking is now called "Reservieren" in German, because "Belegen" was hard to understand.
- **Languages:** All new texts are available in all nine languages.

## 0.92.0-beta.2

A packing list that knows where you are going, and a private diary for blood sugar, blood pressure and pulse. Both are optional and start switched off.

### New

- **Trips & packing lists:** Say when you leave, who comes along and what you are up to. Alltagshub suggests what every person has to take, in amounts that match the nights and with the weather in mind.
- **Trips & packing lists:** Start from a trip in the calendar, a to-do list of Home Assistant, an earlier trip or your own template.
- **Trips & packing lists:** Everything to do before leaving and after coming home, with a check which windows, doors, locks and lights at home are still open or on.
- **Trips & packing lists:** Hide a present so that only you see it. Children tick off their own suitcase in the child view.
- **Health readings:** A diary for blood sugar, blood pressure and pulse. A plan says when to measure, eat or take insulin, reminds you and ticks itself off when you measure.
- **Health readings:** When a value is too low or too high, you see at once what to do, when to measure again and when to see a doctor or call for help. Your own emergency plan stands at the top.
- **Health readings:** Values can come from sensors in Home Assistant, from its history or from a CSV file. History, charts and a report for the practice are included.
- **Health readings:** Only the person and those they choose see the diary. It is a diary, not a medical device and not monitoring. Keep the alarms of your own device on.
- **Start page and wall display:** Widgets for both, and a card for the next trip on the wall display.
- **Home Assistant:** Calendar and packing list of the next trip as entities, and the actions `add_packing_item` and `log_reading`.

### Fixed

- **Cycle:** You can record the last day of your period, for today, yesterday or any other day, and change it later.

### Under the hood

- **Languages:** All new texts are available in all nine languages.
- **Tests:** New tests for trips, health readings and reading CSV files, and for the new pages in all nine languages.
- **Going back:** Version 0.91.0 still starts with the data of this version. The new areas are simply missing there.

## 0.92.0-beta.1

Alltagshub now fits shared flats and couples, not just families. Split what you spend, book the washing machine, vote on things and keep house rules in one place. All of it is optional.

### New

- **Setup:** Choose how you live: family, couple or shared flat. The areas that fit are suggested, and a shared flat reads without family words. You can change it later under Settings, Modules.
- **Kitty:** See in one line who owes whom. Add an expense with a few taps, split it your way, and let rent or power enter themselves. As few payments as possible settle everything.
- **Receipts:** One switch puts the purchase into the kitty. Mark single items that are only for one person.
- **Pantry and shopping list:** Say who something belongs to. Own food does not count for recipes and warnings, and "just for me" items stay out of the shared bill.
- **Booking:** Washing machine, bathroom, parking space or living room. See what is free, book now with one tap or choose a time, every week if you like. Every place has its own calendar in Home Assistant.
- **Polls:** Ask a question and everybody votes, on the phone or on the wall display. With an end, several answers or in secret if you want.
- **Board:** House rules, contacts, Wi-Fi with a QR code, and meter readings with your use per day.
- **Moving in & out:** One flow for tasks, kitty, own supplies, deposit and access.
- **Wall display:** New cards for booking, polls and the board.
- **Start page:** Widgets for kitty, booking, polls and the board.

### Improved

- **Who may do what:** The app and the guide say openly what administrators of Home Assistant see and change.

### Under the hood

- **Languages:** All new texts are available in all nine languages.
- **Tests:** New tests for the rules of the kitty, bookings, polls, board and moves, and for all new pages in German and English.
- **Going back:** Version 0.91.0 still starts with the data of this version. The new areas are simply missing there.

## 0.91.0

Alltagshub gets a new, calmer look, a page for school and university, days at home that count when tasks are shared out, and a wall display you set up in a few steps. It opens faster and keeps your calendar, Tandoor and Grocy up to date.

### New

- **New look:** Fewer frames, larger headings and the same order on every page, in all colours, light and dark. A house greets you on the start page, and every finished task switches on another light.
- **School & uni:** Timetable with alternating weeks, cancelled lessons and what to pack, homework, tests with a study plan, grades, parents' evenings and days off. Also as a widget, on the wall display, in the calendar and on your Home Assistant dashboard (#234).
- **Calendar:** Add, change and delete events right here. Changes go back to Apple Calendar (iCloud), other CalDAV calendars and local calendars.
- **Calendar:** An event over several days is one continuous bar. Pull its end to make it longer.
- **Home office & time off:** Enter usual days or set them every week. You choose which tasks go first to whoever works from home. Time off at home and trips are two different things now.
- **Call in sick:** Two taps, and your tasks go to the others.
- **Swap tasks:** Ask somebody to swap or to take over. The plan only changes once they agree.
- **Got a moment?** Tap 15, 30 or 60 minutes and see which tasks fit.
- **Full week:** You hear early when this week or the next one gets too full. Every open task tells you why it went to you.
- **Undo:** Works for the shopping list, the pantry, meals and reminders, and when you skip, move or hand over a task.
- **Badges:** 18 badges with pictures of their own for you and your children.
- **Shopping list:** See roughly what the shopping costs and where it is cheaper, with prices from your own receipts.
- **Pantry:** Alltagshub works out from your own records how long something lasts and suggests how much to buy.
- **Meal plan:** Plan breakfast too, if you like. A cooking plan gets every dish ready at the same time.
- **Recipes:** Everybody gives their own stars.
- **Tandoor and Grocy:** Connect them once. New recipes follow on their own, and your stock stays up to date in both places.
- **Vehicles:** Financed, leased or paid: term, rate and distance in one place, with a forecast and a list for the return.
- **Pets:** Your vet with phone, address, opening hours and emergency number, on the card for the sitter too.
- **Dictation:** Speak instead of type for the shopping list, tasks, meals and events. It uses the speech recognition set up in Home Assistant and needs a secure address (https).
- **Wall display:** Choose what it is for, and it is ready. The tablet opens it with a QR code.
- **Wall display:** New cards for timetable, waste collection, note, countdown and devices. Other cards in the morning and evening, a dark screen when nobody is there and protection against burn-in.

### Improved

- **Start:** The first start loads far fewer and smaller files, and a first picture appears right away. If something fails, you see why and can try again.
- **Tasks:** A tick shows at once, even without a connection. It is sent later with the time you tapped.
- **Tasks:** Repeating is one tap: one time, daily, weekly, monthly, yearly or after completion. One sentence tells you the next dates.
- **Tasks and calendar:** Overdue rows give the name the whole line. The buttons stand in order next to or below it, on every screen size.
- **Fewer questions:** Deleting something from the shopping list, the pantry or the meal plan no longer asks first. You can take it back instead.
- **Pantry, inventory and home maintenance:** Calm rows with search and filters. Rare actions wait behind ⋯.
- **Integrations:** Every connection has its own row with its state, sorted by topic.
- **Customize start page:** All tools in one row, templates with a clear preview.
- **Weather:** Also works with services that only have hourly values or values for day and night.
- **This device:** If the browser forgets your settings for this device, they come back from your account in Home Assistant.
- **Small phones:** Buttons and filters no longer break inside a word and share the width evenly.

### Fixed

- **All pages:** The thick frame around a button no longer appears after a tap. Whoever uses the keyboard still sees it.
- **All pages:** A page stays where it is while you type and when it updates itself. A tap no longer gets lost at that moment.
- **Vehicles and shopping list:** A receipt over 100 no longer loses its first digit.
- **Pantry:** "Review restocking needs" no longer counts expired food as stock.
- **Start:** Very old records without a name no longer keep the app from opening.
- **Header and bottom bar:** They no longer slide under the clock of the phone or cover buttons.
- **Tandoor and Grocy:** A connection survives when Home Assistant reloads Alltagshub in the middle of an update.

### Under the hood

- **Way back:** 0.90.5 can still read your data. If you save the general settings there, time off at home, sick days and the breakfast choice are lost.
- **Previous look:** It stays in the code for an emergency and is still tested.
- **Website:** A product website with a demo to click through can be built from the repository.
- New tests cover pages on phones, tablets and computers, records from early versions, the start, and Tandoor, Grocy and CalDAV with a running Home Assistant.
- All new texts are available in nine languages.
- The steps from 0.91.0-beta.1 to beta.15 are listed below.

## 0.91.0-beta.15

The fifteenth pre-release tidies up the start page editor on phones and makes small corrections after the speed-up in beta.14.

### Action needed

- **Before you test:** Create a backup in Home Assistant. You can go back to 0.90.5. But saving the general settings there loses time off at home, sick days and the breakfast choice.

### Improved

- **Customize start page:** On a phone all four tools stand in one row, and the bar reaches from edge to edge. It stays below the header while you scroll. Templates show two in a row with a clear preview. On larger screens you see at a glance which widget size is chosen.
- **Tasks:** Open, completed and remaining effort stand in a calm card below the title. A bar shows how far you are.
- **Calendar:** The button at the top now says **+ Event** on phones too, not just a plus sign.

### Fixed

- **Start page:** The gap above "Progress & goals" is as wide as all the others.
- **Tasks:** "Undo" shows at once again. In beta.14 the page followed a moment later.
- **Taps:** A tap no longer gets lost when the page draws itself again at that very moment, for example right after opening.

### Under the hood

- **Website:** The website gets a privacy page and a legal notice. Name and address come from the repository settings and are not part of the code.

## 0.91.0-beta.14

The fourteenth pre-release opens faster and reacts faster when you tick off tasks.

### Action needed

- **Before you test:** Create a backup in Home Assistant. You can go back to 0.90.5. But saving the general settings there loses time off at home, sick days and the breakfast choice.

### Improved

- **Start:** The start page is complete sooner. Calendar, holidays, medicine and messages are now drawn together instead of one after the other.
- **Tasks:** The tick shows at once. The rest of the page follows a moment later, which helps on older phones and tablets.

### Under the hood

- **Website:** The demo also runs in a folder of any name.

## 0.91.0-beta.13

The thirteenth pre-release lets you add events from Alltagshub and sends them back to your calendar, for example Apple Calendar. It also keeps Tandoor and Grocy connected.

### Action needed

- **Before you test:** Create a backup in Home Assistant. You can go back to 0.90.5. But saving the general settings there loses time off at home, sick days and the breakfast choice.

### New

- **Calendar:** "+ Event" is at the top of every view and in the quick menu. A title is enough.
- **Calendar:** Tap an event to open it. Changes and deletions now also go back to Apple Calendar (iCloud) and other CalDAV calendars. Series and events with invited people can be viewed here and are changed in the calendar app.
- **Calendar:** Alltagshub explains step by step how to connect Apple, Google or a local calendar.
- **Tandoor:** Connect Tandoor once, and new and changed recipes follow on their own.
- **Grocy:** Connect Grocy once and your stock stays up to date. If you like, what you use up or buy again here is booked in Grocy too.

### Improved

- **Tandoor and Grocy:** Both work inside your home network without https. You see what will be added before anything happens.
- **Vehicles:** Before saving, Alltagshub asks if the price per litre is far from your last fuel ups.

### Fixed

- **Vehicles:** A fuel receipt over 100 no longer loses its first digit. 100.42 stays 100.42, not 00.42. The amount is checked against quantity and unit price.
- **Shopping list:** The same correction applies to supermarket receipts.

### Under the hood

- **Website:** The website gets a demo to click through: the real app with an invented family, running in the visitor's browser only. A new test makes sure that it keeps working.
- New tests with a running Home Assistant cover Tandoor, Grocy and CalDAV. Both connections were also tried with real Tandoor and Grocy servers and a real CalDAV server.

## 0.91.0-beta.12

The twelfth pre-release opens faster, tidies up pantry and inventory, and gives school and university one place of their own.

### Action needed

- **Before you test:** Create a backup in Home Assistant. You can go back to 0.90.5. But saving the general settings there loses time off at home, sick days and the breakfast choice.

### New

- **School & uni:** Timetable, homework, tests, study plan, grades and parent meetings now live on one page with one switch.
- **School & uni:** Bring along what you entered in the family area. Upcoming tests, homework, parent meetings and school dates come with the lessons. Grades and notes stay private.
- **Pantry:** "+ Stock" is at the top like on every other page. One tap shows what is low, runs out soon, is about to expire or is frozen.

### Improved

- **Start:** Alltagshub loads far fewer and smaller files. The first start on a phone is about a quarter faster on mobile data, and a first picture appears right away.
- **Start:** If loading fails, you see why and can try again.
- **Pantry:** Every item is one row with name, place, best-before date and quantity. Rare actions wait behind ⋯.
- **Inventory:** The list is calmer, with search and categories above it and "+ Item" always at the top.
- **Home maintenance:** Entries sit close together with the due date first. Large gaps on phones are gone.
- **Projects:** Finished steps are crossed out, and a small pencil replaces the wide "Edit" button in every row.
- **Calendar:** Giving a task back now waits behind ⋯ instead of standing beside every task.
- **Start page:** When today's appointments are over, it says so instead of "No appointments today".
- **Settings:** Breakfast is no longer listed as a module. You find it in the meal plan under ⋯.
- **Family:** A child profile no longer has its own buttons for school. It leads to School & uni. Entries you already made stay where they are.

### Fixed

- **Pantry:** "Review restocking needs" no longer counts expired food as stock. Milk past its date now shows up there too.

### Under the hood

- The release package contains the interface as a few packed files. The readable files stay in it as a fallback.
- README and user guides describe the new look, with fresh pictures and clear headings.
- A product website in German and English can be built from the repository (`tools/build-site.mjs`).
- All new texts are available in nine languages.

## 0.91.0-beta.11

The eleventh pre-release brings the new look to everybody. Repeating tasks and the integrations are much easier to understand, and breakfast gets its own place in the meal plan.

### Action needed

- **Before you test:** Create a backup in Home Assistant. You can go back to 0.90.5. But saving the general settings there loses time off at home, sick days and the breakfast choice.

### New

- **Meal plan:** Under ⋯ you can now always plan breakfast. It is off until you want it.

### Improved

- **Design:** Everybody now sees the new look, there is nothing to switch on. Your colours and your data stay as they are.
- **Tasks:** Repeating is now one tap: one time, daily, weekly, monthly, yearly or after completion. One sentence tells you the next dates.
- **Tasks:** Rare rules wait under "More scheduling rules". Your existing tasks keep their rhythm.
- **Integrations:** Every connection has its own row with its state, sorted by Home Assistant, artificial intelligence, vehicles, recipes and pantry.
- **All pages:** The coloured + button and the distances below the title are the same everywhere.
- **Calendar:** Room and person no longer stick together below an entry.
- **Shopping list:** The rows have more air on the phone.

### Fixed

- **Tasks:** The button that discards a draft is readable again.
- **Tasks:** "More details" opens at the top. The way back no longer hides behind the header.
- **Shopping mode:** The bar no longer slides over the header and the clock of the phone.
- **Recipes:** The rating stars no longer sit in grey boxes.
- **Messages:** The bar at the bottom no longer covers the edge of the text field.
- **Meal plan:** Screen readers no longer announce "Set up AI" as locked.

### Under the hood

- The previous look stays in the code for an emergency and is still tested.
- The browser tests now check the new look first.
- All new texts are available in nine languages.

## 0.91.0-beta.10

The tenth pre-release repairs the start. In 0.91.0-beta.9 Alltagshub stayed closed in homes that have used the pantry for a long time.

### Action needed

- **If Alltagshub shows "Unknown error":** Install this version and restart Home Assistant. Nothing is lost, your data was only not shown.
- **Before you test:** Create a backup in Home Assistant. You can go back to 0.90.5. But saving the general settings there loses time off at home and sick days, as with the last pre-releases.

### Improved

- **Start:** If Alltagshub cannot open, the page says so in plain words, offers a button and tries again on its own.
- **Start:** If a single part fails, for example a price or a suggestion, everything else still opens.
- **Reminders:** If one kind of reminder fails, all the others still arrive.
- **Vehicles:** Four and more vehicles stay in one row on the phone that you can swipe.

### Fixed

- **Start:** Old pantry records without a name no longer keep the whole app closed.
- **Old records:** Receipts, vehicles and tasks from early versions no longer cause errors when a detail is missing.
- **Menu:** The switch for the new design no longer shows a huge icon while nothing is loaded.
- **Working from home:** The row of a person no longer breaks apart on wide screens.

### Under the hood

- New tests open the app with records from earlier versions, so that this cannot happen again unnoticed.
- Every field of the stored data was removed once in a test run and compared with 0.90.5.
- All new texts are available in nine languages.

## 0.91.0-beta.9

The ninth pre-release helps you share the work: swap tasks, see full weeks early, compare shops and get every dish ready at the same time.

### Action needed

- **Before you test:** Create a backup in Home Assistant. You can go back to 0.90.5. But saving the general settings there loses time off at home and sick days, as with the last pre-releases.

### New

- **Swap tasks:** Ask somebody to swap a task or to take it over. The plan only changes once they agree.
- **Full week:** Alltagshub tells you early when this week or the next one gets too full, on Sundays in your daily message, too.
- **Shopping list:** See roughly what the shopping costs and what is already in the cart, with prices from your own receipts.
- **Where is it cheaper?** Compares your shops and says whether one is enough or two are worth it.
- **Everything ready together:** Say when you want to eat. Alltagshub works out what to start when and tells you in time.
- **Recipes:** Everybody gives their own stars. The library shows the average.
- **Wall display:** Wakes up when somebody stands in front of it and goes black when nothing moves, if you like.
- **Wall display:** Shows only the tasks of those who are home, and single cards only when certain people are there.
- **Wall display:** Protects the screen against burn-in.

### Improved

- **Tasks:** A tick shows at once, even without a connection. It is sent later with the time you tapped.

### Under the hood

- New tests for swaps, full weeks, prices, the cooking plan, ratings, ticks without a connection and the wall display.
- All new texts are available in nine languages.

## 0.91.0-beta.8

The eighth pre-release helps when somebody is ill, when you only have a few minutes and when you tapped the wrong thing.

### Action needed

- **Before you test:** Create a backup in Home Assistant. You can go back to 0.90.5. But saving the general settings there loses time off at home and sick days, as with the last pre-releases.

### New

- **Call in sick:** Two taps and your tasks go to the others. What always belongs to you appears for them under Help wanted. Streaks go on afterwards.
- **Got a moment?** Tap 15, 30 or 60 minutes under Tasks and see what fits.
- **Why me?** Every open task tells you why it went to you, with the minutes behind it.
- **Real durations:** If a task usually takes longer or shorter than entered, administrators get a suggestion. Nothing changes on its own.
- **Pantry:** Alltagshub works out from your own records how long something lasts, shows what runs out soon and suggests how much to buy.
- **Undo:** Works for the shopping list, the pantry, meals and reminders, and when you skip, move or hand over a task.

### Improved

- **Fewer questions:** Deleting something from the shopping list, the pantry or the meal plan no longer asks first. You can take it back instead.
- **Speed:** The browser needs clearly less time to work out the design of a page, most of all on older phones.
- **Messages:** A note at the bottom goes away when you change the page and covers nothing there.

### Fixed

- **Taps:** A tap while the app was quietly refreshing did nothing. Now it counts.
- **Receipts and recipe photos:** Reading a photo could get stuck in Safari. Alltagshub notices this and starts reading again on its own.
- **Working from home:** Days when you are away or ill are marked in the week in both designs.

### Under the hood

- New tests measure how fast the app opens and that nothing moves while it does.
- New tests for undo, sick days, durations and the pantry forecast.
- All new texts are available in nine languages.

## 0.91.0-beta.7

The seventh pre-release knows whether your car is paid, financed or leased, and tells you early whether the distance will last.

### Action needed

- **Before you test:** Create a backup in Home Assistant. You can go back to 0.90.5 and your contracts stay as they are. But saving the general settings there loses time off at home, as with the last pre-releases.

### New

- **Vehicles, leasing:** Enter lease start, term and agreed distance. You see how much is used, how much is left per month and where you end up at the end, with an estimate of the extra cost.
- **Vehicles, financing:** Monthly rate, remaining amount, final payment and the end of the contract in one place.
- **Return of a leased car:** A reminder in good time and a list to tick off, from the appointment to the second set of wheels.
- **Odometer:** Enter it without a fuel up. If the number does not match the other entries, you hear about it right away.

### Improved

- **Privacy:** Only admins see what the car costs, unless they share the amounts with all adults.
- **Start page:** The Vehicles widget tells you when you will probably drive too far.

### Under the hood

- New tests for the forecast, the contract, permissions and the backup.
- A browser test no longer fails in Safari because of an invisible line break.
- All new texts are available in nine languages.

## 0.91.0-beta.6

The sixth pre-release brings badges with their own pictures, and a timetable that knows parents’ evenings, closing days and substitutes.

### Action needed

- **Before you test:** Create a backup in Home Assistant. You can go back to 0.90.5 and your timetables stay as they are. But saving the general settings there loses time off at home, as with the last pre-release.

### New

- **Badges:** Every badge now has its own picture. The shape shows what it is about, the colour how rare it is. You see the latest ones and those that are close, and children see theirs in their view.
- **Timetable:** Enter parents’ evenings, school trips and projects with time, room, note and reminder, for several days too. The lessons of the day stay.
- **Days off for several children:** Enter a closing day once and tap everybody it is for. You get one message for all of them.
- **Calendar:** Days off, tests and school dates of the timetable are in the family calendar. You can switch that off for each timetable.
- **Dashboard card:** Show the timetable on your own Home Assistant dashboard, for one day or the week, for one person or for all.

### Improved

- **Substitutes:** A changed lesson says who stands in for whom, in the plan, in the message and on the wall display.
- **Teachers:** New timetables show teachers right away. An existing one keeps its setting, you find it under Details, visibility and reminders.
- **Several days off:** They are one entry in the calendar that Home Assistant gets from the timetable.

### Under the hood

- New tests for badges, school dates, days off for several children, the family calendar and the new card.
- All new texts are available in nine languages.

## 0.91.0-beta.5

The fifth pre-release is quicker on phones, takes what you say by microphone and knows whether you are off at home or away.

### Action needed

- **Before you test:** Create a backup in Home Assistant. You can go back to 0.90.5. But if you save the settings there, time off at home is lost and has to be entered again. Trips and the details of your vet stay.

### New

- **Dictation:** Speak instead of type for the shopping list, tasks, meals and events, on your phone and on the wall display. You see the text before anything is saved. It uses the speech recognition set up in Home Assistant and needs a secure address (https).
- **Time off:** Enter it on the page Home office & time off. At home means no work from home but tasks and meals as usual. Away means no tasks either.
- **Pets:** Enter your vet with phone, address, opening hours and emergency number. It is on the card for the sitter, too.
- **Calendar:** An event over several days is one continuous bar. Pull its end to make it longer.
- **Timetable:** The plus on Grades takes a grade directly, without entering a test first.
- **Wall display:** See a template with your own data before you create the display.

### Improved

- **Shopping list on phones:** Tools share one row, so your items come up sooner. The start of each row ticks the item, and all buttons are big enough for a thumb.
- **Long shopping lists:** With 500 items, ticking and scrolling stay quick, and the page keeps its place.
- **Meal plan on phones:** Recipe and people share one line, so more days fit on the screen.
- **Faster start:** Timetable, pets, time off and the large item catalogue load after the start page. Changing pages takes less work, too.
- **Timetable:** Switching the person keeps the day and the part. Today stays within reach while you scroll.
- **Buttons:** On more pages one button leads. The plus says what it adds when there is room.
- **Wide areas:** A soft edge shows that there is more to the side.
- **Weather:** Also works with services that only have hourly values or values for day and night.
- **This device:** If the browser forgets your settings for this device, they come back from your account in Home Assistant.

### Fixed

- **Tasks:** The page no longer jumps to the top while you type.
- **All pages:** On iPhone and iPad a page stays where it is when it updates itself. Safari used to go back to the top.
- **Bottom bar:** It no longer covers buttons at the end of a page on small phones.
- **Keyboard:** The focus stays on the same control after a change.
- **Wall display:** The QR code says when it is loading or cannot be loaded, and the address stays usable.
- **Start page in the new look:** The string of lights no longer covers the title, and there is only one menu with three dots.
- **Small phones:** Titles and filters are no longer cut off or broken inside a word.
- **Members in the settings:** The date fields line up.

### Under the hood

- New tests for covered buttons, sizes of tap areas, a list with 500 items, page changes that are laid out only once, and pages that load later.
- The way back to 0.90.5 was checked with a copy of the test data.
- The first screen loads 98 instead of 101 files and about a tenth less data.

## 0.91.0-beta.4

The fourth pre-release brings a timetable for school and university, days at home that count when tasks are shared out, and a wall display you set up in a few steps.

### Action needed

- **Before you test:** Create a backup in Home Assistant. You can go back to 0.90.5 and your timetables stay. But if you save the settings in 0.90.5, days at home entered per week and the choice of tasks for people at home are lost.

### New

- **Timetable:** A page of its own for school, training and university. Alternating weeks, cancelled and changed lessons, days off and what to pack. A table or a calendar file can be brought in (#234).
- **Tests and exams:** Enter what is coming up. The study plan spreads the material over the days before, and grades give an average per subject, weighted by ECTS for university.
- **Timetable everywhere:** A widget for the start page, a view for children, a card on the wall display, a calendar in Home Assistant and reminders on the phone. You decide who sees what.
- **Working from home:** Everybody has usual days or sets them new every week. Single days change with a tap. You choose which tasks go first to whoever works from home.
- **Setting up a wall display:** Choose what the display is for, and it is ready. After that there are five clear areas with a picture of your display, and the tablet opens it with a QR code.
- **New cards on the wall display:** Timetable, waste collection, note, countdown and devices, which you can switch with a tap if you like.
- **Morning and evening:** The wall display shows other cards at certain times.

### Improved

- **Wall display:** Calm surfaces, finished tasks in one line, and full cards say how much is left.
- **Picture frame:** You pick the photo folder instead of typing an address. You decide how long a photo stays and can start with photos right away.
- **Dimmer at night:** Start, end and brightness are up to you.
- **Spritmonitor:** The connection is now under Settings, Integrations. The vehicle page takes you there as long as nothing is connected.

### Fixed

- **Wall display:** The chosen position for the clock and details is visible in the current look, too.
- **Settings:** The search jumps to the start of a long page instead of its middle.

### Under the hood

- New tests for timetable, working from home and wall display, also against a real Home Assistant. Every page test now checks that no left-overs from the code appear in the text.
- The way back to 0.90.5 was checked with a copy of the test data.

## 0.91.0-beta.3

The third pre-release makes the pages of the new look agree with each other: the same head everywhere, short number lines and rows instead of scattered buttons.

### Action needed

- **Before you test:** Create a backup in Home Assistant. This version does not change how your data is stored, so you can go back to 0.90.5.

### Improved

- **All pages in the new look:** The three dots stand at the same place beside every title. Customizing the page is in there too, so there is no longer a gear on some pages and dots on others.
- **Numbers:** Tasks, shopping list, pantry and home maintenance show their numbers as one short line. When everything is zero, the line disappears.
- **Meal plan, start page, pets and more:** Further actions are rows with an arrow instead of grey buttons next to and below each other.
- **Notifications:** Every entry is one row. Planning a reminder and other actions are behind the three dots.
- **Wall display:** You start it from a labelled link in the greeting. On a phone held upright it is behind the three dots.
- **Settings:** Explanations stand below the heading as text. The colour themes are compact tiles with a check on the active one.

### Fixed

- **Header:** On iPhones it no longer slides under the clock and battery when you scroll.
- **Settings:** The info button no longer covers the text of a heading.
- **Tasks and calendar:** The three dots and the clock sit at the height of the title.
- **Statistics, achievements, inventory:** Loose numbers and centred texts follow the same edges as everything else.
- **Bottom bar:** An entry no longer stays grey after you tapped it.

### Under the hood

- The style sheet of the new look is attached once instead of after every change, so pages are drawn faster.
- New browser tests check the head of every page, the rows for further actions, the header below the status bar and the way into the wall display.

## 0.91.0-beta.2

The second pre-release rebuilds the base of the new look. Everything on a page now shares the same edges and distances.

### Action needed

- **Before you test:** Create a backup in Home Assistant. This version does not change how your data is stored, so you can go back to 0.90.5.

### New

- **Header:** The logo with the name and the switch for light and dark are back at the top on phones, and the header stays in place while you scroll.

### Improved

- **All pages in the new look:** Text, fields, lines and arrows start and end on the same edges. Quiet panels with equal gaps replace the loose lines.
- **Rows that open:** They look the same everywhere, with the name on the left and the arrow on the right.
- **Today:** An own arrangement of the start page uses the same panels as all other pages, and the house lights up there too.
- **Dark mode:** You can see at a glance which tab is selected.

### Fixed

- **Today:** The greeting is no longer squeezed when a seasonal design such as New Year is active. The figures stand next to the house instead of over the text.
- **Wall display:** On a phone held sideways, time, date, display and person share one line. Tasks and appointments get the space.
- **Wall calendar:** On phones the people sit in one row you can swipe.
- **Finances, family, recipes and child view in the new look:** Buttons, headings and pictures no longer stick out or sit off the edge.
- **Menus in the new look:** An open menu lies above the greeting, and long page titles stay on one line on small phones.

### Under the hood

- New browser tests check edges and gaps on the pages, the greeting with every seasonal design and the wall display on a phone held sideways.

## 0.91.0-beta.1

A pre-release for testers with a new, calmer look for all pages. It is off by default, and you can switch between the new and the previous look at any time.

### Action needed

- **Before you test:** Create a backup in Home Assistant. This version does not change how your data is stored, so you can go back to 0.90.5.

### New

- **New look:** Choose Try the new look in the menu at the top right. It applies to this browser only, everyone else keeps the previous look. All colours, light and dark and the seasonal themes work with it.
- **Today:** A house stands at the top. Every finished task switches on another light.
- **Family:** People stand at the top, their week follows below. Everything new goes in through one button.
- **Finances:** The page starts with what is left until the end of the month. Rarely used sections wait in rows that open.
- **Child view:** A tree house in the colours of the chosen design and the next task large below it.

### Improved

- **All pages in the new look:** Fewer frames, larger headings and more room for content. Every function is still there, some moved behind the three dots.

### Under the hood

- The version tool, the tests and the versioning guide know pre-releases.
- A browser test compares the functions of every page in both looks and checks contrast in light and dark.

## 0.90.5

The pets page gets tidier, and a photo can be added with one tap. An audit of the whole app also removed small flaws in layout and translations.

### Improved

- **Pets:** Tap the picture in the profile to add or change the photo. It is saved at once. Before, this was hidden in the menu under Edit profile.
- **Pets:** The buttons for the first vaccination, worming and other appointments are the same width. The answers for bleeding fill whole rows, and the list below is now called Signs.
- **Cycle, pets, medicines, to-dos and connected homes:** The distances between cards are the same as on all other pages.
- **Shopping list:** The overview of open and checked items is now called List by category. There were two sections called Shopping statistics before.

### Fixed

- **Pets:** The explanation of how Alltagshub calculates sits in a card. The arrow no longer sticks out, and links have the right colour.
- **Languages:** Words with two meanings are translated correctly. In French, Spanish and other languages petrol was a colour and a light flow was called bright.
- **Progress hub:** The level no longer stretches across the card on a wide screen, and one task is called one task.
- **Three-dot menus:** The menu closes after you choose something. Before, it could cover what had just opened, for example the search in messages.
- **Search:** The two fields are at the same height on a wide screen.
- **Shopping list:** On a wide screen the amount stays on the right when an item comes from a recipe.

### Under the hood

- Bank statements with a document type definition are refused wherever it stands in the file.
- A broken request for a wall display picture gets a clear answer and no longer leaves an error in the log.
- Choosing a photo is tested in the browser and with Home Assistant, also when the page is drawn again in the meantime.

## 0.90.4

The pets page can now be switched on in the settings. In 0.90.3 its switch was missing.

### Improved

- **Settings:** The search also finds areas that are switched off, for example with "dog", "pills" or "chat", and takes you straight to the switch.

### Fixed

- **Pets:** The switch was missing under Settings, Modules & time tracking. It is there now.

### Under the hood

- A new test takes the whole way through the settings and checks that every area has its switch.

## 0.90.3

Pets get a page of their own. Everybody sees whether food and walks are done, what is coming up at the vet, how long the food lasts and when the dog is in heat.

### New

- **Pets:** One profile per animal with photo, fixed times for food, walks and pills, and one tap to tick them off. Everybody sees who did it. If there was food in the last three hours already, Alltagshub asks first. Switch it on under Settings, Modules.
- **Pets:** A small tracker for the heat of a female dog. It shows the day and the rough fertile days, estimates the next one and reminds you of warning signs in the weeks after. Start page, wall display and child view say to keep her on the lead. It is an estimate and not suitable for preventing a pregnancy.
- **Pets:** Vaccination, worming, tick protection and vet visits with reminders, and the weight over time.
- **Pets:** The food stock says how many days it lasts and can put new food on the shopping list by itself.
- **Pets:** A card for the sitter with food, habits, vet and your number, to share, copy or print. You choose what goes on it.
- **Pets:** Costs per year for food, vet, insurance and accessories.
- **Pets:** Bring in pets from the inventory or from your own private family area. The original stays as it is.
- **Start page, Wall display and Child view:** A new Pets card with the duties of today.
- **Home Assistant:** Buttons, sensors, the action `log_pet` and an event for every pet. A button by the door can record a walk, a sensor on the cupboard a feeding.

### Under the hood

- New tests for the pet rules, the entities and the page. New texts in all nine languages. The pictures in the guides show the new page.

## 0.90.2

The cycle diary is easier to understand, stays where you tap and copes better with cycles of different length. You can bring in your data from other apps and delete parts of it.

### New

- **Cycle:** Bring in your data from another app. Alltagshub reads exports of Apple Health, Clue, Flo and drip., other CSV tables and pasted dates. The file is read on your device, and you see what was found before anything is stored. Not yet checked with real exports from Apple Health, Clue and Flo.
- **Cycle:** Delete only what you choose, for example symptoms or notes, everything or only older entries. A single day has its own delete button.
- **Cycle:** Say that your cycle is irregular, and the estimate shows a wider range from the start.

### Improved

- **Cycle:** A ring shows where you are in your cycle, with a sentence that explains it. When your period is expected, one clear question with Today, Yesterday and Another day replaces the two buttons that were always there.
- **Cycle:** The daily entry has picture tiles for feeling, bleeding, energy and sleep, tidy tiles for mood and symptoms, and explains what each strength of bleeding means. What you do not need stays folded.
- **Cycle:** The estimate uses the middle length of your last six cycles. Your shortest and longest cycle decide the range. If your cycles vary, you see a span instead of one date. A cycle that is about twice as long as usual no longer counts, because a period is probably missing.
- **Cycle:** You choose the first day of your last period in a calendar, also weeks back.

### Fixed

- **Cycle, To-dos, Medicines, Messages and Connected households:** The page no longer jumps to the top when you tap something.

### Under the hood

- New tests for the import, the estimate and the scroll position. New texts in all nine languages. Pictures in the README and guides show the new look.

## 0.90.1

A look back on your year together for New Year’s Eve. Connecting two homes is clearer and quicker, and a short gap in the connection no longer looks like an error.

### New

- **Year in review:** From 31 December to 6 January the start page tells the story of your year: finished tasks, the busiest month, your favourite dish, shopping and the distance you drove. It comes back every year by itself. Children get their own. Private tasks, medicine, cycle, messages and finances are never part of it, and nobody is compared with anyone else. Under **Statistics** you can already see the year so far in December.
- **Connected households:** Scan the invitation as a QR code when you accept it, in the Home Assistant app or in a browser that can read QR codes. The camera only starts when you tap the button. Pasting the text still works.
- **Tasks in Home Assistant:** Add tasks straight to the Alltagshub to-do list in Home Assistant, on a dashboard, by voice or through an AI agent, with a due date if you like. They are shared out fairly, and the same open task is not added twice. You can also move a task to another day of this week there.

### Improved

- **Connected households:** "Invite" and "Accept invitation" sit next to each other, and "Withdraw" is at the top of the invitation, away from Copy and Share.
- **Connected households:** The page now says clearly that only the home that invites has to be reachable from outside, and that either of you can be the one. If yours has no address from outside, "Accept invitation" is suggested first.
- **Buttons on the phone:** Buttons that belong together share one full row in medicines, lists, messages and connected households.
- **No connection:** After waking up the phone, Alltagshub tries again by itself. If the connection stays away, a calm note says that you see the last known state.
- **Tasks on the phone:** The text of an overdue task uses the full width, with "Catch up" below it.
- **Messages:** The buttons in the page title look and behave like on every other page.

### Fixed

- **No connection:** The red message "Offline. Request not sent." no longer stays on the page although you did not tap anything.
- **Call for help:** The card no longer shows two frames inside each other.
- **Assist:** Questions such as "What's for dinner today" and "What's on the shopping list" are answered again. Home Assistant 2026.11 changed the way integrations register such sentences.
- **Languages:** Around 100 texts that were still in English are now translated in French, Dutch, Polish, Danish, Spanish, Italian and Swedish, for example in setup, widget options and connected households.
- **Tasks:** "Release" is in the three-dot menu of an overdue task again, not under "Catch up", and phones no longer show a drag handle that touch cannot use.
- **Phone view:** Long page titles such as "Notifications" in other languages and names in the statistics no longer break inside a word.

### Under the hood

- A new check finds texts that are missing in one of the other languages.
- When old weeks are cleared away, a small count per year stays for the year in review. It is kept for three years and is part of the backup.
- The diagnostics report names the installed version again.
- Rooms read the device list in the way Home Assistant asks for from 2027.9 on, so the warning in the log is gone.
- Incomplete or malformed requests get a clear answer instead of an unknown error.

## 0.90.0

Stay close when family lives in two homes: connect two Alltagshubs, write to each other and see whether Grandpa has taken his medicine.

### New

- **Connected households:** Link two Alltagshubs in two different homes with an invitation, encrypted and without a server in between. Everyone decides what the other home may see, and you can stop taking part or disconnect at any time. Your shares then end right away. Turn it on under Settings → Modules.
- **Medicines:** See from the other home whether a dose was taken, is still open or cannot be known because the connection is down. The time of the last sync is always shown. You decide whether the medicine's name is shown, and you can send a friendly reminder.
- **Care plan:** Shows with whom the children are and when, with handover, packing list and proposals to swap days. Accepted changes appear in both homes. If your answers cross, the previous plan counts until you agree again.
- **Shared lists:** Keep a shopping or to-do list together with the other home.
- **Messages:** A chat for your household and for connected homes, with photos, voice messages, groups, quick answers and search. Messages are deleted after 90 days, or earlier if you like.
- **Display in a room:** Shows new messages in large type with buttons to answer.
- **Call for help:** Any button that Home Assistant knows can call for help. In your home something can ring or light up as well, for example the doorbell, even if the call comes from a connected home.
- **Progress & Hubits:** Set only the collected Hubits and reward points back to zero, for one person or everyone. Tasks, statistics and rewards stay, and you can bring the points back.

### Fixed

- **Recipes:** The search field no longer shows two frames inside each other.
- **Medicines:** Medicines in the child view have their proper layout again.
- **Languages:** Periods such as 24 Dec to 25 Dec are now fully translated in all nine languages.

## 0.89.5

Use Alltagshub with your own currency, and with miles and gallons for your car.

### Action needed

- **Vehicles:** Only if your Home Assistant uses miles: Vehicles now shows miles too. Older entries count as kilometres and litres, as their fields said, and are converted. If you typed miles or gallons there anyway, choose kilometres under Vehicle units to see your old numbers again.

### New

- **Currency:** Amounts appear in the currency of your Home Assistant, for example Australian dollars or Swedish kronor. You can also choose one of 68 currencies under Settings → General → Household → Modules & time tracking. Existing amounts stay the same and are not converted.
- **Vehicles:** Choose kilometres and litres, miles and US gallons with mpg, or miles and litres with UK mpg. Electric cars show mi/kWh. Existing entries are shown to match, and you can switch at any time.

### Improved

- **Receipts:** Dollar, pound, krona and other signs are recognised, as are gallons on fuel receipts. With US units, the month comes first in dates.

### Fixed

- **Vehicles:** An odometer sensor that counts in miles is now converted correctly. Until now its number was taken as kilometres.

## 0.89.4

Medicines, a cycle diary, personal to-do lists and a display by the bed. Receipts are read from further away and show how prices change.

### New

- **Cycle:** A private diary for period, how you feel on which days, symptoms and more. It estimates the next period, shows your patterns and can be protected with a PIN. You decide for each person what they may see. Turn it on under Settings → Modules.
- **To-dos:** Your own lists, for example for work. Only you see them until you share a list. "Today" collects what is due or important.
- **Medicines:** Reminders with stock and history. You see who gave what and when, and Alltagshub asks before a dose is recorded too early.
- **Display in a room:** A small tablet by the bed shows children when they may get up. For grandparents it shows clock, appointments and medicines in large type, with a button to call the family.
- **Start page:** New widgets for reminders, approvals, who does what, meals this week, recipe idea, rooms, devices, vehicles, medicines, to-dos and cycle.
- **Shopping list:** Start the shopping mode right from the start page.
- **Shopping statistics:** See which prices changed most in twelve months. Tap an article for its price over time and the last price in each shop.
- **Import data:** Moving from KidsChores, ChoreOps or Family Hub? Bring people, tasks, points and rewards over. You see a preview first and choose what comes along. The other app stays as it is.
- **Setup:** The assistant asks which calendar belongs to whom and offers the new areas.
- **Tasks:** If you do a task over several days, the next date counts from the day you ticked the first checklist point. Clean the bathroom on Monday and the mirror on Friday, and it is due again next Monday. This applies to "After completion" and to the minimum gap. Under "Count the next date from" you choose the completion instead.
- **Tasks:** Open checklist points show when they were last done if that was after the last round started, for example "Last done 3 days ago".

### Improved

- **Receipts:** Alltagshub finds the receipt in the photo, pulls it straight and evens out shadows. It may be crooked or further away. This helps with fuel receipts too.
- **Receipts:** Article numbers are recognised and remembered. A name you corrected once is filled in by itself next time, and the same item scanned twice becomes one line.
- **Wall display:** E-ink displays get pure black on white without shadows and motion.
- **Header:** Menu, theme and "…" look the same in light and dark. Only the plus button is filled.
- **Receipts:** Long receipts stay clear. Every item is one short line, and a tap opens its details with amount, price and article number to change. The message above also follows items you enter as text.
- **Shopping list:** The shopping budget is easier to read. The total and what is still available are at the top, amount and button share one line, and the monthly budget is folded away.

### Fixed

- **Receipts:** Cancelled items no longer count as bought. The item and its cancellation are both left out.
- **Shopping mode:** The empty, cut off card below the add field is gone, and the page can no longer be moved sideways.
- **Settings:** In the section list "Scheduling" is in line with the other entries again. In some browsers a huge clock appeared there.
- **iPhone app:** The light strips at the top and bottom edge of the screen now have the colour of the page.

### Under the hood

- Medicines, cycle diary, to-do lists, room display, receipt photos and price history have their own automated tests.
- Moving from another app is tested with fictional data and against a real Home Assistant.
- The cycle diary is stored in its own file and is not part of the household backup.

## 0.89.3

Statistics for your shopping, a calmer cooking mode and simpler pages on phones. On special days Alltagshub greets you to match.

### New

- **Start page:** On special days Alltagshub greets you to match, for example "Merry Christmas, Alex" or "Happy New Year, Alex". Easter, Advent and more are included. Turn it off under Settings → General → Household → Modules & time tracking.
- **Shopping list:** The new shopping statistics show where you bought what, what a purchase costs on average and what items cost per piece, kilo or litre. They use all confirmed receipts, older ones included.
- **Vehicles:** A chart shows consumption, price and cost for the last twelve months. The start page gets the widget "Fuel history".

### Improved

- **Tasks:** "My tasks" and "All tasks" are now one page with a switch. Plan tasks and planning rules are in the three-dot menu.
- **Settings:** "General" starts with six rows instead of 18. A tap opens the area, and the search still finds everything.
- **Scheduling:** In the settings every task is one line with rhythm, duration and person. The rules open when you tap it.
- **Meal plan:** Show breakfast & snacks and past days from the three-dot menu.
- **Tasks:** When a recurring task is due again, it replaces the older open one instead of appearing twice. The older one stays in the history as skipped and can be reactivated.
- **Speed:** Alltagshub loads together with Home Assistant instead of after it and asks for your household right away. Devices that use Alltagshub fetch a new version in the background, so the first start after an update takes about half the time.
- **Rewards:** After showing the guest Wi-Fi access, keyboard and screen reader stay at the right place.
- **Phones:** On very narrow phones the labels in the bottom bar no longer break inside a word.
- **Cooking mode:** The current step and the ingredients take centre stage. Start times from the step right there, everything else is folded.
- **Recipes:** Importing from Mela, Paprika and Tandoor compares with your recipes and adds new ones only, even when a recipe came in another way before.
- **Recipes:** Alltagshub also recognises the original servings from statements such as "for 4 people" in the recipe. The import dialog is clearer on phones.
- **Tasks:** Ticking the last point of a checklist completes the task.
- **Calendar:** The filter is the fourth field next to week, month and list.
- **All pages:** On phones single buttons sit next to the title as a round symbol, rare actions are in the three-dot menu.
- **Settings:** The section switcher on phones is now a proper dropdown list.
- **Pantry:** The block "Continue in the kitchen" is gone.

### Fixed

- **Receipts:** If the optional AI answers with prices in euros instead of cents, all items are kept.
- **Languages:** Texts with a name or a date, such as who completed a task or when it is due next, are now translated in French, Dutch, Polish, Danish, Spanish, Italian and Swedish too.
- **Start page:** Events are easy to read again in the coloured today card.
- **Vehicles:** Maintenance buttons sit on the right on phones and no longer squash the text.
- **Tasks:** Overdue tasks no longer break the text inside a word on phones.
- **Statistics:** Folded rows use the same type everywhere.

### Under the hood

- Shopping statistics, fuel history, recipe matching, cooking mode and page headers have their own automated tests.

## 0.89.2

Alltagshub opens faster and switches pages faster. Receipt photos are read on your device, and ticking off shopping items works at once even with poor reception.

### Action needed

- **Start page:** The evening card "Tomorrow at a glance" is now off until you switch it on under **Customize start page → More**. The widget, the wall display and the reminder stay as you set them.

### New

- **Rewards:** A reward can unlock your guest Wi-Fi. While it runs, the person sees a QR code and the password, then the Wi-Fi turns off again.

### Improved

- **Speed:** The first start transfers less than a third of the data, and changing pages takes about half the time on phones.
- **Start page:** "Tomorrow at a glance" is much more compact, and the three dots on the card hide it.
- **Meal plan:** Tap water no longer counts as a missing ingredient. Mineral water still does.
- **Shopping list:** Ticks show at once and are sent in the background. You can keep tapping without waiting, and much less data is transferred.
- **Shopping list:** The note about waiting changes only appears when sending really takes longer.
- **Receipts:** Choosing a photo is enough to start reading. You then land directly at the items found and see a clear message if nothing was found or the prices do not match the total.

### Fixed

- **iPhone and iPad:** Turning the device to landscape and back no longer leaves tasks and other lists stretched.
- **Start page:** With a seasonal decoration the buttons sit in one row below the greeting again.
- **Receipts:** Scanning found nothing on most systems, because it needed a program that Home Assistant OS does not include. Your device now reads the photo itself, and the picture does not leave it.
- **Receipts:** Quantity lines, deposits, article numbers and subtotals of common shops are understood correctly.
- **Receipts:** If the optional AI answers in an unusual format, the usable items are kept. If it fails, your device reads the photo and tells you so.
- **Vehicles, Recipes and Calendar:** Photos of fuel receipts, recipes and invitations are read on your device too.

### Under the hood

- Guest Wi-Fi details are stored per switch, stay out of exports and are only handed to the person whose reward is running.
- The interface files are sent compressed, and browsers keep them until the next version.
- A page change no longer makes the browser measure the half-built page, the design is not read again each time, and the grocery catalogue is prepared at the first search.
- Tesseract.js and the German language data are included (Apache License 2.0) and only loaded when you read a photo.
- Sending gives up after 20 seconds without an answer and tries again without counting a change twice.
- New tests cover slow and dead connections and read a real receipt picture in the browser.

## 0.89.1

The wall display opens right away in Safari, and Home Assistant stays responsive while you save a vehicle with a photo.

### Fixed

- **Wall display:** It now opens right away when you tap "Wall display", even if the browser does not answer the fullscreen request. This could happen in Safari.
- **Vehicles:** Vehicle photos are now processed in the background and no longer hold up Home Assistant while you save.

### Under the hood

- Regression tests now cover the wall display without a fullscreen answer and background processing of vehicles.

## 0.89.0

See tomorrow at a glance, let your devices create tasks and turn a reward into real screen time. Slow wall tablets run more smoothly.

### New

- **Start page:** From 5 pm, "Tomorrow at a glance" shows appointments, dinner, missing ingredients, food to use up and tasks. If no dinner is planned, you get a suggestion from your own recipes. One tap plans it and fills the shopping list. Everything is worked out in your Home Assistant, without AI.
- **Wall display:** The same overview is available as a widget. The discreet view leaves out titles.
- **Reminders:** Get the preview of tomorrow on your phone in the evening.
- **Devices, lights & voice:** The washing machine is done and "Hang up the laundry" is on the list of someone who is at home. You set this up in the settings, without YAML. It also works with a power meter.
- **Devices, lights & voice:** Celebrate finished days and redeemed rewards with lamps and an announcement. Afterwards the lamps are as before. Off at first.
- **Rewards:** Connect a reward with a device, for example 30 minutes of TV. Once you approve it, the device turns on, and after the time it turns off by itself.
- **Tasks:** Choose how many days should stay free after completion before a task comes back.
- **Tasks:** "Whoever is home" is a new way to share tasks.
- **Home Assistant:** The actions `add_task`, `add_recipe` and `plan_meal` create tasks, recipes and meals from your automations. The new event `alltagshub_reward_granted` says who redeemed what. It is off at first, because every automation can read these names.

### Improved

- **Wall display:** Pages are drawn in one go and only where something is visible, so taps respond faster on slow tablets.
- **Device settings:** The new choice Effects has Automatic, All and Calm and fast. Automatic switches off motion and blur when a device is clearly slow.
- **Languages:** Older texts that were still in English now appear in French, Dutch, Polish, Danish, Spanish, Italian and Swedish.

### Under the hood

- Measured with a processor slowed down six times: redrawing the wall display takes about 80 instead of 355 milliseconds, the start page, calendar and shopping list about 170 to 230 instead of 290 to 430.
- A running reward survives a restart, and the device still turns off on time.
- Backups keep running rewards but never restore the link to a device.
- New tests cover device tasks, rewards, celebrations, tomorrow at a glance and the calm display.

## 0.88.1

Ready-made landscapes for the wall display, profile pictures at meals and tidier distances on several pages.

### New

- **Wall display:** Choose one of six drawn landscapes as the background: hills, mountains, sea, forest, sunset or winter. Nothing to upload, and with the dark theme it turns to night. You find them under Settings, Wall display, Background.

### Improved

- **Wall display:** Meals show who is eating with profile pictures in place of long names. People without a picture get their first letter.
- **Wall display:** The choice next to the exit button now carries a screen symbol and the caption Layout. It decides what this display shows.
- **Meal plan:** Small pictures show who cooks and who eats, on the start page as well.
- **Start page:** The Family card and widget show profile pictures.

### Fixed

- **Meal plan:** The week and the cards next to it start on the same line.
- **All pages:** Cards on a page have the same corners and even distances, for example in projects, inventory, vehicles, statistics and rewards.
- **Shopping list:** The budget keeps its distance to the cart in shopping mode. The list name is no longer cut off on phones.
- **Calendar:** Handle, menu and button of a task sit on one line.
- **Start page:** Room and person of a task use the full width.
- **Missions and statistics:** Numbers below a bar no longer stick to it.
- **Settings:** The folded groups of the wall display have equal distances.
- **Wall display:** No button is outlined at the start, and a long column can be scrolled with the keyboard.

### Under the hood

- Going back to 0.88.0 is only possible after you choose another background, because the older version does not know the landscapes.
- New browser tests measure the distances and check the names behind the pictures.

## 0.88.0

Arrange your wall display live, let children pick their own design and get started step by step. Settings can be searched, events can be hidden from others, and all pages share the same headers and menus.

### New

- **Wall display:** Arrange the real display in the settings. Drag cards with a finger or the mouse, change sizes and column width, and check landscape and portrait before you save.
- **Wall display:** Show Hubits and the weekly goal, missions, overdue tasks, unassigned tasks, low stock, home maintenance and projects.
- **Wall display:** Show only a calendar if you like, as day, week or month and by person or together. Decide which calendar belongs to whom.
- **Wall display:** Upload your own background pictures. They stay in your Home Assistant, without location data.
- **Wall display:** Switch between display profiles right next to the exit button. A profile that shows more asks for the PIN.
- **Calendar:** Hide single events or whole calendars from people in your household. The server never sends them, and the wall display leaves them out as well. The event stays visible in Home Assistant and other calendar apps.
- **Settings:** Search for a word such as holidays, PIN or background and jump straight to the right place.
- **Shopping list:** Tap the handle of an item to pick another store. While you drag, all your stores appear as targets. This also works on phones.
- **Shopping list:** Every supermarket has its own coloured short name.
- **Child dashboard:** Children choose their own design. There are seven for younger children, such as Space, Under the sea and Dinos & jungle, and four calmer ones for teens. A picture grows with every finished task.
- **First steps:** After setup, a card on the start page guides you through what matters for the areas you chose. Finished steps are ticked off automatically.
- **Help:** Explain this page gives a short explanation on every page.

### Improved

- **Shopping mode:** A coloured banner shows that the mode is on and how many items are in the cart.
- **Shopping list:** Scan receipt, scan barcode and prices are three equal tiles at the top.
- **Meal plan:** Buttons share one height and rarely used actions moved into a menu.
- **Progress hub:** Level, weekly goals, milestones and missions have a clear order. Profile options are grouped.
- **Settings:** Correct your own point balance under Progress & Hubits instead of on the rewards page.
- **Settings:** Help buttons are smaller and quieter, and switches line up with their text.
- **Settings:** One sentence below each group explains what is inside. Rarely used options are folded, and barcodes, receipts, recalls and weather have their own group.
- **Vehicles:** Step by step instructions show where to find the Spritmonitor token. Your cars then appear by themselves, without looking up a vehicle ID.
- **Statistics:** All bars in a card start and end at the same place.
- **Calendar:** Week, month, list and people share one date header and the same rows for events and tasks. Done tasks are crossed out.
- **Calendar:** The month shows plain day numbers. Today is filled and the selected day has a ring.
- **Calendar:** Refresh and import moved into the menu next to the title. The family views have their own row.
- **All pages:** Title, settings and the main action are in the same place everywhere.
- **Menus:** All three-dot menus look and work the same, with an icon for each action. Pantry, maintenance and projects keep only the most common action as a button.
- **Tour:** The tour is shorter and shows which step you are on. Tours for single topics have their own section.
- **Setup:** The assistant explains what comes next and leads straight to your first steps.
- **Languages:** About 95 older texts that still appeared in English are now translated into all seven additional languages.
- **Readability:** Small texts are larger on phones and secondary text is brighter in the dark linen theme.
- **Spacing:** Labels, fields, dropdowns and buttons keep the same distance everywhere.

### Fixed

- **Tasks:** on a phone the three-dot menu stays on screen next to Release and Take over.
- **Shopping list:** the opened list choice uses the full width on a phone.
- **Small phones:** names in the statistics, room labels and the quick buttons for family profiles no longer break in the middle of a word.
- **English and other languages:** the statistics, the task form and tasks without a person no longer show German text.
- **Calendar:** Refresh no longer appears twice in the menu.
- **Shopping mode:** The input field at the bottom is no longer cut off on phones.
- **Messages:** Short messages are no longer cut off on the left on phones.
- **Child dashboard:** Buttons and texts now have enough contrast.
- **Tasks:** The high priority label is readable in dark mode.
- **Finances:** The filter and the add button match the rest of the page.
- **Wall display:** Appointments use the time zone of Home Assistant, even if the tablet is set differently.
- **Settings backup:** The automatic history loads again after an update changed the stored format. Damaged backups are still rejected.

### Under the hood

- New modules for the wall editor, wall widgets, store badges, progress hub, menus, page headers, child designs, first steps, settings search, wall calendar, wall backgrounds and hidden events.
- Removed outdated planning documents, an unused test page and an unused date picker. The Android notes are now one page.
- New tests for the live editor with mouse, touch and keyboard, the balance correction, badge and child design contrast, page help, first steps, backup migration, hidden events with all roles, the wall calendar, background pictures and spacing.
- New texts are available in all nine languages.

## 0.87.2

Plan tasks around forecasts and check receipt items and possible recalls when shopping.

### New

- **Shopping list:** Choose common supermarkets, add custom stores in settings and drag items between stores grouped by category.
- **Tasks:** Check weather and sensor conditions, confirm a better date or trigger tasks for frost, storms, heat and heavy rain.
- **Wall display:** Show active Home Assistant alerts.
- **Shopping:** Optionally use AI for receipt photos and confirm product matches by store.
- **Pantry:** Enable German product recall alerts for your federal state.

### Improved

- **Barcodes:** Look up cosmetics, pet food and household goods and keep the source with each product.

## 0.87.1

Plan shopping by supermarket and review fuel receipts before saving.

### New

- **Vehicles:** Add a profile photo and Home Assistant sensors.
- **Fuel log:** Review receipt details and include tyres, driving style and charging data for Spritmonitor.
- **Shopping list:** Assign a supermarket to each item.

### Improved

- **Scanner:** Open receipts and barcodes directly and scan EAN codes without BarcodeDetector.

### Fixed

- **Tasks:** Move an occurrence within this week independently of its regular weekday.
- **Shopping mode:** The button stays at the top and cards have more space.

## 0.87.0

Plan different dishes for the same meal and spread preparation over several days.

### New

- **Meal plan:** Schedule tasks for meal prep, thawing and side dishes.
- **Assist:** Ask “Who is eating what today?” to hear the assigned diners.
- **Wall display:** Profiles control the clock, date and seasonal effects.
- **Calendar:** Choose from 16 additional countries.

### Improved

- **Tasks:** Undo a completed task directly.
- **Spritmonitor:** The application ID is built in.

### Fixed

- **Vehicles:** The token survives form redraws.
- **Shopping list:** Quantity controls and item actions align better.
- **Meal plan:** Actions leave room for dish names.

## 0.86.1

Tasks can repeat every other day or at another fixed interval. A live preview shows how your choices affect the schedule.

### Improved

- **Recurrence:** Clearer labels distinguish the start date, interval and number of tasks per active week. The preview updates as you edit.
- **Plan tasks:** Assignment and bundle templates each have their own row with the matching action.

### Fixed

- **Daily schedules:** The planner keeps the selected day interval across week boundaries.
- **My tasks:** Checklists leave space before the next task.

## 0.86.0

Edit one wall display profile at a time and arrange your vehicle page to suit you.

### New

- **Vehicles:** Use the gear to move and hide sections or add widgets.

### Improved

- **Wall tablet:** Select a profile and open content, layout, screensaver or privacy settings directly. Switch people next to the exit button in wall mode.
- **Progress hub:** Milestone cards show progress and earned achievements by category.

### Fixed

- **Wall display:** Resetting the layout preserves content settings and filters. PIN controls line up.
- **Shopping and pantry:** The list uses the available width. An empty pantry leaves no unused column.
- **Page editor:** Round icon buttons keep their shape.
- **Forms:** Clearer spacing for calendar, backup actions, recipe fields and meal plans. Task history leaves space for actual time. Shared timers have a single heading.

## 0.85.0

Find shared household settings and browser preferences more easily.

### New

- **Settings:** Tap the small i for an explanation alongside the option.

### Improved

- **General:** Rooms and modules, dates and reminders, and access controls have their own groups.
- **Integrations:** Home Assistant connections and external services appear in separate groups.
- **Device settings:** Display and navigation have their own headings. Expand the colour picker in General when you need it.
- **Planning:** Each scheduling card shows the task name.

### Fixed

- **Vacation & absence:** Dates and actions line up in equal columns. Simulations use the new dates immediately after manual edits.
- **Wall tablet:** Navigation controls also expand in discreet mode.

## 0.84.0

More for children, a fuel log for your car and calmer settings: big pictures for children who cannot read yet, a guided routine mode, photo proof for reviewed tasks, a savings jar for wishes, and vehicles with fuel log and car maintenance.

### New

- **Child dashboard:** Big pictures for every task. A tap on the picture reads the task aloud. On by default in the Adventure style, switchable per device with Big pictures.
- **Routine mode:** Tasks with checklist steps open one step at a time in full screen with a big picture and a Done! button.
- **Photo as proof:** Reviewed tasks can ask for a photo. It is shrunk in the browser, stored without camera data, shown only to the reviewer and deleted after the review.
- **Savings jar:** Each wish under My pocket money & wishes fills a jar with the current balance.
- **Vehicles:** A new optional module with a fuel log per car. Consumption from full tank to full tank, cost of the last twelve months, average price and the live odometer from a Home Assistant sensor.
- **Car maintenance:** Oil change, inspection, roadworthiness test, tyres and brake fluid, due by date, kilometres or both. Due items show under Notifications.
- **Spritmonitor:** Optional link that imports fuel ups from Spritmonitor and sends new ones from Alltagshub, without duplicates. The token stays in Home Assistant.
- **Finance:** Fuel ups can be booked as an expense in one of your finance books, switchable per vehicle.
- **Quick profile switch on the wall display:** Tap your avatar at the top and pick your profile. People without a personal PIN switch with one tap, everyone else enters their PIN. Turn it on under Settings → Wall display → Privacy & accessibility.
- **Credit goes to whoever did it:** If the active profile completes a task that was assigned to someone else, statistics, Hubits and rewards count for the active person. The task shows "Done by …".

### Improved

- **Setup assistant:** Projects, Finance and Vehicles are part of the module step and start switched off.
- **Settings:** Progress & Hubits only shows when the progress module is on. On and off options in Settings now use switches, including the wall tablet content.
- **Settings:** The Mealie sync buttons sit in one row, Disable & delete token is marked as a danger action, the meal calendar field uses the full width and the wall tablet PIN row lines up.
- **Child tour:** The practice mission card speaks to children instead of using the adult welcome text.

### Under the hood

- New browser tests for the child dashboards and vehicles; backend tests for photo proof, the fuel log, car maintenance and the Spritmonitor client. Vehicles are part of the household backup.

## 0.83.0

A tidier everyday view after a full live audit: calmer menus, aligned buttons and progress settings in their own place.

### Improved

- **Waste pickups:** Finished pickup tasks are deleted automatically 30 days after their date, so the limit of 500 tasks never fills up. The weekly history and statistics keep them.
- **Settings:** Progress settings have their own section, Progress & Hubits, laid out as one clean list instead of a crowded grid under Modules.
- **Task menus:** Catch up and the ellipsis menu open as a small popover next to the task. The row stays in place, a click elsewhere closes it, and skipping an overdue task is offered once instead of twice.
- **Task rows:** Catch up, the drag handle and the ellipsis button share one height and line.
- **Top navigation:** Menu entries are a plain list without a grey tile behind every item. Long names like Kitchen & shopping stay on one line next to their arrow.
- **My tasks and All tasks:** The page settings gear sits on the title row instead of alone under the buttons.
- **All tasks:** Past waste pickup tasks leave the list once done. One time tasks no longer show weekday chips, monthly repeats read Every month instead of Every 1 months, and After completion · 1 week instead of 1 weeks.
- **Waste pickups:** New pickup tasks drop the date at the end of the calendar title, so the task reads Prepare waste: Organic waste.
- **Start page:** Open buttons on the cards are 44 px and use the thin outline style. Plan a meal no longer has a grey fill.
- **Shopping list:** When everything is in the cart, the large All done block is gone. The counters already say it.
- **Empty pages:** Projects, Maintenance and Inventory hide search and filters until there is something to find.
- **Quick task:** Due date and Rooms look like the other fields.
- **Household members:** Profile photo, Remove profile photo, the name field and its delete button line up, and fields keep their spacing.
- **Customise start page:** The settings and remove buttons are round again with a centred ×.
- **Finance:** The second Entry button uses the thin outline like other secondary buttons.
- **Inventory:** Appliance costs and files sits under the page title.

### Fixed

- **Start page:** The greeting no longer says No open tasks while a task is overdue.
- **Progress hub:** 1 Hubit instead of 1 Hubits, and the shared missions rule is one short line.
- **Family card:** 1 open task today instead of 1 open tasks today.

### Under the hood

- Screen reader labels name the task on Catch up, More actions and Record actual time.
- New browser test for task menus, greeting, catalog and page headers; translations for the new texts in all nine languages.

## 0.82.1

Calmer screens: lighter buttons, a tidier calendar and clearer task and progress pages.

### Improved

- **Buttons:** Secondary actions now have a thin outline instead of a grey fill. The filled button stays the main action.
- **Calendar:** Only Week, Month and List remain in the switcher. By source, People, Free time, Transport and Plan tasks moved to Filters → More views. Refresh and Calendar settings sit in one ellipsis menu, and the next school break and holiday take one quiet line.
- **My tasks and All tasks:** All actions share one row, with + Task last. The button to All tasks is called All tasks again, and the planning settings button is called Planning rules.
- **Overdue tasks:** A small Catch up button replaces the large Overdue label.
- **Plan tasks:** Tabs scroll in one row, the window closes with an × and the main action is filled.
- **Help & tutorials:** The outdated New in 0.79.1 tour is gone. What changed in each version stays in the changelog.
- **Milestones & history:** Next milestone and streak show as two tiles, and milestones, credits and history open as a tidy list.

### Fixed

- **Settings:** The Progress block under Modules no longer shows a stray frame around its fields.

### Under the hood

- Translations for the new texts in all nine languages.

## 0.82.0

A small way to help Alltagshub grow: a star on GitHub, right from the settings.

### New

- **Support Alltagshub:** Settings → General now invites you to give Alltagshub a star on GitHub. Below it, More ways to help links to feedback, bug reports, Buy Me a Coffee and GitHub Sponsors.
- **Start page:** After a few weeks of active use, a single note asks for a star. No, thanks hides it for good. It never repeats, earns no Hubits and never shows in child views or on the wall tablet.

### Improved

- **README:** Short answers to common questions, a star badge and quick links to installation.

## 0.81.9

A careful pass through every page on phone, tablet and desktop: calmer layouts, clearer labels and buttons that stay on one line.

### Improved

- **Calendar:** Family planning opens as its own row with single line choices, and the Filter button stays at the top.
- **Calendar:** The filter starts with the search field, uses short labels with "All" as the first choice, highlights Apply and no longer shows an explanation text.
- **Calendar:** Days without entries look like the other days instead of a loose heading.
- **Wall display:** Screensaver, privacy and kiosk PINs come first, profiles follow with a compact "+ Profile" button. Collapsed sections are slimmer.
- **Settings:** The save bar keeps "Save changes" on one line and no longer covers the last section.
- **Pages:** Extra tools such as "Plan tasks" or "Receipts, scanner and prices" sit under the page title instead of above it.
- **Welcome:** Start tour gets the full width on phones, the other choices share the next row.
- **Progress:** The Hubits history starts with the first recorded week instead of listing empty weeks and years.
- **Household members:** Absences read "1 absence" or "No absences".
- **Buttons:** Meal plan, AI suggestions, statistics and seasonal decoration keep their labels on one line.
- **Languages:** About 1,500 texts that still appeared in English are now translated into French, Dutch, Polish, Danish, Spanish, Italian and Swedish.
- **Projects:** The page is called Projects like in the navigation, and the hint in All tasks is shorter.

### Fixed

- **My tasks:** Completed tasks no longer appear above today's tasks when the page layout was saved earlier. New page sections now keep their natural place in a saved layout.
- **Settings:** Disclosure arrows are drawn as icons instead of a "v" character.
- **English:** The device link examples and home office days in the task editor were shown in German.
- **Languages:** After an update the browser loads the new translations instead of an older cached dictionary.

### Under the hood

- Added docs/VERSIONING.md and tools/bump-version.py, which sets the version in all shipped files and checks that they agree.
- New marketing image for the progress features in README and Marketplace.
- Removed outdated roadmaps, audits and checklists, an unused translation script and stale screenshot copies from the repository.

## 0.81.8

Plan recurring household tasks at flexible calendar intervals.

### New

- **Tasks:** Repeat every X months, quarters or years, either on a fixed schedule or after completion.

### Improved

- **Demo:** Try flexible calendar recurrence with offline sample tasks.

### Under the hood

- Added regression coverage for calendar intervals, month ends and leap years.

## 0.81.7

Switch between four calendar views and filter tasks and events together. Optional missions let you agree on goals and follow your progress.

### New

- **Progress:** Choose Minimal, Motivation or Family Game or switch progress off. Disable achievements, missions, seasonal suggestions, streaks and voluntary comparisons separately.
- **Profile:** Track your Hubits, everyday level and milestones.
- **Household:** See your shared level and recorded achievements in Family Game.
- **Streaks:** Choose daily, weekly or monthly targets, pause when needed and optionally allow a grace period.
- **Routine streaks:** Track recurring tasks across recorded weeks in which they were scheduled.
- **Missions:** Set a personal or shared task goal with a date range and optional room.
- **Seasons:** Enable local mission suggestions and choose separately whether to include celebrations.
- **Start page:** Pick from nine additional progress and reward widgets.
- **Child dashboard:** Show personal progress and shared invitations in Family Game.
- **Home Assistant:** Optionally share the household level, streak and consent-scoped shared mission counts through the existing weekly Hubits sensor and events.
- **Hubits:** Choose a fixed Hubits amount per task or retain time-based scoring.
- **Hubits:** Pool short tasks by person and day before rounding.
- **Hubits:** Optionally credit 25% extra time each for high priority and covering another person.
- **Hubits:** Optionally increase the Hubits requirement for each subsequent level and include agreed task difficulty and responsibility in the score.
- **Milestones:** Review your milestones and feature one badge on your profile.
- **Avatars:** Use an unlocked local icon or your existing photo.
- **History:** Check Hubits and points for up to 100 of your completed tasks.
- **Goal suggestions:** Get a weekly goal suggestion based on available tasks, routines and enabled shared household modules, without AI.
- **Missions:** Replace an active personal mission and keep the previous one in your history.
- **Missions:** Set goals based on recorded cooking, meal planning, stock use or maintenance.
- **Rewards:** Choose a reward type and availability dates.
- **Agreed rewards:** Assign offers to linked adult accounts, optionally require approval and withdraw pending requests before points are spent.
- **Shopping achievements:** A completed shopping list records a shared achievement day without storing shopping items or quantities.
- **Feedback:** Opt into brief in-app success messages and configure quiet hours.
- **Home Assistant:** Give separate permission to share progress events with automations.
- **Automations:** Generate optional Companion App notification and light scene recipes for household milestones without creating automations automatically.

- **Progress hub:** Hubits replace the former term XP. Existing values are preserved and remain separate from redeemable reward points.
- **Hubits bonuses:** Agree on optional weekly goal and streak bonuses, with traceable credits separate from reward points.
- **Everyday level:** Configure titles and thresholds centrally in German and English.
- **Missions:** Choose a day, week, month, season or a period of up to 366 days. Administrators can set a shared bonus and repeatable custom milestone badges.
- **Pantry:** Confirm a stock review after checking all lots at the selected location.
- **Meal plan:** Record fully planned weekly menus and confirm actual use of leftovers.
- **Milestones:** Record morning and evening routines, cooking, stock reviews and documented projects, completed room weeks and reached weekly goals, including after archiving. Private financial milestones stay in your own household book.
- **Reward world:** Distribute a shared catalog offer to selected members with separate balances and approvals.
- **Profiles:** Redeem cosmetic avatar items or a profile frame. Children see their own invitations and can select unlocked avatars. The demo uses the production child dashboard with fictional data.
- **Seasons:** Choose the permitted seasonal mission suggestions individually.
- **Notifications:** Enable neutral success notices through your existing Companion App reminder service.

### Improved

- **Calendar:** Switch between Week, Month, List and By source.
- **Family planning:** Open people, shared task planning, free time and transport from one menu.
- **Filters:** Review or discard task and event filters before applying them.
- **Calendar:** Views and filters always sit above the date controls. Management and refresh share the page heading in all views; import and event creation are available in Month and family views.
- **Calendar:** Empty dates use compact rows on phones so scheduled entries remain visually prominent.
- **Holidays:** Regional notices take up less space.
- **Rewards:** Archive and restore offers.
- **Balance:** Authorised administrators can correct point balances with a reason, including for linked members through user management.
- **Statistics:** Compare the last three calendar years by week start.
- **Help:** The tour and FAQ explain filters, Hubits and missions.
- **Month:** Choose a date in the seven-column grid to see events and saved tasks below it, even without a calendar integration.
- **List views:** See authorized tasks alongside events, including in the grouped-by-source view.
- **Missions:** Count the actual completion day of newly completed tasks, including recovered overdue tasks.

### Fixed

- **Calendar:** Family planning keeps its menu state when the page redraws.
- **Keyboard:** Focus stays on the selected view after switching.

### Under the hood

- **Backup:** Retains reward requests and cancels pending requests on restore to prevent repeat approvals.
- **Migration:** New occurrences separate Hubits from spendable points. Previous gross earnings are preserved.
- **Backup:** Full backups include missions and progress preferences.
- **Archive:** Preserve routine identities and recorded completion days; older settings snapshots remain restore-compatible.
- **Tests:** Additional checks cover concurrent redemptions and repeated task completions.

## 0.81.6

Plan appointments, tasks and meals together. Review purchases before saving them and track the costs of appliances and projects.

### New

- **Family calendar:** See an entire month, individual columns, shared availability and school runs.
- **Family calendar:** Create, edit and delete events on supported HA calendars. Drag to reschedule and edit individual occurrences.
- **Event import:** Review drafts from invitations, messages, pictures and PDFs before saving.
- **Dashboard:** Add eight native, read-only cards to existing Home Assistant dashboards using visual editors.
- **Tasks:** Set time windows and optionally require another person to approve completion.
- **Tasks:** Use a shared inbox, reusable bundles, bulk actions and file attachments.
- **Tasks:** Link external HA to-do lists and sync completion status in both directions.
- **Family circles:** Share contacts, messages with read receipts and countdowns with selected people. Encrypt files and set time limits on guest access.
- **Child display:** Show a personal wake-up clock and morning and evening routines.
- **Shopping:** Review receipt lines and save quantities and prices. Local photo recognition requires Tesseract.
- **Shopping:** Scan several catalogue products in succession and compare estimated totals by store profile.
- **Pantry:** Count lots by location, move part of a lot and review stock movements and waste.
- **Meal plan:** Vote on dishes and plan around leftovers, pack sizes, cooking time and a shopping budget.
- **Recipes:** Import multiple URLs, export individual recipes as Schema.org JSON-LD and print recipes and weekly menus.
- **Inventory:** Store appliance documents, purchase prices, service costs and providers. Add related parts to a shopping list.
- **Finance:** Track shared project budgets and compare income, expenses and monthly balances with the previous year.
- **Finance:** Optionally post confirmed purchases to a finance book or link them to reviewed bank transactions.

### Improved

- **Shopping mode:** Pending local additions and check marks survive closing the page in the same browser profile. Conflicts are shown for review.
- **Task planning:** Scheduling considers calendar conflicts. See how assignments were made and inspect dependencies across weeks.
- **Pantry:** Automatic replenishment checks passed best-before dates without discarding food.
- **Weekly templates:** Leftover servings stay linked to their source dish in the new week.

### Under the hood

- **Backups:** Full backups include task attachments, appliance files and stock movements. Private finance books retain their own export.

## 0.81.5

Plan individual and household absences and choose how recurring overdue tasks should be handled.

### New
- **Absences:** Select a date range in one calendar for an individual or the whole household.
- **Absences:** Simulate changes to weekly plans before saving.
- **Tasks:** Keep, move, redistribute or skip overdue recurring occurrences.

### Improved
- **Demo:** Explore absence planning and overdue policies using local sample data.
- **Guided tour:** Learn about absence planning and overdue tasks.

### Under the hood
- Run automatic planning outside the Home Assistant event loop.
- Preserve recovered occurrence identity during replanning.
- Add regression coverage for recovery and read-only absence simulation.
- Test date range selection and demo controls in both languages and browsers.

## 0.81.4

Tasks can be assigned to multiple rooms. Small-screen controls are clearer, and Home Assistant calendars can be selected directly in Integrations.

### New
- **Tasks:** Select, display and filter multiple rooms per task without scheduling the task more than once.

### Improved
- **Tasks:** More visible Library button, compact checklist progress, and consistent scheduling field spacing.
- **Integrations:** Select and categorize Home Assistant calendars without jumping to another settings area.

### Fixed
- **Settings:** The mobile section selector now displays a single disclosure arrow.

### Under the hood
- Existing single-room assignments and backups remain compatible.

## 0.81.3

Settings retain the current position when editing. Shopping and calendar controls take up less space on mobile, and unchanged avatars are reused.

### Improved
- **Settings:** Discard unsaved changes without leaving the selected settings area.
- **Shopping list:** Select aisle order and manage lists within the list selector; optional AI import is grouped with list entry and statistics with products.
- **Calendar:** Calendar management and refresh fit together in a compact row.

### Fixed
- **Settings:** Editing fields no longer resets the scroll position within the same settings area.
- **Guided tour:** Step headings retain accessible focus without an unwanted green outline.

### Under the hood
- Reuse already stored avatars on planning changes; validate changed or new avatars as before.
- Regression tests for draft discard, mobile settings scrolling, compact shopping controls and tour focus.
- Move external recipe and stock parsing and reconciliation to background workers, including bounded Mealie responses.

## 0.81.2

Home Assistant stays responsive while Alltagshub processes bank statements and household planning changes. Direct service calls now respect household access restrictions.

### Fixed
- **Calendar:** availability uses Home Assistant's resolved time zone without loading time zone files on the event loop.
- **Finances:** bank statement previews and confirmed imports run in the background without blocking the Home Assistant event loop.
- **Tasks:** adding tasks, recording absences and creating collection tasks no longer process avatars on the event loop.
- **Home Assistant actions:** restricted accounts can no longer bypass Alltagshub access rules through direct task completion or shopping actions.

### Under the hood
- Regression coverage for the executor paths, time zone handling and action permissions.

## 0.81.1

Find household configuration in dedicated settings rather than in everyday views. Shopping, calendars, meals and goal summaries are easier to use on smaller screens.

### Improved
- **Settings:** Manage external connections, AI and one-time Tandoor and Grocy imports from Integrations.
- **Backup & restore:** Back up personal layouts in settings; non-administrators use device settings.
- **Shopping list:** Manage supermarket profiles in general settings and select the aisle order directly on the list.
- **Calendar:** Configure calendar sources in settings while keeping refresh and a settings shortcut in the calendar view.
- **Meal plan:** Keep meal titles readable and use compact, wrapping action rows on phones.
- **Points and goals:** Distinguish shared goals, participation and personal reward points.

### Fixed
- **Mobile:** Improve task filter scrolling, form labels and touch targets.
- **Settings:** Group supermarket management with household settings and open the calendar group directly.

### Under the hood
- **Tests:** Update browser coverage for the settings hierarchy and relocated controls.
- **Documentation:** Update both language guides and synchronize runtime and Android candidate versions.

## 0.81.0

Organize your household with flexible task assignment, expanded wall displays and connected kitchen, family and finance features. Everyday controls are clearer on small and large screens.

### Action needed
- **Assist:** Use an authenticated account and confirm task completion in the same conversation. Anonymous voice requests are no longer supported.

### New
- **Wall display:** Configure individual tablet profiles, widget visibility, order, sizes and weather sources.
- **Wall display:** Use photo, video, camera or supported website screensavers, with clock and agenda overlays and configurable quick actions.
- **People:** Add local household member photos with initials as fallback.
- **Privacy:** Lock the wall view with a PIN, hide appointment details and sign in as a household person without elevating Home Assistant permissions.
- **Accessibility:** Adjust text size, contrast, background, opacity and motion, including an e-ink mode.
- **Tasks:** Distribute tasks using rotation, voluntary pools, skills, substitutes and availability; review suggested redistribution before applying it.
- **Tasks:** Set same-week prerequisites, device state triggers and overdue escalation.
- **Recipes:** Manage structured ingredients, tags, cookbooks, ratings, comments, nutrition provenance, allergen declarations and personal cooking notes.
- **Cooking mode:** Use parallel timers, step-linked timer proposals, optional voice commands and confirmed pantry consumption with cooking history.
- **Meal plan:** Plan batch cooking and leftovers, lock meals, regenerate remaining suggestions and review a monthly overview.
- **Shopping list:** Track explicit catalog price observations and restrict authenticated guest access to one list.
- **Pantry:** Review combined stock, freezer lots, freezing dates and explicit thaw reminders.
- **Family:** Use shared noticeboards, planned homework days, availability overviews, optional child help requests and local read-aloud.
- **Family:** Set shared goals and rewards and optional individual task points; connect supported school calendars through Home Assistant.
- **Finances:** Split booked expenses, record settlements, review recurring expense suggestions and six months of planned cash flow.
- **Inventory:** Track spare parts, consumables, pet care records and reminders, and find tags through supported QR or NFC readers.
- **Maintenance:** Configure sensor thresholds with matching units and review suggested service intervals.
- **Home Assistant:** Preview external to-do imports, calendar counts and optional read-only MCP tools; use Assist for local weekly summaries and confirmed task completion.
- **Import:** Import Paprika and Tandoor recipe archives, optionally copy Mealie photos, and preview read-only Tandoor and Grocy imports.
- **Backup:** Recover settings from local history, personal dashboard layouts, safe wall preferences and separate profile photo backups.
- **Help:** Search the local FAQ and follow step-by-step answers with related tutorials.

### Improved
- **Navigation:** Read long shortcut labels more easily and see keyboard focus clearly.
- **Dashboard:** See a compact daily progress bar without duplicate open-task counts.
- **Tasks:** Choose an assignee directly in quick creation and keep date, assignee and effort visible in the detailed editor.
- **Calendar:** Use a compact toolbar with event views and an active filter count.
- **Recipes:** Find results before administrative controls; scale supported US and UK units while retaining ambiguous amounts.
- **Meal plan:** Account for diner exclusions, stock expiry, locked meals, time and budget when reviewing suggestions.
- **Pantry:** Calculate replenishment across compatible lots and group advanced storage fields.
- **Shopping list:** Reject conflicting offline changes without overwriting newer edits.
- **AI assistant:** Review concise daily and seven-day planning suggestions after explicit consent.
- **Settings:** Find everyday settings first and destructive actions last.
- **Finances:** Distinguish booked and projected balances, compare categories with the prior month and simplify booking filters.
- **Demo:** Assign sample tasks to Alex, Sam or Mia and use a shared person filter across task views and dashboard.

### Fixed
- **Maintenance:** Reset stale counter baselines when thresholds change or readings are missing.
- **Backup:** Preserve existing data and media references when a restore fails and distinguish a successful restore from later cleanup errors.

### Under the hood
- **Quality:** Added regression coverage for permissions, task assignment, recovery and mobile interaction.
- **Finance:** Integer-cent calculations and additional access checks.

## 0.80.0

Tasks can repeat after they were done, a new start page tile leads back to Home Assistant, and meals from an external calendar now show up everywhere.

- **Repeat after completion:** a task can be due again a set number of days, weeks or months after it was last completed, for example changing a filter. A late completion moves the next due date with it.
- **Home Assistant tile:** a new widget opens a chosen Home Assistant dashboard, handy for wall tablets in kiosk mode. Several tiles for several dashboards are possible.
- **External meal calendar:** meals from a linked calendar such as Mela now also appear in the meal plan widget and the wall display, and the reminders widget no longer reports a missing meal when the calendar has one.
- **Fixed:** accounts set up as wall display see the current version number again.
- **Guides:** both user guides now describe devices as assignees, repeating after completion and the Home Assistant tile.

## 0.79.3

- The integration manifest now declares the Home Assistant category Productivity & information, so the Marketplace can sort Alltagshub correctly.

## 0.79.2

- The global add menu opens the same task editor as the Tasks module, including recurrence and details.
- The calendar filter correctly distinguishes people from rooms.

## 0.79.1

- R3 audit: safer automation completion, clearer daily overview and contextual help, mobile forms and tablet navigation.
- Task start dates, multiple weekly occurrences, flexible monthly distribution and household vacations.
- Device assignees with separate human effort and machine runtime; reversible backlog archive.
- Improved demo navigation, quick creation and theme preview; calendar spacing, pantry, validation and recipe search improvements.

## 0.79.0

- Guided tours on the existing interface with a spotlight, progress, back, skip and resume.
- Tutorial center on the dashboard, in Settings and the ellipsis menu; contextual help and a tour for new features.
- Safe local practice exercises never change real tasks, shopping, finances, AI or points. Progress and the completion badge are stored per account and role in the browser.
- Module tours respect enabled features and permissions; a separate kids mission, quieter teen presentation and copy in nine languages.

## 0.78.1

- Mobile header: light/dark mode stays directly accessible.
- Calendar: one disclosure indicator per filter, distinct task and event filters, and a compact event view selector.
- Metrics and points: equal-height cards and aligned values, including cards without progress bars.
- Meal plan: a quieter past-days toggle, shown only when past days exist.

## 0.78.0

New tasks support arbitrary due dates. Feedback distinguishes creation, deletion, completion and reopening, and preserves the originating page. A gear beside page titles opens layout settings. Compact settings navigation and calendar filters support narrow devices. Empty past weekdays can be shown in the meal plan. Ambiguous recipe quantities require clarification before scaling, while package weights are preserved.

The AI daily briefing is hidden by default. With AI enabled, add it through Customize start page → Widget. It only requests planning ideas after explicit consent to data transfer. Autumn and Halloween themes include leaves, pumpkins and bats and honor existing decoration and motion controls. Shopping reconciliation provides a server-calculated preview of additions, changes and removals for the selected list (up to twelve examples per change category plus the remaining count). Manual and purchased entries remain unchanged. Goals show the current week and remaining points.

## 0.77.1

Layout fixes for the seasonal themes and the navigation.

- **Seasonal greeting:** the artwork now has its own space on the right. Greeting, "Customize start page" and "Wall mode" sit together below the greeting and never run under Santa Claus, the trees or the fireworks. On a narrow greeting, for example next to the sidebar, a smaller motif moves to the top right.
- **Header line:** the coloured line below the header only appears with Playful, and it is thinner.
- **Navigation:** "New page" moved into Manage. The group "My pages" only appears once you have own pages, so the top navigation no longer gets an extra entry.

## 0.77.0

Every page can be arranged like the start page, own pages, playful seasonal themes and the fixes from the 15 December audit.

- **Customize page on every page:** shopping, calendar, recipes, pantry, finances, family and all other areas have "Customize page". Move or hide the sections of the page and add widgets in between, with the same edit bar as the start page: Widget, Undo, More, Cancel and Done. Layouts are saved per device type in your HA account.
- **Own pages:** "New page" under "My pages" creates a page with its own name and icon. Fill it with widgets like the start page. Own pages appear in the sidebar and in More on phones. Rename, change the icon or delete them in the edit bar under More.
- **Start page:** one entry "Customize start page". The start view (whose tasks, what opens on start) moved into its More panel.
- **Seasonal themes, now playful:** Christmas with a waving Santa Claus, a light chain and snowflakes. New Year's Eve with fireworks and golden sparks. Winter with snowy firs, a snow edge and calm flakes. New: Easter with a bunny, painted eggs and a meadow, and Summer with sun, sea, sailing boat and gulls. Choose Subtle, Festive or Playful, and switch animations off separately. With reduced motion everything stays still. The previews show each theme's own motif and mark the active one with "✓ Active".
- **Finances:** a booking, budget, contract or recurring booking opens on its own, without backup, export and access management. Each form has its own title. Amount errors appear right at the field, the cursor jumps there and all other input stays. An untouched form closes without a question. "Add booking" sits next to the book choice on phones; a new book is created from the book choice. An empty book shows one start hint instead of five empty charts. The contract field is now called "Cancel by". Savings goals show the percentage and "Goal reached", also above 100 %.
- **Shopping:** clearing the product name also clears the category and quantity the search filled in, so you can leave the list at once. A quantity you changed yourself keeps the draft. "Fruit and milk beverages" is now called "Fruit milk drinks"; fruit juices stay under drinks.
- **Navigation:** a new area always opens at its heading. Inventory and Finances have the same order everywhere. Finances can be one of the four phone shortcuts.
- **GitHub Sponsors:** support Alltagshub monthly or once on GitHub Sponsors. Links in the README and under Settings → General → Support Alltagshub. Nothing is locked; every feature stays free.
- **Smaller fixes:** a missing meal and an empty task list are no longer repeated twice on Today. The maintenance form hides the other create actions while open. Empty inventory and profile forms close without a warning. From the full task form you can go back to the quick task. The standalone test closes its database before cleanup.

## 0.76.0

- Three optional seasonal themes: Christmas (evergreen, cranberry and ivory), New Year’s Eve (midnight, champagne and gold) and Winter (ice blue, snow and slate). All support light, dark and system modes.
- Dedicated seasonal theme selection, subtle greeting accents and locally stored device preferences. No animation, external images or automatic theme changes.
- Contrast, theme switching and responsive screenshot coverage.

## 0.75.0

- Quick tasks can be scheduled for today or tomorrow without opening the full editor. The actual date and save action follow the selection; the title, project and assignment stay intact.
- Date changes respect the household calendar, existing permissions and cancellation/validation rules.

## 0.74.0

- Project filters for overdue tasks and tasks due today, combined with search and existing sorting.
- Project cards show deadline counts and task labels for unfinished scheduled work. The household date is used; completed or unscheduled tasks do not count.

## 0.73.0

- Sort project tasks by due date, priority or name, without changing stored tasks. Completed items follow open items in urgency sorts; undated items follow dated items in date order.
- Reset filters restores the original order; empty task previews explain the selection.
- Collapse a long project preview at any point. Keyboard focus remains on the available preview control or selected status filter.

## 0.72.0

Project navigation improvements.

- Combine search and status filters without showing projects whose matching tasks have a different status.
- Find names regardless of accents or ß/ss spelling.
- Reveal five additional matching tasks at a time without leaving the project overview; collapse back to five after reaching the end. Keyboard focus stays on the control.

## 0.71.0

Faster task creation and clearer projects.

- Create a one-time task for today with one title field from Create new or My tasks. It is assigned to the linked household member when a unique link exists, with a default duration of 15 minutes.
- Enter saves the quick task. Open details to change the date, assignment, duration and other fields in the existing editor without losing input.
- Projects support search across project and task names and filters for unfinished, completed and unscheduled work. Each card previews at most five tasks.
- Add a task for today or a detailed task draft directly from a project. Its project is retained while protected settings are unlocked.
- The task library explains why templates without active scheduling do not appear in the daily plan.
- Quick creation uses the existing permissions, conflict checks and save path.

## 0.70.0

Corrections from the live audit.

- The start page editor protects open drafts during navigation and identifies the layout still being edited after resizing.
- Calendar errors offer Retry. New calendar widgets start with a week strip.
- Simple ingredient amounts in parentheses scale with servings. Larger display amounts round to whole numbers.
- Shopping impact previews list ingredients requiring manual review and missing recipes individually.
- Changing a shopping unit preserves an amount already entered.
- Projects can start with a new task. Save messages explain the task library.
- Delete dialogs identify tasks, shopping items, meals and inventory objects. Purchase and warranty dates retain their year.

## 0.69.0

Quality before release.

- **Accessibility check:** every build now tests the main pages and the start page editor on desktop and phone, light and dark, against WCAG 2 A and AA with axe-core. No violations were found.
- **Start page editor:** while the widget library, templates or transfer panel is open, the edit bar no longer sticks to the top, so the widgets below stay reachable on phones.
- **Load time:** measured render times stay between 10 and 30 ms per page with test data; nothing needed changing.
- Complete product test of 0.63.0 to 0.70.0 with all automated tests, screenshots in German and English, light and dark.

## 0.68.0

Fixes from the third audit.

- **Start page:** the older options button and its section are now both called "Start options", so they are no longer confused with "Customize start page".
- **Recipes:** "+ ⅓ serving" and "+ ½ serving" stay on one line on phones.
- **AI settings:** "Test connection" and "Save AI settings" no longer touch each other.

## 0.67.0

Finances: category rules.

- **Category rules:** decide which category an imported booking gets, for example "REWE" → Groceries, optionally for expenses or income only. New statement imports and the bank fetch use them right away, and the import preview already shows the category.
- **Apply to earlier bookings:** imported bookings that still have the category "Bank" get their category afterwards. Categories you changed yourself stay as they are.
- **Monthly overview:** shows how expenses changed compared with the previous month.
- Rules are part of the finance book backup and restore.

## 0.66.0

Four new start page widgets with real data.

- **Weather:** current condition and temperature from a Home Assistant weather entity, with humidity and wind from size M. By default the wall display entity or the first one found; pick another with the gear.
- **Collection:** the next pickup from a calendar, for example "Tomorrow · Paper bin", with a reminder the day before. By default the calendar from the waste collection setting.
- **Shopping budget:** what is left this month, with spent and budget from size M.
- **Note:** your own text up to 500 characters, also several notes. Note texts stay out of exported layout files.

## 0.65.0

Calendar and family.

- **Filter appointments:** above the day agenda, "Filter appointments" narrows the loaded appointments by calendar and title. Apply uses the choice, Reset shows everything again. Tasks, meals, holidays and your saved calendar connections stay as they are, and no extra calendar requests are made.
- **Three views:** Week, List by date, or By calendar. Multi day appointments appear on each day in the list and once per calendar.
- **Family profiles:** appointments can be filtered there too. An outdated preview can no longer be taken over as a draft.

## 0.64.0

Wall display hardening.

- **Child lock:** leaving the wall display always asks Home Assistant whether a PIN is set. A connection error or an unclear answer never unlocks it; you get a retry instead. Exiting the browser fullscreen does not unlock it either.
- **PIN dialog:** works with the keyboard, keeps the focus inside, restores it on cancel and scrolls on small landscape screens. Buttons are at least 44px.
- **Separate sessions:** appointments, photos and lock state belong to the signed in account. When the account or access changes, the wall display clears them and loads them again.
- **No outdated data:** late calendar or photo answers from an earlier day, folder or calendar choice are ignored.

## 0.63.0

Customizable start page. The roadmap steps 0.63.0 to 0.63.9 are released together in this version.

- **Edit mode:** "Customize start page" opens an edit bar with Widget, Templates, Undo and More. Nothing is saved before Done; Cancel discards the draft. In normal use no edit controls are visible.
- **Twelve widgets:** tasks, calendar, family, overdue, projects, meal plan, shopping list, pantry, maintenance, reminders, weekly goals and quick actions, in a searchable library with groups. Only modules that are enabled and shared with you are offered.
- **Four sizes with their own content:** S shows a number, M a number with what comes next, L a list you can tick off, XL the list across the full width. Change the size with S M L XL, by dragging the corner on desktop or with the picker on phones.
- **Options per widget:** whose tasks, today or this week, and how many entries. The task widget can be added more than once.
- **Moving:** grip with mouse, finger or pen, long press on touch devices, or arrow keys. Other cards move along without overlaps. Undo also works with Ctrl+Z.
- **Layouts per device:** desktop, tablet, phone and wall tablet each keep their own layout in your HA account. A new device type gets a layout generated from an existing one.
- **Templates:** Everyday, My day, Family hub, Kitchen & shopping, Minimal and Wall tablet. The wall tablet keeps clock, weather and the discreet view above the widgets.
- **Import and export:** copy a layout from another device or move it as a file. Files hold only widgets, sizes and options, no people and no household data.
- **Accessibility:** keyboard moving with announcements, focus stays on the edited control, 44px targets (52px on wall tablets), reduced motion respected.

## 0.62.1

- **Brand and sidebar:** on desktop the logo now sits at the top of the sidebar, so logo and sidebar form one column instead of two separate surfaces. Collapsed, the sidebar keeps the logo. "Collapse sidebar" moved to the bottom of the sidebar. With the Home Assistant sidebar docked, the extra menu button is gone.
- **Rewards:** a new reward is titled "Add reward" instead of "Edit reward".

## 0.62.0

Second live audit on a real installation, a new meal plan and bank statements for finances.

- **Today:** greets you by name depending on the time of day ("Good evening, Christoph") and sums up the day in one line: date, open tasks and dinner. Hints sit in one compact card. Shared goals show "Goal reached" instead of "5 / 4". The reward points tile looks like the others.
- **One date format:** this year "Fri 18 Dec", other years "18 Dec 2027", months "Dec 2026" (also in challenges and finances), weeks "Wk 50", durations "1 h 30 min". No more "Sunday · Sun 13 Dec" doubles.
- **Meal plan:** one row per day with fixed places for lunch and dinner. Empty places read "+ Lunch"; planned meals have "Recipe" and a bin button with labels instead of ↗, pen and ×. From Saturday the plan opens next week; past empty days are hidden. The AI card opens directly below the switch. Clear arrow icons.
- **Recipe to shopping list:** "1 courgette" becomes item "courgette" with quantity 1, ingredients get their catalogue category, and ingredients with enough stock are left out.
- **Finances:** import bank statements as CSV or CAMT (XML) with preview; repeated imports add nothing twice. Optional read-only fetch through Enable Banking with your own free account: login and TAN at your bank, no payments, no bank login data in Alltagshub. Months without bookings are hidden in the charts, "Balance incl. planned" adds booked and planned, fewer main buttons, no explanation text.
- **README:** four new pictures (shopping, house, money, design), a short text under every picture, and the animated demo at the top is gone.
- **Fixes:** deleted tasks no longer show up in the calendar and Today (history and points stay). Expired stock says "expired" and the tile reads "Check dates". Saving settings stays in settings. Deleting maintenance says "Maintenance deleted." and confirmation buttons read "Delete".
- **Display:** no double lines in the family card, shopping list and challenges. Disclosures look the same everywhere. Pantry form without a useless Cancel, full width category; maintenance buttons in one row; family quick actions with the plus in line; new profile form titled "Add profile"; timers without explanation text; reminder delete in red; "+ ⅓ serving" instead of "+ ⅓".

## 0.61.0

Fixes from a live browser audit of 0.60.0 on a real installation.

- **Shopping:** Enter in the item field adds the item. The quantity stays empty until you set it, instead of showing 1 piece and saving nothing. A full catalog name gets its category. In shopping mode "Remove completed" is hidden, so a tap after ticking off cannot clear the list. The completed section is called "In cart", like the counter.
- **Dialogs:** dialogs with an input field put the cursor in the field, not on Cancel. "Appointment from text" reads the text with "Read text".
- **Tasks:** after saving, the app goes back to where you started (My tasks, Calendar, Today, Projects) instead of All tasks. One confirmation instead of a dialog plus a notice. The scheduling area of the editor no longer shows "New task" after you typed a name.
- **Maintenance:** the counter start value is taken when you save, if the entity reports a number. Changing the entity starts counting again. The entity is chosen through a search field instead of a list with over a thousand entries. The counter field only appears with an entity and has a short label. "Every month" instead of "1 months", "Due today" for items due today. Archived items can be deleted for good.
- **Inventory:** a refused document link says why (access key or token in the link). Errors show as a red message.
- **Search:** finds inventory items too, shows dates in your format and briefly highlights the opened result.
- **Meal plan:** the AI suggestion card stays where the "My recipes" card was. When no suggestion is possible, the card says why. "Original recipe servings" only appears if the recipe has none.
- **Pantry:** "Best before" instead of "Date", no "Warning: 0 · Target: 0" for unset rules, the consumption dialog asks for "Quantity (g)".
- **Statistics:** months as "Dec 2026" instead of "2026-12", times in minutes or hours, consumption rows name the amount instead of only the unit.
- **Family:** one name everywhere ("Family"). Pet profiles no longer offer packing list or vacation, and only "Fed" is the main button.
- **Recipes:** "Generate image" says that a recipe name is needed first.
- **Design:** older buttons (calendar selection, claim and release, add ingredients, actual time, row menus) follow the pill buttons. Delete buttons look the same everywhere; the delete confirmation is readable in dark mode. The selected appearance (System, Light, Dark) is visible. "Save this week" is no longer a second main button. Inventory links are no longer browser blue. The wall display shows an exit icon instead of a lock when no PIN is set. Timer fields have visible labels.
- **Logo docs:** docs/BRANDS.md explains that no PR in the brands repo is needed since HA 2026.3.

## 0.60.0

The rest of the 0.58 to 0.61 roadmap and ideas AH-025 to AH-036 from the product audit.

- **Shopping without a connection:** adding and ticking off items also works offline. Waiting changes are shown and sent exactly once when the connection is back.
- **Shopping budget:** enter amounts after shopping, refunds included, with a monthly total and an optional budget. No bank connection; children and guests don't see it.
- **Pets:** a family space of type Pet with Fed, Walk, Vet and Hand over care. Logging "Fed" twice within three hours asks first.
- **Appointment from text:** paste a message; Alltagshub reads title, date and time in your browser and opens a draft to check.
- **Preparation task:** turn an appointment into a shared task for the day before, after you confirm.
- **Picture routines:** child dashboards show the current step as a large picture and all steps as a picture strip.
- **Maintenance by counter:** operating hours or cycles make a maintenance item due once per threshold.
- **Use expiring food first:** "My recipes" prefers recipes that use stock expiring soon and names it.
- **Completed automatically by …:** tasks show which device completed them.
- **Planning & organising:** optional self-reported organising time per person shows up in statistics, with no ranking.
- **Automation recipes:** ready-to-copy YAML for NFC tag, washing machine, robot vacuum and button, with trigger, effect and undo.
- **Diagnostics and repairs in HA:** diagnostics download without personal content; repair notes when an AI provider, waste calendar or device is missing.
- **Accessibility:** clear keyboard focus, higher accent contrast (Linen, Mist), reduced motion respected.
- **Logo:** logos for light and dark backgrounds, shipped with the integration so Home Assistant shows them.
- **Quality:** full-household backup and restore test, migration of older backups, load test with 500 tasks and 2,000 recipes. Found and fixed along the way: restoring shopping bookings failed.
- **English changelog:** GitHub release notes are now in English (this file); the German log is in CHANGELOG.de.md.

## 0.59.0

Works through the 0.58.0 product audit (AH-001 to AH-024).

- **Suggest week without AI:** the meal plan can again suggest a week from your own recipes, offline and without AI. With AI set up, the same card starts with AI and "My recipes" is one tap away; without AI the AI button is greyed out.
- **AI privacy:** "Include my recipes" is now off by default. The code documents exactly what is sent to the AI provider.
- **Members can add tasks:** household members without HA admin rights can create tasks. Device links and settings stay with admins; children, guests and displays cannot create tasks.
- **More room:** up to 500 tasks instead of 100.
- **Waste calendar:** if the calendar does not answer, you see why, when the last successful sync was, and that it retries in 30 minutes. Pickup dates in tasks read 12.06.2027.
- **Copy an absence:** a private vacation can be copied into task planning after confirmation. Only the dates move; title and note stay private.
- **School holidays:** lessons set to "Cancel during school holidays" no longer trigger private reminders on confirmed holiday days.
- **Lesson cancellations:** dates like 12.06.2027 instead of 2027-06-12; impossible days are rejected.
- **Recipe import:** short links and redirects work; every hop is checked again.
- **Pantry history:** older bookings are kept as monthly totals in the summary and in backups.
- **Inventory:** document links (https, /media, /local) are clickable; links with access tokens are refused.
- **Smaller fixes:** Today names the "Alltagshub list" when another list is selected on the shopping page; language changes wait for open drafts in every language; delete buttons in the demo and on recipe photos have names for screen readers; "Configure" on the integration in HA links to the panel.

## 0.58.1

- **Menu:** calmer sidebar with only the active area highlighted; "Collapse sidebar" has a clear icon and no misleading arrow.
- **Readability:** the active settings tab is readable again; filters such as All / Overdue / Today / Week / Done fit on phones.
- **Tasks:** Edit after a search responds on the first tap; an untouched new draft closes without asking; Delete stays on one line and is red. Completing a task with open checklist points asks first, ticks them too and restores them on undo.
- **Small things:** a new recipe is titled "New recipe", opened recipes scroll into view, filters in All tasks show short defaults, planning uses the full width on tablets, the Shopping mode button is easier to spot.

## 0.58.0

- **Clear design rules:** one type scale, consistent spacing, calm pill buttons (main action in colour, others softly tinted, delete tinted red), equal-height fields with one select arrow, slim progress bars. Written down in docs/DESIGN-RULES.md.
- **Tidier forms:** labels sit at the same distance everywhere, spacing between fields and before empty states is back, button labels no longer break mid-word, action rows wrap cleanly.
- **Child dashboards:** colourful header per age level, large rounded cards, fitting emojis per task, big pill buttons, gold stars and a small celebration when everything is done. Teens stay calmer.

## 0.57.0

- **Meal ideas with your recipes:** the AI card in the meal plan can include the titles of your saved and imported recipes. Matching ideas are marked "From your recipes" and link your existing recipe when adopted.
- **Season:** the request names the current season, so ideas use seasonal ingredients; the AI answers in the interface language.
- **Images:** new AI dishes can get a generated image saved with the recipe. Importing a recipe by URL also loads the page's recipe image.
- **Greyed out without AI:** without AI the meal plan shows the card greyed out with a note and "Set up AI". The rule-based week generator was removed (it returned in 0.59.0 as "My recipes").

## 0.56.1

- **Polish:** count words follow the number (1 pozycja, 3 pozycje, 5 pozycji).
- **Phone layout:** in All tasks, Edit sits below the task so titles and weekdays get the full width; metric tiles look the same everywhere; segmented controls with up to three options fit; the calendar room filter is short and no longer cut off.
- **Fixed:** buttons such as "+" or "+ Reward" could stay greyed out after a background refresh.

## 0.56.0

- **Five new languages:** Polish, Danish, Spanish, Italian and Swedish, each with the full interface (over 2,300 texts), dates and Home Assistant texts. Alltagshub now speaks nine languages.
- **Assist in every language:** questions about meals, tasks and the shopping list, and ticking off by voice, work in all nine languages; the answer comes in the language of the question.
- **Push reminders in every language:** matching the HA language automatically or set per member.
- **Support Alltagshub:** a calm settings section with Buy Me a Coffee and GitHub Sponsors. Nothing is locked; every feature stays free.

## 0.55.0

- **French and Dutch:** the full interface in French and Dutch, over 2,300 texts including task templates, error messages and dates. Alltagshub follows the language in your Home Assistant profile.
- **New bottom menu on phones:** a floating bar with space to the edge, calmer background and the active page as a coloured icon.
- **My tasks:** filters in one bar instead of two rows of buttons, empty groups hidden, compact rows without a drag handle on phones.
- **Family:** "Points & goals" is a card like the other areas.
- Smaller texts: pantry shows "Expiring soon"; the recipe import button no longer wraps.

## Earlier releases

Releases up to 0.54 are documented in German, with a short English summary per item, in [CHANGELOG.de.md](CHANGELOG.de.md).


**Kitchen devices and actions:** Administrators link recipes to HA entities (read-only status) and scripts/automations. Every execution requires explicit confirmation.


**Recipe sharing and cooking videos:** Android share sheet → Copy recipe and open → Import shared recipe. Clipboard access is explicit. Video import uses public structured metadata or pasted recipe text/transcripts; no automatic audio transcription.


**Supermarket profiles:** Independent aisle ordering per store, selectable per list. Administrators may opt in to an arrival reminder using a HA zone and a person with mobile notifications enabled. Only on entry with open items, once daily; no location history.


**Preparation and thawing:** Create a shared reminder with date, time and note from a saved meal. It is independently editable in the notification center. Mobile delivery uses the existing reminder settings.


**Recurring Mealie sync:** Administrators can enable a one-way sync every 6, 12 or 24 hours, run it manually or disable it. The token is stored separately in HA. Local changes, deletions and conflicts are not overwritten; missing remote recipes are not deleted locally. Images remain part of the manual import.
