# Alltagshub design rules

Version 0.71.0 · Code: `custom_components/haushalt_planer/static/design-rules.js` (loaded last, so these rules win).

Every new screen follows these rules. If something does not fit, change the rule here first, not a single screen.

## Type scale

| Role | Size | Weight | Use |
| --- | --- | --- | --- |
| Display | 28 px | 720, letter-spacing −0.02 em | Page title (h1) |
| Headline | 20 px | 680 | Section title (h2) |
| Title | 17 px | 650 | Card title (h3) |
| Body | 15 px | 400 | Running text, buttons |
| Label | 13 px | 600, ink colour | Field labels |
| Caption | 13 px | 400, muted | Meta text, hints |
| Micro | 12 px | 600 | Badges, counters, labels of the phone bar (11 px below 360 px width, always one line) |
| Input | 16 px | 400 | Text in fields (prevents iOS zoom) |

No other sizes. No hyphenation in buttons, labels or headings.

## Spacing

4-point grid: 4, 8, 12, 16, 24, 32. Label to field 6 px, field to next field 12 px, inside a card 16 px, between cards 12 px (phone) or 16 px.

## Buttons

- Height 44 px, padding 10 × 18 px, 15 px / 600, pill shape.
- **Primary** (`button.active`): filled accent, white text. One per area.
- **Secondary** (default): tonal background (ink at 6 %), no border.
- **Danger** (`button.danger`, delete/remove actions): tonal red background, red text.
- Icon buttons: 44 × 44 px.
- Help (`.setting-info`): a 20 px muted outline icon in a 44 px hit area, without fill or border. Help never competes with the action beside it.
- A **⋯** menu shows three centred dots of equal size, drawn as shapes and not as text.
- Text stays on one line where possible. Long labels wrap balanced, never with hyphens. Action rows wrap so each button keeps its full label.
- **Segmented switch** (`.segmented`): words in one row, the chosen one in ink with a 2 px accent line below, 16 px above the content. Inside forms and editors it keeps the tonal track with a white pill. Use it to switch between sources of the same thing, for example **My recipes / With AI** in Suggest week (`suggestModeSwitch` in design-rules.js). An option that is not available yet stays visible but disabled, with one short hint below.
- Icon-only buttons always carry an `aria-label` that names the object, for example “Remove room: Kitchen”.
- Row menus (`details.task-options`) open as a popover anchored to their trigger (`.task-menu`). The row never reflows, the trigger stays in place, a click outside closes it, and only one row menu is open at a time.
- Action buttons in one row share the same height (44 px), including text pills like **Catch up**, icon buttons and the drag handle.
- Dropdown menus in the top navigation are plain lists: no fill per entry, a tonal hover and the accent only on the current page.
- On a phone, two or more buttons of one `.care-footer` share the full width of the row. What does not fit moves to a full line of its own, so no button stands alone at the edge.
- An action that ends something the card is about, such as **Withdraw** for an invitation, sits in the title line (`.link-top`) and not next to Copy, Share or Save. In a footer, a danger button is the last one and stands apart on the right.
- A missing connection is not an error of the person. A refresh that nobody asked for repeats itself and stays silent for eight seconds. After that a calm note (`.offline-note`) says that this is the last known state. Red is only for something the person tapped that was not sent.
- When nothing could be loaded at all, `start-state.js` shows one card (`.start-problem`): what happened, that the data is safe, one filled button and, for administrators, the way to the logs. "Unknown error" never appears as a headline. The page tries again every 15 seconds. All styles belong to this state too, so check it in both designs.

## Words instead of boxes

- Numbers are part of a sentence, not a tile: "Open today: 3 tasks · 40 min" (`.look-line`). A page never starts with a row of number tiles.
- A choice with one current value is that value with a small arrow (`pick()` in `look-calm.js`, `.look-pick`). The options wait in the usual menu with a tick on the current one. Use it for filters and periods.
- What is needed now and then folds away behind one word (`.look-more`), a small second action is an accent word such as **+ Lunch** or **Recipe**.
- A row shows one thing to do. Everything else is in its **⋯** menu.
- Only a real deadline that has passed is red, and only its date.
- Tap areas stay 44 px high, also where only a word is visible.

## Everyday views and configuration

- Keep recurring actions in the everyday module. Put infrequent configuration and external imports in settings; retain a direct settings shortcut where useful.
- Place supermarket management in household settings and the aisle-order selector on the shopping list. Calendar source selection belongs in settings; personal selection remains available in device settings.
- On phones, the text of an overdue task keeps the full row width. **Catch up** follows below on the right, everything else (person, day, swap, release) is in the three-dot menu. Drag handles only appear for a mouse or trackpad.
- On phones, meal rows keep the title in a flexible column and allow action buttons to wrap at 44 px minimum touch size. Horizontal filter strips scroll rather than truncate labels.

## Fields

44 px minimum height, 12 px radius, 1 px border (ink at 20 %), surface background, custom chevron for selects. Focus: accent border plus a 3 px accent ring. Textareas start at 96 px. A continuous date range uses one calendar with explicit start and end selection and Apply / Cancel. Native date and time fields drop the look of the system (`appearance:none`) on pages and in windows alike, otherwise iOS draws them wider than their column. Keep days touchable, show the range with text as well as color, and preserve the draft on cancel.

## Surfaces and colours

- Page: `--bg`. Cards: `--surface`, 20 px radius (16 px on phones), hairline border. Every card that lies directly on the page takes `--page-card-radius`; boxes inside a card use 12 px.
- Accent only for the primary action, the active state and links.
- Two page styles exist on every device (`data-surface`, `look-calm.js`): **Panels** (default, lists on `--surface`) and **One Sheet** (no fills, one hairline `--look-line` between parts). Every new page has to work in both. The child view and the wall display keep their own design.
- Windows (`dialog`) follow the page style: their parts are separated by one hairline, folds are plain rows with the arrow at the end, no box inside a box, and secondary buttons are tinted with a 10 px radius. New windows are added to `WINDOWS` in `look-calm.js`.
- What belongs together stands on one panel, 8 px apart from the next (`--look-gap`). No panel inside a panel.
- The year in review (`.year-review`) is the one place with full-colour pages: sage, plum, blue, clay and green gradients with white text of at least 4.5:1, one big number or name per page (76, 56, 44 or 32 px depending on its length). Do not reuse these colours for everyday pages.
- Success, warning and danger only for status, always with text, never colour alone.
- No coloured side or top stripes on cards.

## Dates and durations

One format, made by `displayDate`, `displayMonth`, `displayDateTime` and `formatDuration` in design-system.js. This year "Fr., 18. Dez." / "Fri 18 Dec", other years "18. Dez. 2027", months "Dez. 2026", date with time "Fr., 18. Dez., 19:00", durations "25 Min." / "1 Std. 30 Min.". Never put a weekday in front of a date; the date already has it. No ISO dates or months in visible text.

## Capital letters

- English: Title Case for everything that names a thing or a command: page titles, headings, areas, tabs, buttons, menu entries and window titles ("Shopping List", "Add to Shopping List"). Articles, conjunctions and short prepositions stay small unless they come first or last or belong to the verb ("Bring In from Another App", "Turn On a Light").
- English: everything that says or asks something is a normal sentence: explanations, questions, answers, messages, states and empty pages ("No pet yet"), labels of fields and switches, options, and the household's own words, sample tasks included.
- The rule is code: `tools/title-case.mjs`. It also applies to the headings of the English README and guide. Names of areas are written there exactly as in the app.
- German, French, Dutch, Polish, Danish, Spanish, Italian and Swedish have no Title Case. A text starts with a capital letter, after that only names and what the language itself writes with a capital.
- Names for Home Assistant (entities, actions, setup dialogue) follow Home Assistant and stay in sentence case.

## Lists and separators

- One separator between two rows, never two: a row's bottom line and the next block's top line must not meet.
- Disclosures inside cards (`details > summary`) use label size, weight 600 and ink colour, never accent colour or heading size.
- Hints on Today sit in one card with one row per hint.
- Empty states inside a card are one muted caption line, left aligned.

## Page header

Every page uses the same header, built by `page-head.js`: title and one sentence left, then secondary actions, the page settings (gear) and the primary action last on the right. On phones a single action becomes a round 44 px icon button in the title line (plus or pencil, the text stays as its accessible name). Several actions form one row below the title. Actions and view options that are needed once in a while go into the "…" menu; an option that is switched on has a tick there. A title never breaks inside a word: titles with a word of more than 15 letters get 22 px on phones. Two views of the same thing share one page and one menu entry with a segmented switch below the title, for example My tasks and All tasks.

- One primary action per page. Its label is a plus and the thing it creates, for example **+ Recipe** or **+ Reminder**.
- Page switches such as Progress and Rewards sit below the header, never inside it.
- Rarely used links (`data-page-more`, tools, related areas) and a single quiet button move into the **⋯** menu next to the gear. `page-head.js` does this for every page.
- An empty page shows its first step in the empty state only, not a second time in the header.
- Do not style page headers per module.

## Menus

One menu for the whole app, built by `menu-ui.js` and first used in the calendar.

- The trigger is a 44 px **⋯** button with an accessible name. The menu is a rounded surface with a soft shadow.
- Every entry has an icon, a label on one line and a 44 px row. Deleting comes last, in red and after a line.
- In lists the most common action stays visible as a button. Everything else moves behind **⋯**.
- The section switcher of the settings on phones is the same floating list, with a tick on the current section. It never pushes the page down.
- Escape and a tap outside close it, focus returns to the trigger. No chevrons inside or beside it.

## Disclosures

A disclosure on the page is a card with a 52 px header row. Inside a card it is a quiet box with a 44 px row. Both share one type size (15 px on the page, 13 px inside a card), weight 600, ink colour and a 10 px gap to the chevron on the left.

## App frame (desktop)

The brand sits at the top of the sidebar: logo and name on the sidebar surface, the same width as the sidebar and divided from the content by the same line. The top bar belongs to the content and holds only page actions (+, light or dark, more). Collapsed, the sidebar is 64px wide and shows the logo alone, so the brand stays visible. The collapse toggle sits at the bottom of the sidebar, not as the first list entry. Phones keep the top bar with logo and the menu drawer. With the Home Assistant sidebar docked, the panel's own menu button is hidden.

## Cooking mode

Only the current step and the ingredients are open. Step durations are offered as a button under the step. A running timer stays next to the step. Everything else is folded under **Timer** and **More functions**. The bottom bar is hidden on phones.

## Calendar switcher

Week, Month, List and Filter are four equal fields of one segmented control. Filter opens a panel below, active filters show as a count.

## Charts

One measure at a time, one scale, one colour. Every chart has a tooltip for touch and keyboard and a table with the same values (`fuel-chart.js`).

## Meal plan

One row per day with fixed places for lunch and dinner (breakfast when the household switched it on, otherwise breakfast and snack only when planned). An empty place is a dashed button "+ Lunch". A planned meal is one tonal tile: tapping it edits, "Recipe" opens the recipe, a bin button deletes. On phones the day label sits above the places.

The week header has one row for moving between weeks and one row of equal buttons for the view. Everything used less than weekly (templates, import, export, budget) belongs in the ⋯ menu. All controls in a row share the 44 px height.

## Accessibility

- Keyboard focus: a solid 3 px accent outline with 2 px offset on every control, never only a shadow. Search fields show it on the wrapper. It belongs to the keyboard: `drawPage` puts `data-touch` on the panel when somebody taps or clicks and removes it with the first key that moves the focus (Tab, arrows, Enter, Escape). With `data-touch` buttons, rows and selects show no frame, because Safari draws one whenever a redraw gives the focus back. Text fields show a slim 2 px frame on their own edge instead.
- Contrast: text, muted text and accent text reach 4.5:1 on background, surface and accent-soft in every palette, light and dark; field borders reach 3:1. `tests/theme.test.mjs` checks this.
- Motion: with “reduce motion” switched on in the system, animations and transitions are off.
- Calm display: with `data-effects="light"` on the panel (chosen under Device settings, or automatic on slow devices) animations, transitions and background blur are off. Never hide information behind motion or blur, and keep surfaces readable without `backdrop-filter`.
- Every icon-only button has an `aria-label` that names its object.

## Spacing of fields

- Label to field: 6 px, whatever box surrounds them. Never add a grid gap and a margin together.
- Field to the next field, button or folded section: 12 px. Help text below a field: 6 px.
- Neighbours in one row: at least 8 px. Buttons and handles of one row share one line.
- Columns next to each other start on one line. A heading above only one of them is for screen readers.
- Browsers ignore the gap of a grid inside an open `details`. Set the distance on its parts.
- On the pages for cycle, pets, medicine, to-dos, messages and connected homes: 12 px below the page heading, 16 px between cards. A card inside `.care-view` or `.cyc-column` has no margin of its own.
- `0.88 spacing` and `0.88.1 cards` in the browser tests measure this on the main pages.

## Settings

- The search field comes first. Every new group and every setting people look for gets an entry in `settings-guide.js` with everyday words in German and English.
- General starts with at most six rows: the colours on this device and five areas (`AREAS` in `task-workspace.js`). A new group belongs in one of them. Code that sends people to a group calls `showSettingsGroup(p,key)` first, so the area is open.
- Each area and group title has one short sentence that names its contents.
- Long lists of forms, such as Scheduling, show one row per entry with its key facts. The form opens on tap.
- The most common choices come first. Rare ones sit in a folded part (`details.settings-part` with `data-part`), which stays open while editing.
- Steps outside Alltagshub, such as creating a token, are a short numbered list (`ol.step-help`) with a link.

## Progress

8 px pill bar, tonal track, accent fill. Rows with a bar use fixed columns for name, bar and value, so all bars in a card start and end at the same place. On phones the name and value share one line and the bar sits below.

The progress hub shows the level ring first, then the two weekly goals side by side, then milestones next to missions, then the history. Personal options are grouped in four labelled sets.

## Start page studio

- Normal mode is calm: plain cards with icon, title and an open button, no dashed borders, no handles. The only entry is "Customize start page" next to the start options.
- Edit mode: one sticky bar with title, device chip, Widget, Templates, Undo, More, then Cancel and Done. One panel at a time opens below it. On phones the four tools sit in a row of equal tiles with icon and label.
- Grid: desktop 12 columns (S 3, M 6, L 9, XL 12), tablet and wall tablet 6 columns (S 2, M 3, L 4, XL 6), phone 2 columns (S 1, everything else 2, no XL). No dense packing, so visual and reading order stay the same.
- Sizes change content, not just width: S one number, M number plus next item, L a list to act on, XL the list in two columns.
- Widgets in edit mode: dashed border, grip, size switch (select on phones), gear for options, remove. Content stays visible but inert and slightly faded. A resize corner snaps to the four sizes.
- Lists in widgets use spacing, no separator lines. Touch targets 44px, 52px on wall tablets.
- While a panel (library, templates, transfer) is open, the edit bar is not sticky.
- Accessibility is tested automatically with axe-core (WCAG 2 A/AA) on the main pages and the editor; new UI must pass it.
- On phones the edit bar is a panel from edge to edge, sticky at `--page-top`: title with device, four tools in one row, then Cancel and Done. An open tool panel lies in the same surface on the same left and right edge, scrolls with the page and keeps the bar in sight. Templates are tonal cards, two in a row on phones and three on larger screens.
- Never use `aria-expanded` on studio buttons, the global chevron rule would add arrows; use `aria-pressed`.

## Child dashboards

Own playful layer (`KIDS_CSS` and `kids-themes.js`): big rounded cards, an emoji per task, 52 px pill buttons, a "done" state with a green check and a celebration line when everything is done. Teens use the normal type and 44 px buttons. Motion respects "reduce motion".

- Children choose their design themselves. Seven designs for Adventure and Explorer, four calmer ones for Teens. Each defines its palette in `KIDS_THEMES`.
- Text and buttons need at least 4.5:1 in every design. A browser test checks it.
- Pictures and companions are our own inline drawings. No licensed characters, no copied brands.
- The picture grows with each finished task and never shrinks. No streaks, no loss, no countdown, no comparison with siblings.
- The choice is stored per child and device and is never sent to the server.

- Fullscreen wall display: keep underlying controls inert while the wall is active, contain keyboard focus within the visible wall/PIN/screensaver surface, restore focus on cancel, and use scrollable PIN dialogs with 44px minimum targets in short landscape viewports. Respect reduced motion.

- Native calendar filters use a separate disclosure and responsive labeled fields with 44px touch targets. Filtering changes only the read-only event projection; it never alters connected calendars, household tasks or meals. Keep the existing overlap warning independent of filters. Native event view controls use clear pressed states and 44px targets, responsive date/time rows and pagination. List views move native events out of the inline week grid rather than duplicate them; tasks and meals remain in place.

- Family calendar filters reuse the native calendar filter controls and stay scoped to the current account and profile. Disabled copy actions must not create drafts from stale or unauthorized data; read-only previews remain visible when appropriate.

Narrow calendar filter rows use a single column below 420 px. Dashboard editor tools use two columns so labels retain their padding. The open Start options disclosure uses the external toggle as its visible heading. Device layout changes keep the current editing target and identify it explicitly.

## Task and project workspace

Quick task creation exposes one title input and a visible one-time scheduling explanation. The full editor retains all draft fields. Project cards preview at most five tasks and link to the complete library. Search and status filters remain above the card grid. Actions wrap on phones and use the shared button treatments.

### Project previews

Show five matching tasks initially; reveal five more at a time and collapse back to five. Keep focus on the named project control after rendering. Search and status filters must not display unrelated matching tasks. Expansion state stays local to the current account and filter.

### Project urgency sorting

Sort only the visible task projection, not saved tasks. Default preserves the original order; due and priority sorts place completed tasks last. Keep the sort control focused and collapse expanded previews when sort changes.

Expanded project previews always offer a collapse action, even before the full list is visible. After revealing the final batch, focus moves to Collapse; after collapsing, focus returns to Show more. Status filters retain focus across render.

### Project deadlines

Deadline filters and indicators use the household date from the current authorized snapshot. Count only unfinished scheduled tasks with a due date; labels convey status without relying on color. Project totals describe the full project, while the preview respects the active query and filter.

### Quick task dates

Today remains the default. Offer optional Today and Tomorrow buttons with explicit pressed state and show the actual due date. Date selection changes only the existing draft, preserves title/project/assignment and retains keyboard focus. Use the household date and calendar-safe arithmetic.

### Seasonal themes

Christmas, New Year's Eve and Winter are optional device-local palettes, selectable independently of light/dark/system mode. Preserve the existing eight palettes, typography, geometry and semantic status colours. No automatic date switching, animation or external images. Use accessible contrast and a restrained dashboard hero accent; verify actual desktop and phone layouts in both languages and both modes.

### Seasonal scenes

Replaces the "no animation" rule of 0.76.0 for seasonal themes only. Christmas, New Year's Eve, Winter, Easter and Summer may decorate the start page greeting and add a thin accent line below the header. Scenes are original inline illustrations, never external images. Three device-local levels: Subtle (colours and one small motif), Festive (motif, framed greeting, few particles), Playful (more motifs and particles plus a thin header line). The artwork owns a reserved column on the right of the greeting; text and actions sit in their own row and never run under it. Below 560 px greeting width (measured on the greeting, not the window) a smaller motif moves to the top right. Decoration is `aria-hidden`, has `pointer-events:none`, sits behind text and actions and never covers amounts or calendar numbers. Motion is a separate device switch, stays off with `prefers-reduced-motion:reduce`, uses no flashes and slow cycles (at least 2 s). Infinite motion continues across re-renders through a shared negative `animation-delay` clock; one-shot effects such as fireworks play once per theme and session. Theme previews show each theme's own motif and mark the active choice with text, not colour alone. Styles live in `seasonal-scenes.js`; `SEASONAL_CSS` stays animation free.

From 0.92.0 this describes the previous look only. In the new look the picture of the home takes its place, see "The home on the start page". The levels are gone from the settings. One switch hangs the thin garland below the header, never on the start page.

### Page studio and field errors

Every module page offers "Customize page" in its heading, with the same edit bar, sizes and widgets as the start page. Native sections are listed as dashed cards with move and show/hide controls; the page keeps its natural order while a form is open, and blocks holding focus are never moved. Field validation errors sit directly below the field (`.field-error`, `aria-invalid`, `aria-describedby`), focus moves to the first invalid field and the message disappears once the value is valid. Styling for both lives in `RELEASE077_CSS` in design-rules.js.

## R5 draft layout rules

Keep the page customization control adjacent to the title with a 44 px target and an accessible name. On narrow screens use compact settings navigation, two-column task actions and a filter disclosure with explicit Apply and Reset. Keep long task labels readable, share metric label/value baselines, and avoid arbitrary word breaking in seasonal theme tiles. Verify each rule at 320–430 px, tablet and desktop in both languages and themes before release.


### Mobile refinement

Keep the light/dark switch visible in the header, with a 44 px target and an accessible name. The calendar uses a single filter form with separate task and event fields. The event view uses one compact segmented control. Metric cards share the same label, value and optional progress tracks within a row, including when a progress bar is missing. Meal plan past-day visibility uses a quiet text control below the date navigation. Verify in both languages and themes at narrow phone widths.

### Guided learning

- **First steps** (`first-steps.js`): one card on the start page with the next three steps for the areas in use. Required and optional steps stay apart, finished steps are detected from real data. The card can be hidden and brought back.
- **Explain this page**: always a short explanation with two or three points, never a tour with a single step.
- **Tour**: short and with a visible position such as "Step 3 / 7". Single topics are separate. No counter for a single step.

Use the existing theme tokens and 44 px interaction targets. The spotlight highlights a real, authorized page without enabling interactions behind the modal. Exercises use isolated local state, never the HA write APIs. Position the card inside the current viewport, allow scrolling at short heights, use a native modal for keyboard focus and Escape, and avoid animation when reduced motion is requested. Preserve progress per account and role in browser storage, and hide tours for inaccessible modules. Never overlay a wall PIN, access gate, open draft or setup wizard.

## Searchable help

The FAQ uses the existing modal tour surface and shared field, typography and focus tokens. Search and topic controls occupy available width; answer summaries have a 44 px minimum target and wrap on narrow screens. Results use a polite status and native expandable details.

## Meal month and kitchen details

Monthly planning uses a seven-column grid on larger screens and a single-column day list at 700 px and below. Day buttons and expandable kitchen details use the shared minimum 44 px target; long titles wrap inside their cells.


### Mobile navigation
Phone and touch-tablet dock labels use the shared 12 px micro size, wrap rather than truncate, and remain within their own shortcut. The dock reserves 84 px plus the safe area in portrait/tablet mode; the compact landscape layout remains unchanged. Visible keyboard focus uses a 3 px outline.


### Compact dashboard and pantry
Use a native horizontal progress bar for daily task completion, not a second circular graphic. Show open counts once in the metric row. Keep four core pantry fields; storage type and conditional freezer date belong in the storage disclosure. Dashboard disclosure targets are at least 44 px.


Quick task creation places the assignee directly after the due date. Use the existing draft and assignment field, not a second assignment model. On My tasks the secondary action is labelled Library.


Repeating a task (`repeat-ui.js`): six plain choices first (one time, daily, weekly, monthly, yearly, after completion), then only the fields of that choice, then one sentence with the next three dates. Rare rules wait under "More scheduling rules". Trying another choice never loses an entry, and opening a task never changes its stored rule.

Dialogs: the button that throws something away is filled with the danger colour and its text reaches 4.5:1.

Detailed task editor: keep due/start date, assignee and effort in the visible core fields. Group existing recurrence, description/checklist, metadata and automatic completion controls in labelled disclosures. Preserve draft bindings and expanded state across renders.


Calendar view toolbar: place Week/List/By calendar and the event filter in one grid row when collapsed. Expand filters across the full width; show the number of active event-filter criteria. Preserve the existing authorized calendar projection and 44 px controls.


Recipe discovery: keep search, favorites, category and advanced filters above recipe results. Place statistics, cookbook administration and food aliases in a quiet management section below results; active bulk-edit controls remain above the list. Preserve existing disclosure actions and state.


AI briefing: prioritize one daily planning request. Weekly planning is an optional disclosure; render suggestions as a short list without decorative cards or repeated metric tiles. Keep the consent and exact aggregate data preview accessible. No automatic changes.


General settings open as a short list of areas: household, dates and reminders, access and wall display, data and security, help and information. Keep destructive actions last in their area and retain existing form bindings, disclosure keys and authorization. The setup wizard and AI & integrations remain separate.


FAQ answers use short, numbered instructions where appropriate and offer a related tutorial only when its route and steps are authorized. Nested recipe import disclosures use the same 44 px minimum target as other controls.


Finance overview: keep the booked balance visually distinct from projected balance, place booking filters in a labelled disclosure, and retain the top booking action as primary. Keep original input controls, book scope and permissions. Active filters remain visible when the view is rendered.


### Family calendar planning

Keep the existing Week, List and By calendar modes. Month uses a seven-column Monday-to-Sunday grid on wide screens, a two-column day list on tablets and a single column on narrow phones. Each day is explicitly labelled; buttons open the corresponding day or an unsaved draft. An overfull day offers the full day view instead of truncating appointments silently. People uses responsive columns, with individual absences and unassigned sources visible. Never imply free time for missing or incomplete calendars. Read-only calendar sources must not expose write actions. Dragging opens the same draft as keyboard editing and never saves directly. Use the existing confirmation dialog for deletion; imports remain local reviewable drafts. All controls use 44 px targets and shared theme and focus tokens. Keep calendar content out of browser storage. The production fixture capture covers both languages.

### Home Assistant dashboard cards

Use DASHBOARD_CARD_CSS inside the card and editor shadow roots. Inherit Home Assistant theme colors and display native ha-card surfaces. Keep headings at 20 px, content at 15 px, labels at 13 px and fields at 16 px. Links, checkboxes with their labels and editor controls have at least 44 px of vertical hit area. Keep the compact layout readable at 320 px.

### Task planning and family circles

Use HOUSEHOLD_PLANNING_CSS for both modal workspaces. Keep a visible close action, a scrolling body, wrapping controls, 44 px hit areas and form labels. The child clock combines a text cue with day and night colors. Routine buttons expose pressed state and a checkmark.

## Calendar and progress

Keep Monday through Sunday in seven columns on phones. Show selected-day details below the grid. A date button announces the full date and counts. Fill today with the accent colour and mark the selected day with a ring; other days are plain numbers. Week, month, list and people share one date header (period left, previous / today / next right) and one row style (time or status left, title and source right). Refresh, import and calendar settings live in the ellipsis menu; only New event stays visible. Keep the four views together and give icon controls accessible names. Keep the calendar heading actions in one horizontal group on phones. Empty non-current days retain their labels and day targets but use a compact, transparent row rather than another prominent card. Use the existing theme tokens for selection, focus and progress. Profile options, dates and optional mission details belong in disclosures. Never display another person's transaction history.

## Settings

Keep household changes inside the draft form. Label browser preferences explicitly and keep the local appearance shortcut collapsed on first use. Help uses a 44 px button with a small circled i, an accessible name and an expanded state. Show the explanation inline so touch and keyboard users can read it without hovering.

Use the same period card for household and individual absences. Keep the name and remove action in the heading, dates together and actions in equal columns. Put simulation results below their action and let the calendar span both columns. Stack fields below 760 px. Use 12 px gaps and 16 px card padding.

### Areas and groups (from 0.92.0)

`static/areas.js` holds the one order of all areas: group, name and one plain sentence per module. The side bar, the phone menu, the menu above the page, the module settings and the setup use it. A new module gets an entry there, never its own place in a single menu. A name says what you do or get in everyday words; the sentence answers "what is this for".

The side bar scrolls without a visible scrollbar and fades where more follows. Settings, collapse and the account stay fixed at the bottom. Collapsed, a thin line separates the groups and the name appears beside the symbol on hover and keyboard focus. The menu above the page never needs more than one line of groups: later groups move into **More**.

### Setup as short questions (from 0.92.0)

One question per page, answered with a tap wherever possible. Ask about everyday life, never about modules: the answers switch the areas on. A follow-up page only appears when an answer calls for it, and details that need paperwork (a leasing contract, lessons of a timetable) wait for the first steps. The progress bar shows the way, **Skip the rest** always leads to the overview, and nothing is saved before the last page.

A new module needs one of three: a tile on "everyday life" or "help", a rule per household type in `chooseHousehold`, or both. A browser test fails when a module cannot be reached. Tiles use the symbol tile, a title and one short line. The overview lists the areas in even columns (two on the phone, three from 601 px) in the order of the menu, not as a cloud of pills.

## Wall profiles and page controls

Show one wall profile at a time. Group its content, layout, screensaver and privacy controls at one level. Show the wall itself as the preview, never a schematic drawing. Arrange it in the live editor, where every pointer action also has a keyboard and a button equivalent. Editor changes go to the settings draft only. Keep the active person and exit button in one row with a 12 px gap. Page editor icons and widget order arrows use fixed 44 px square hit areas and circular borders. Let lists span the full row below shopping tools and omit the unused inventory column when there is no stock.

The calendar-only view uses the person colours, a mark besides the colour and the same range buttons as the calendar page. A background picture never replaces the solid card surface. An own picture starts softened, drawn scenes (`wall-scenes.js`) are calm enough without it and have a night version. High contrast and e-ink show none. The layout choice sits in one row with the exit button and carries a symbol and a caption, because a bare "Default" explains nothing.

Where several people belong to one row, show their pictures (`personStack` in `person-photo.js`) in place of a list of names. The stack always has an accessible name and a tooltip with the names, and people without a picture get their first letter.

Hidden events are filtered on the server. If the reading fails or an account has no person, the event stays hidden. Say plainly where hiding does not apply.

### Task scheduling

A checklist belongs to its task: no frame and no fill of its own, indented to the text of the task, directly below it. The task list starts with what is due today for this person. Tomorrow, the tasks of others and finished ones follow, the last two folded. Long finished lists show 10 entries and a button for more. Leave 12 px after a checklist before the next task. Keep recurrence feedback on its own line below the fields. In bulk planning, pair each input with its action, align their bottom edges and stack the pair on phones.

### Supermarket badges

Stores are shown as coloured short names from `store-badges.js`, not as copied brand logos. Text and background need at least 4.5:1. Unknown stores get a neutral badge with their initials. The badge is decorative, the store name always stands beside it.

A household can add a picture of its own per store (`store-pictures.js`, `store_pictures.py`). It replaces the badge at the same size, is always shown whole on its own ground and gets the same thin edge in light and dark. The name badge stays until the picture has loaded, so nothing moves. Never add a real logo to the code, the tests, the guides or the screenshots. Use invented signs drawn by the test.

### Progress badges

- `badges.js` draws every badge like a small enamel pin. The shape says where it comes from (tasks, kitchen, stock, home, together, mission), the colour how rare it is, the picture what it is for. A new badge gets its own picture, a short name of up to 20 characters and one line that says what it takes.
- The picture is decorative. The name always stands beside or below it, and the word for the rarity stands in the collection, so colour is never the only sign.
- A badge that is not earned yet is a drawing in quiet lines. Its edge fills with the progress, and the numbers stand next to it.
- Show the latest and the next ones first, the whole collection only after a tap. Never show an empty shelf.

### Contracts of a car

Say the outcome first ("Too much at the end, about: 10,100 km"), then time and distance as two bars of the same kind, then the numbers. A forecast is rounded and always shows the date of the reading behind it. Amounts stay out of the page completely when somebody may not see them, instead of showing a dash.

### Shopping and vehicle profiles

Align the shopping mode button with the top of the list selector even when the selector expands. Keep 14 px of space below its settings and below the budget card. Allow scan actions and vehicle readings to wrap on small screens. Use an 88 px square crop for vehicle profile pictures.

## Small phones

- Check every page at 320 and 390 px. Words are never split without a hyphen, and nothing is wider than the page.
- An open menu is moved back into view when neither edge fits. `menu-ui.js` does this for every three-dot menu.
- Rows with a text button beside the dots wrap the button below the text at 360 px and less.
- Text from the server that is not user content goes through a translation, for example the name of a task without a person.

- The bottom bar covers nothing: the page ends above it, and a focused control scrolls clear of it. A browser test walks through the pages at 320 px, with the Tab key too, because older browsers ignore the space kept for the bar.
- Every tap area is at least 44 x 44 px, also at 320 px. If the room is missing, a second way to the same thing gives way (dragging next to an edit button), never the size.
- Filters wrap into a second line instead of being cut off.
- The plus of a page says what it adds as soon as title and label fit in one line (`page-labelled`). Below that it is a round icon and keeps its name for screen readers.
- Secondary tools of a page share one row of 44 px above the content (`.shopping-tools`). The first item of a list appears within the first 560 px.

## Moving sideways

An area that scrolls sideways fades out at the edge that hides something (`scroll-hint.js`, `data-more-sideways`). At the end of the area the fade disappears. Never rely on a cut-off word alone.

## One main action

A page has one filled button. Adding becomes the filled one only once something is typed. An empty state repeats the main action as a quiet button.

## Speed

- A page change is laid out once. Never measure in the middle of a redraw: take the width from `renderPass`, remember it, or let an observer correct it afterwards. A browser test fails when a page is laid out twice.
- What the first screen does not need is loaded after it (`later-pages.js`). Such a page shows one sentence while it loads and "Try again" when it did not arrive. Every new try uses a new address, because many browsers never ask again for one that failed.
- Rows far outside the screen are skipped by the browser (`data-long-list`). Ticking an item moves this one row, the whole page follows when it is quiet.
- Selectors end in a class or a tag the browser can sort by. `:is(.a,.b)` at the end is tried on every element, so `node tools/quick-css.mjs` writes it out with the same weight. A test fails when a design text still holds one.
- A tap during a quiet refresh waits for it (`idle()`), it is never dropped. The app opens within its limit and nothing moves while it does, a browser test measures both.
- After a redraw the keyboard focus stays on the same control and the page stays where it is. Safari goes to the top while the new page is still empty, so the redraw puts the position back on every page. Check new pages with the test for staying in place.

## Pets

- One profile per pet: photo or paw (`.pet-photo`, round 32 px in lists, 72 px with a 22 px radius in the profile), name, one line of facts, then four tabs at most.
- Duties of the day use the same row everywhere (`dutyRow`): time, what, amount, one button. Who did it and when replaces the button's reason, and "Undo" stays next to it.
- The lead note (`.pet-leash`, on the wall `.wall-leash`) is calm: soft cycle colour, no alert role, one sentence. It never names the heat to children or on the wall.
- Heat reuses the ring, the question with Today, Yesterday and Another day, and the tiles of the cycle diary. No second set of colours.
- The picture in the profile (`.pet-face`) is the button for the photo, with a small camera badge. A photo is saved at once.
- Answers and starting points fill whole rows of equal width (`.pet-level` three columns, `.pet-start` two columns). The last one takes the rest of its row.
- Explanations that open (`.pet-how`) sit in a card like everything else, and links use the accent colour with a 44 px target.
- Forms with several equal rows (`.pet-plan`) keep the kind on top with the remove button beside it, and the short fields two by two below.

## Personal pages: medicines, cycle diary and to-do lists

- These pages share `.care-view`: 24 px between blocks, 16 px card padding, one main button in the title row, rare actions in the three-dot menu.
- Private content never appears in a push notification, in a widget for others or in a shared view unless the person chose it. A preview shows exactly what somebody else sees.
- Cycle colours always come with a second mark: a filled field for the period, a dashed one for the estimate, a dotted one for possible days, a line for fertile days, a dot for an entry. Every day has an accessible name that says the same in words.
- Cycle entry: five levels are picture tiles side by side (`.cyc-faces`), several answers are equal tiles with a tick (`.cyc-picks`), a strength is a labelled three-part switch below them. Everything that is not needed daily sits in a row that opens (`.cyc-fold`) and says its value while closed. Never a loose heap of chips.
- One question at a time: the top card asks only when an answer is due and otherwise shows one quiet button.
- Dates in the past are tapped in the own month grid, not typed into a native date field.
- Levels are written out (mild, moderate, strong), never shown by colour alone.
- A tap keeps the page where it is. Pages built with `ownPage` name the part they show with `place`; only another part opens at the top.
- Texts a person wrote carry `data-no-i18n`, so they are never translated.

## Timetable

- The week is a grid on wide screens and one day with a day strip on phones. Both show the same words: subject, time, room, then what is different.
- A subject keeps its colour everywhere. The colour is a quiet fill, never a stripe, and the name always stands next to it.
- A change says in words what happened (cancelled, room 12, substitute). The usual lesson stays readable below it.
- Rare actions (details, times, import, copy, print, delete) wait behind the three dots. Next to the title there is only the one thing people do often.
- Tests and homework are rows with a date in words. The study plan opens below its test and shows one line of progress while closed.
- Grades are private by default. Every place that could show them says who can see them.
- A school date is a quiet band above the lessons, because the lessons stay. Over several days it is one band, never one per day.
- A substitute is named together with the person who usually teaches. The words replace the general note, they do not stand next to it.
- In the family calendar the entries of the timetable look like every other event, with a quiet fill of their own for days off. They are changed only on the timetable page. The same day off for several children is one entry with all names.

- The bar with the arrows and "Today" sticks below the page header while the plan scrolls. Switching the person keeps the day and the part.
- The plus does what the open part is about: on Grades it asks for a grade and nothing else.

## Working from home and time off

- A person's week is one row of seven equal days. Selected days are filled, and a week that differs from the usual one says so in words with a way back beside it.
- A tap saves at once and changes only that week. The usual days are changed in their own form.
- Time off is entered in this one place. The form asks who, from when to when and where: at home or away, each with one sentence about what follows from it. Other pages only link here.
- First and last day stand side by side and share one height and one baseline. Both days are included.

## Trips

- The head answers in this order: how many days to go, where and when, who, how much is done. The day count is one quiet tile, never a banner. Progress counts preparation, packing and leaving apart, never as one number. The name of the trip is the switch to all other trips, there is no strip of trips on the page.
- What comes next stands first: at most three rows, each with one sentence and one button, only the first button filled. While they are away, the place comes before everything else. A row only appears when the data is there and the person may see it. The page never switches its part by itself.
- A form asks for what is needed first. Everything else waits in folds that say what is inside or what is already filled in. What saving changes elsewhere stands in a quiet box right above the button.
- A secret such as an access code is covered by dots of a fixed number. It is fetched after a tap, covered again after 15 seconds, when the window loses focus and when the page is left. It is never part of the data of the page.
- Everything that happens in order stands in one timeline: hour and day on the left, a dot, then the place or the way. A ring is home, a full dot a place, a dotted line a drive. Hours, address, route and the button for them stand with the place or drive they belong to, never in a card of their own.
- Only the next drive has a route button, one, for the map app used last. The others wait under "Another Map App". The way to every other place is in its menu. With several places only the one that matters now is open.
- From 1180 px the timeline, payments and kitty stand on the left, the list on the right. Below that one part shows at a time, chosen with a segmented control. Nothing scrolls by itself.
- Where there is room the map stands beside the address of its place, otherwise below.
- A map has one pin, zoom buttons and the credit for OpenStreetMap. Pictures come through Home Assistant only. Without pictures a sentence takes their place and nothing else changes.
- Shared things show who takes care with a small face. Taking care and packing are two separate controls.
- Nothing is looked up while somebody types. A search starts with a tap and says beside the button what is sent and to whom.
- Check-in and check-out are two equal tiles: name, hour, day. A tap edits them. Contact facts stand below as name and value, a phone number and an email address are links.
- When to leave is an hour in the timeline, followed by driving time and distance, then breaks and extra time in small print. One line below the timeline says how sure it is and when it was worked out. Extra time that is more than usual gets its reason.
- What the trip changes at home stands in one section: who counts as away, planned meals, food that goes off. Each line has at most one button, and lines without a finding are not shown.
- Money: three sums side by side, still open, paid and total, then the rows by date, paid ones last with a green tick, the day and the name. The main action is filled, marking as paid is outlined, the invoice is a quiet button with the receipt symbol. A deposit that was paid is not an expense, only a part that was kept is. Late ones are named in words, not only in colour. Who owes whom is one row with faces, arrow, amount and one button.
- New things for the list are asked for in a window: what, for whom, when, how many. "Add and Continue" keeps it open for the next one, focus returns to the name.

### The household on one page (from 0.92.1)

An unchanged wall display shows the household as one page (`wall-household.js`, `WALL_HOUSEHOLD_CSS`). It carries `data-wall-layout-view="household"`, and every rule of this layout starts there. Rooms, the calendar view, the lock, the screensaver and arranged displays never match it.

- **When:** only without an own arrangement, sizes, order, times of day or background, and only where the browser knows container queries. Everything else keeps the cards.
- **Order:** head, warnings, strip of the day, people, week, foot. Reading order and focus order are the same as what is seen.
- **Surface:** one page without cards. Hairlines and space separate the parts, the strip is the only tinted area. A warning has a tinted row, a triangle and words, never a coloured edge.
- **Sizes** depend on the width of the wall itself (`cqw`), so the editor and the preview show the same picture as the tablet. Breakpoints are written as ratios, not as devices. Up to 950 px the page scrolls and the foot stays.
- **Palette:** linen by day, deep green at night, marks and bars from the accent of the theme. Contrast and e-ink use black and white without the picture.
- **Quiet lines:** a widget that knows it is empty (`data-wall-quiet`) becomes a few words in the foot. Unknown or failed data is never called empty.
- **Numbers:** a sum of minutes only if every open task has one. A share only with a total above zero. A mission is left out only if it is the same goal as the bar above.
- **Nodes are moved, not copied**, so listeners, focus and data attributes stay and nothing is loaded twice.
- Targets are at least 44 px. With four people or more the minutes stand below the task.

**Three views, one choice (from 0.92.1):** a display shows One Page, Cards or Calendar Only. The choice stands on the page of the display and in the editor, with the preview above it. One Page drops the arrangement and the background, and a parts list says which cards would still fit. The editor hides what only works with cards and says so.

**Season picture** (`wall-season.js`): nine own drawings with a night version each for the dark theme and the night dimming, no image files. It follows the switch `wall_season`, moves once for up to 4 seconds and never again because of a redraw. A lock, the screensaver, a hidden tab or reduced motion stop it at once. It is hidden from screen readers, takes no taps and its ids are unique on the page.
## Setting up wall displays

- The list shows every display with a small live picture. A new display starts from a purpose (family, kitchen, calendar, picture frame, children, by the bed), never from an empty form.
- Each display has the same five rows: Content, Appearance, Idle and night, Lock, Open on the tablet. A row tells its present value in one line.
- What applies to every display has its own page and never stands between the settings of one display.
- No address is typed by hand: folders are picked, and the tablet gets a QR code. While the code loads, a sentence says so. If it fails, the reason, the address and "Try again" stand in its place.
- A template shows itself with the household's own data before anybody saves it.
- Finished tasks shrink to one line, and a card that does not fit says how much is left.

## Display in a room

- One person, one screen. Clock first, then at most four blocks, each with one button of at least 64 px.
- The night phase stays dark and calm. Colours always come with a sentence such as "You can get up".
- Calling for help states what happened: sending, sent, answered or failed. A failed call says what to do now.
- E-ink uses pure black and white, 2 px lines and no motion.

## Price history

Compare prices within one shop only. Show the change as a signed percentage in the text colour, without red or green, because a higher price is no error.

## New look (from 0.91.0)

The look everybody sees since 0.91.0. There is no switch in the app. The previous look stays in the code for an emergency: set `CLASSIC_FALLBACK` in `look-new.js` to `true` and every browser starts in the previous look again, with the switch back in the menu. The browser tests keep it working with the stored value `alltagshub:look:v1` = `classic`. Code: `look-new.js` (switch and calm surfaces for every page), `look-pages.js` (Today, Family, Finance, page heads), `look-kids.js` (child view).

- `data-look="new"` on the panel carries it. Without the attribute the previous look applies. New rules are written for the new look first.
- Parts are moved, never rebuilt. Every button keeps its handler and its permission check. A browser test compares the functions of each page in both looks.
- One grid for every page. `--look-g` is the page edge (16 px on phones), `--look-p` the inner edge of a panel, `--look-gap` the space between panels (8 px on phones, 12 px above 740 px). Headings, fields, rows and arrows start and end on these edges and nowhere else.
- Content sits in quiet panels on the tinted page: no frame, no shadow. On a phone they reach from edge to edge, above 740 px they have a 16 px radius. Lines appear only between rows of one panel. A box inside a panel loses its own frame. A panel without content is hidden.
- A task row with buttons gives the name the whole line up to 600 px, the buttons follow right-aligned below it. From 601 px they stand on the first line in this order: catch up, take over, handle, three dots. Below 360 px filters share the width evenly in up to two rows and icon buttons put the symbol above the text.
- A part that opens is one row, at least 48 px high: name on the left edge, arrow on the right edge. Icon buttons end with their symbol on the edge, not with their invisible tap area.
- Every page has the same head: title, at most one filled main action, then the three dots at the far right, all at the height of the first title line. Arranging the page waits behind the dots. No second icon for it. A button that starts with "+" is always filled with the main colour (`.active`), on every page. The next part begins 14 px below the title.
- Numbers of a page stand in one calm card below the title (`main>.look-tally`): number in 22px, its word in 13px below, thin lines between them. On the task page a 6px bar shows completed out of open and completed. Inside a panel, as on the shopping list, they stay one short line: bold number, muted word. When all of them are zero the line disappears, because the list below already says so.
- Inside a panel there is at most one filled button and one quiet button beside the heading. Every further action is a row (`.look-link`): name on the left, arrow on the right, 48 px high. Rows that add something start with a plus in the accent colour and have no arrow.
- In a list the first action stays visible, the others move behind the three dots of the entry. The dots sit at the height of the entry's title.
- Empty states are left aligned: one heading, one sentence, one button.
- A list of things (pantry, inventory) has the search field and one row of choices with their numbers above it (`.pantry-tools`, `.pantry-filters`). A row (`.pantry-row`, `.thing-row`, `.maintenance-row`) holds the name, one muted line of facts, the amount on the right, at most two visible actions and the three dots. A warning is a word in the line of facts, not a box. The form to add something opens only after the + button in the head.
- The family page starts with the household members as circles, then private profiles without a matching member, then the plus. The chosen circle is filled, a photo gets a ring. The row keeps its scroll position when the page is drawn again. Household facts (`.family-day`) and private entries never share a panel.
- A module has one page and one switch. Other pages show at most one row that leads there and never have forms of their own for the same thing. A choice that belongs to a page, such as breakfast in the meal plan, stands behind the three dots of that page and not among the modules.
- While the app loads, `start-frame.js` shows the logo on the paper colour of the last visit. After 6 s a sentence says that it is still loading. A failure says why and has one button, "Try again".
- Explanations in the settings stand as one sentence below the heading. No info button.
- Settings, Integrations: one row per integration, sorted by what it is for (`integrations-ui.js`). Icon, name, one short sentence, and the state as a small pill beside it, on phones below it. All rows start closed. What is set up on another page is a row that leads there. A new integration gets its own row, never a shared box.
- A connection to another service is set up under Settings, Integrations. The page that uses it links there as long as nothing is connected.
- Colour and theme tiles hold symbol and name in the middle, a check in the corner marks the active one.
- The header sticks below the status bar of the phone (`--safe-area-inset-top`) and covers the area behind it.
- The wall display starts from a labelled link in the greeting, on phones held upright from the three dots.
- The style sheet is attached once and stays (`adoptedStyleSheets`). Every rule in it starts with `:host([data-look=new])`.
- Page titles have 28 px / 800, numbers have no boxes. Colour carries meaning, for example the band on Today and Finance.
- The greeting keeps the full width of its area. The house stands below on the right and seasonal figures stand next to it, never over words. The same applies to an own arrangement of the start page.
- Logo, name and the switch for light and dark stay in the header at every width.
- Buttons have a 10 px radius. The primary one is filled, all others are tonal without a border. Edit and delete in lists move behind the three dots.
- Colours come only from the theme (`--accent`, `--accent-soft`, `--surface`, `--ink`), so every palette, the seasonal themes and dark mode work.
- Lights: at most eight windows. With more tasks the windows share them. Overdue tasks count as open.
- The wall display uses the same calm panels: no frame, no shadow, one radius, more space inside than between lines. On a phone held sideways (up to 520 px high) the head of the wall display is one line in both looks.
- Browser tests check the edges, the gaps, the page heads, the rows for further actions, the header below the status bar, the greeting with every seasonal theme and the head of the wall display.

### Choices, modes and links (from 0.92.0)

- **A chosen tile** has a 2 px frame in the accent colour and a tick in the corner. The others have neither. A tint alone is never enough, because some palettes make it hard to see. A browser test checks every tile in light and dark.
- **A mode for one job** shows only that job. The shopping mode has the open items, the cart folded away, one row to add something and, at the end, one button to finish. Everything else waits outside the mode, reachable with one tap.
- **A correction stands beside what it corrects.** The end of the last period is changed in the line that shows it (`.cyc-last`), not with a button on its own above the page.
- **Linked tasks** (`task-links.js`): one row per link with the name, one choice in plain words and a button that removes it. The usual order is offered once at a time and never set by itself. A circle is refused with one sentence.
- **House or flat** (`household-words.js`): a text that names the home has a version for both and a neutral one while nothing is chosen. Suggestions that need a garden or a roof do not appear in a flat. Existing entries never change.
- **Calendar marks:** once a day is opened, one line below the week explains the marks. Days on which a task does not run stay readable (4.5:1) and are told apart by weight and underline as well as colour.
- **A chart keeps its element** when its width changes, so focus and the chosen value stay.

### The home on the start page (from 0.92.0)

`house-scene.js` draws the home, the garden and the sky from theme colours, without image files. `look-pages.js` places it in the greeting.

- The date chooses the season, on the southern half of the earth turned around. Holiday scenes follow the switch for seasonal greetings. A seasonal theme overrules the date.
- Eight windows at most, one for every part of the day. The last window only lights up with the last task. Only a tick made on this device glows, and the small celebration comes once a day.
- It moves for 8 seconds after opening and then rests. Drawing the page again never starts it again and never changes the height of the greeting. With reduced motion or the switch turned off nothing moves.
- It is decoration: hidden from screen readers, no pointer events, never below words. The light line beside it says the same in words. Up to 640 px a smaller home without the wide garden stands on the right.
- Garden, home only or off, and light by the sun, are choices of the device. The child view and the wall display have scenes of their own.

### Year in review (from 0.92.0)

- One thought per page, one main button at the same place. A quiz page never gives the answer away before the guess, and the same button skips it.
- Numbers stand in sentences. Amounts wait behind a tap, names and amounts never appear on the printed card, and nobody is compared with anyone.
- Every page fits 320 x 568 px with the longest names. The part above the buttons scrolls, the buttons never move.
- Swipe, arrow keys and buttons do the same. The focus goes to the heading of the new page.

### Pages with little on them (from 0.92.1)

- **One next step:** an empty page shows a heading, one sentence and one main button. Other ways to begin stand below as quiet buttons. Search, filters, statistics and the three dots come with the first entry.
- **Say it once:** no second card for the same emptiness. A list without entries is one sentence, not a frame.
- **Empty meal days** are one row: the day and one button per meal. The full card returns with the first dish.
- **The scene on the start page** is 144 px high on phones, so the first task stands on the first screen.
- **The order follows the content:** without tasks and appointments an open shopping list moves up. An arrangement of your own is never touched.
- **A question instead of an empty page:** if the page cannot know whose tasks to show, it asks for the profile, and it only offers buttons the person is allowed to use.
- **A missing entry is named at the field.** The button for the next step stays active and leads there.

### Compact shopping list (from 0.93.0)

`shopping-compact.js` moves what the classic page already has closer together. It is a choice of the device, the classic page stays the default, and both work on the same list with the same rules.

- One row per item, one line where the name fits. Name first, then small icons for picture and return, amount on the right, actions at the end. Notes and names of the household wrap, they are never cut.
- Details open in small menus and windows, never in place. A menu that holds a choice shows the choice in its button.
- One window for items and products. Fields stand in quiet groups, **Cancel** and **Save** stay visible at the bottom.
- The filter only hides rows. It says so when nothing matches and offers **Reset Filter**.
- In shopping mode tools, filter and windows are gone, the same as on the classic page.
