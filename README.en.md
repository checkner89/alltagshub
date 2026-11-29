# Alltagshub for Home Assistant

**Your everyday. Your home. All in one place.**

Alltagshub (formerly Haushalt Planer) is a local household organization panel for Home Assistant. Current version: 0.4.1. Shopping, pantry, recipe library with Mela file exchange and meal planning are available; room assignment and conservative ingredient matching are available.

## Features
- Weekly calendar, task library with optional scheduling and recurring tasks.
- Budget-aware assignments, availability, absences and remote-work preferences.
- Read-only HA calendar availability and opt-in device state transition completion.
- Optional Companion App reminders, workload statistics and actual time entry.
- Setup guide, administrator settings with optional additional password and confirmed data reset.
- Responsive, automatic light/dark and German/English UI.

## Install
Add `checkner89/haushalt-planer` as a custom integration repository in the HA Marketplace, download, restart HA, then add Alltagshub under Settings → Devices & services. Existing users only need to update and restart. The integration domain, repository and storage remain unchanged.

Task viewing and completion use your HA session; configuration requires admin rights. Device rules never start devices, and external calendar events are never edited. Future weeks are read-only previews. Actual time is not inferred. Reminder delivery requires HA to be running at the selected time. Data reset retains the password and does not delete HA devices or calendars.

See the [German guide](README.md) for detailed behavior, limitations and setup.

## Demo and templates
Try the isolated interactive sample calendar, tasks and statistics from the setup guide or Settings → General. Nothing is written to HA. Search 63 templates in eight categories and add individual names and descriptions to your task draft without scheduling them.

## Shopping
The shared local shopping list supports quantities, ten categories, notes, editing, checking off and clearing completed items. Alternatively select an existing HA to-do list to add, complete or delete items directly via native actions. No copying or synchronization between sources. Disable the module under General without losing local items. Reset clears only local shopping data, not external lists.

## Pantry
Track quantities, minimum stock, structured units, location, category and optional date label. Filter low stock or dates within seven days and add shortfalls explicitly to the local shopping list. Duplicate open names are blocked. No external lists are modified. Disabling retains stock; the confirmed reset removes local pantry items. Recipe matching is planned.

## Recipes and Mela
Create and edit recipes, search, favourite, import Mela JSON or ZIP exports up to 500 MiB and export individual recipes. JPEG/PNG images are stored privately and optimized to 1600 pixels; existing Mela IDs are skipped. Simple numeric amounts scale for recognized units. No live Mela synchronization. See the German guide for limits.

## Support
☕ Alltagshub is free. If it makes your everyday life easier, you can support its continued development by [buying me a coffee](https://buymeacoffee.com/christophht). Contributions are optional and all features remain free.

Large imports use 256 KiB chunks, max 2,000 recipes, 1 GiB expanded archive, 64 MiB per recipe. Images are optional, privately stored with a 1 GiB media budget and 128 MiB free-space reserve. Pages contain 24 recipe summaries with thumbnails; details load photos separately via authenticated HA websocket. Invalid recipes and omitted photos are reported. Re-import retains existing text and can restore missing images. Include alltagshub_media in HA backups. Navigation is grouped into Home, Shopping, Kitchen and Manage.

## Meal planning
Plan meals for seven days, navigate weeks, add a free-text dish or select a recipe, choose breakfast/lunch/dinner/snack, servings and a note. Up to 3,000 local entries, with a module toggle. Select an existing dedicated HA meal calendar under Settings → General (e.g. Mela's selected Apple calendar if exposed in HA). The weekly view reads events via the signed-in HA user's calendar.get_events permissions and displays titles at their start date separately, read-only. No calendar writes, persistent external event storage, direct iCloud access or automatic matching of external events to recipes. Live Mela interoperability needs testing.

## Rooms and ingredients
Create rooms under Settings → General, optionally assign each task or template to a room, and filter tasks and calendar by room. Same template can be used in different rooms. Renaming does not reschedule tasks; historical records keep their room label. Removing a room unlinks tasks, not deletes them. Room catalog is local and independent of HA areas.

Calculate weekly ingredient requirements from local linked recipes, scaling clear numeric serving counts and quantities with compatible units (g/kg, ml/l, pieces). Match exact normalized names. Unclear quantities or meals without recipes require manual review. Explicitly add shortfalls to the local shopping list; existing open names are not modified, and incompatible units need checking. No stock consumption or food-safety assessment. No external list writes.

## Stability & performance
Automatic refresh pauses during editing. Ingredient reports remain visible while the revision is unchanged; adding shortfalls checks the revision server-side. Meal recipe selection omits thumbnails. Responsive layouts, long names, focus indicators and touch targets were refined. Language switching is deferred during active requests. Automated tests are not a substitute for live browser testing.

## Home maintenance (0.3.0)
Home → Maintenance: recurring and one-time deadlines, eight optional templates, seven categories, due date, days/weeks/months/years, room and optional HA entity and note. Choose intervals from manufacturer or professional guidance. Status and room filters, overdue and next-30-day overview. Completion date starts the next interval; one-time tasks close. Archive/restore retains history (up to 200 entries including archived, last 200 completions per entry). History includes dates, title, room, entity, optional note and signed-in HA user name. All authenticated users can use the shared module. No device control, automatic completion or push reminders. Disable without data loss; confirmed household reset clears local maintenance data.

## Backup and restore (0.3.1)
Settings → General: unlocked HA administrators can download a full ZIP or selected shopping, pantry, kitchen (recipes and meals), or maintenance backup. Local saved data and available recipe images are included; passwords, external calendar events and external lists are excluded. Unencrypted; store securely. Back up the current state before restoring. Upload and validate, inspect counts, then type RESTORE to replace included modules, not merge. Revision checks prevent restoring over intervening changes. Full restore disables imported reminders, personal calendar links and automatic device completion; existing password and external meal calendar remain. Missing room links in maintenance-only restores are removed. Limits: 1280 MiB archive/uncompressed contents, 128 MiB JSON, available disk and browser memory. Desktop recommended for large downloads. No scheduled backups or native HA restore.

## Personal dashboard (0.3.2)
Home → Dashboard is the default landing view. Six configurable cards: open tasks today, overdue tasks, today's local meals, overdue or next-30-day maintenance, open local shopping items and low pantry stock. Each shows a total, up to five entries and a shortcut to its module. External calendar/list entries are not aggregated. Disabled modules are hidden. Customize visibility, order, task person filter and startup page (dashboard or calendar). Layouts are saved separately per authenticated HA account across devices, without admin rights or changes to shared planning. The person filter is not access control. Personal layouts are not included in portable household ZIP backups or affected by household reset; missing persons fall back to everyone.

## Native HA entities (0.3.3)
Nine sensors and three binary sensors under Settings → Devices & services → Alltagshub. Shared household totals: open current/older tasks, open tasks today, overdue tasks, open local shopping items, low pantry stock, maintenance due today or earlier, first locally planned meal from today and its date, and current-week completion percentage excluding skipped tasks. No meal times or completion status are inferred. Binary indicators for overdue tasks, low stock and due maintenance. Module-disabled sensors become unavailable; no meals or tasks for the percentage yield unknown. Stable unique IDs, push updates after saved changes and at date rollover. Entity IDs may differ on conflicts. The meal title sensor is disabled by default because enabling it may record private meal names in HA history. No external list/calendar aggregation, person filters, device actions or automatically created automations. Use the actual registered IDs in your own dashboards and automations.

## Native HA areas and floors (0.3.4)
Settings → General → Rooms → Load HA areas: unlocked administrators can import individual existing HA areas with their floor metadata or explicitly link an existing local room. Duplicate area links are rejected. Local names and IDs are preserved; optionally adopt the HA name. Floor metadata refreshes when saving settings. Missing areas remain local and may be unlinked. No automatic import or deletion sync. Task planning and maintenance offer a button to group entity choices by linked room, using explicit entity areas before inherited device areas and respecting read permissions. Other entities remain selectable. No HA registry writes or automatic device assignment. Full backups retain local area references; relink if restoring to another HA instance.

## Notification center (0.3.5)
Settings → General → Notification center centralizes per-person Companion App device, language, daily delivery time and optional evening open-task reminder. Select today's own tasks, due maintenance, low stock, best-before checks (positive stock, dates past or within three days), and a count summary of own open tasks, local shopping and today's local meals. Disabled modules are omitted. New content is opt-in; legacy reminder settings remain active. Quiet hours may span midnight; messages during quiet hours or configured absences are skipped, not replayed. Each notification type has at most one attempt per person per day, same-minute types are combined, and attempts are persisted before delivery. No automatic retry for missed or failed attempts. Shared devices may receive separate personal messages. No automatic HA automations; full restore disables imported reminders. Best-before dates are not a food safety determination.

## Cross-module demo (0.3.6)
Try demo below the navigation or in general settings, including non-admin users. Ten sample views for Alex and Sam: dashboard, calendar, tasks, statistics, shopping, pantry, recipes, meals, maintenance and management. Interactively complete tasks, edit the sample shopping list, adjust stock, favorite recipes, scale servings, plan meals and add ingredient shortfalls to sample shopping. Record maintenance with simplified history and follow-up dates, manage sample rooms and dashboard cards, preview notifications and backup counts. These are simplified simulations, not every production editing feature. Real file transfers, HA calendars, device actions, native sensors and notifications are not used in demo. Browser component memory only; reset restores examples, exit discards them and returns to the previous view/drafts. Requires a loaded integration.

## One-time tasks (0.4.1)

Select One time in scheduling and enter a fixed due date. Missed dates are recovered after HA downtime. Completed one-time tasks do not recur. Reschedule an open task in settings; replacing its occurrence resets checklist progress. Create a new task to repeat a completed one-time task.

## Extended household organization (0.4.0)

Tasks have low, normal or high priority and a library filter. Define up to 30 unique checklist items per task; each scheduled occurrence has independent progress and is completed separately. Priority does not change automatic allocation. Older data and backups remain compatible.

## Save confirmation (0.3.19)

Successful settings saves show a confirmation dialog with a check mark and OK. Failed saves retain the draft for correction.

## Cooking, meal planning and HA integration (0.3.18)

Cumulative release of feature packages 0.3.16–0.3.18. Cooking mode displays existing instruction paragraphs, with an ingredient checklist and optional screen wake lock where supported. Add remaining ingredients to the local shopping list in one confirmed batch. Exact open duplicates are skipped; differing amounts remain separate. Plan recipes directly using selected servings, reopen with planned servings, and specify unknown original servings per meal for conservative stock matching. New read-only sensors expose recipe count, meals today, expired stock, shopping pending and stock expired; disabled modules are unavailable.

## Recipe details (0.3.15)

Recipe details offer a compact action menu, ingredient checklist and serving controls. If the original serving count is missing, specify it for the current view. Serving adjustments and checkmarks are not persisted; ambiguous quantities and instructions remain unchanged.

## Task library (0.3.14)

Search tasks by name, description or room and combine room and scheduling-status filters. Calendar filters remain independent.

## Consistent dialogs (0.3.13)

Confirmations and actual-time inputs use the app design. Cancel and Escape do not change data. RESET and RESTORE still require the exact confirmation text.

## Transfer safety (0.3.12)

Settings show the save bar only for actual changes; reverted changes are clean again. On phones all four settings tabs are visible without horizontal scrolling.

Mela imports and backups cannot run concurrently. Expired sessions are cleaned up before new transfers; only valid blocks renew the session. Large backup downloads remain memory-bound in the browser.

## Transfer management (0.3.11)

Backup uploads can be resumed or discarded in the same tab, like Mela imports. Transfer progress shows transferred and remaining MiB. Sessions expire after 15 minutes of inactivity; backup downloads remain memory-bound. Tested versions on `main` are published automatically as GitHub releases. The Marketplace picks them up for the custom repository during its next refresh; installation is not automatic.

## Resumable Mela imports (0.3.10)

Resume or discard an interrupted upload in the same tab, starting from the last acknowledged block. The session expires after 15 minutes of inactivity. Reloading or closing the tab loses the local file. If finalization is unconfirmed, check the recipe list first.

## Transfer resilience (0.3.9)

A failed block transfer is retried once while the same session remains available. Identical replay of the most recent block does not duplicate data. Import finalization and restore are never retried automatically.

## Performance and stability (0.3.8)

Fewer background refreshes and DOM rebuilds; hidden tabs pause. All 0.3.7 UX improvements are retained.

## UX review (0.3.7)
Eight collapsible general-settings groups preserve open state during rendering; invalid fields in closed groups are revealed. Compact mobile navigation, responsive inputs, touch targets, focus restoration, unsaved shopping/pantry guard and pending recipe-search invalidation when entering demo. Demo shortcut on dashboard and in settings. Chromium browser tests with a simulated HA backend across DE/EN, light/dark and 320/390/768/1440 px supplement existing tests. No claim of live HA or Safari testing.
