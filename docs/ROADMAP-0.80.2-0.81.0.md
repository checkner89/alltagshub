# Alltagshub – consolidated development agenda 0.80.2–0.81.0

Decision 2026-12-17: one public release, 0.81.0. All 0.80.2–0.80.13 milestones are internal development checkpoints, not GitHub releases, Marketplace updates or live installs. Add more internal checkpoints only if necessary. This supersedes the earlier wall-only roadmap and the proposed separate public releases 0.81–0.88.

## Baseline and working contract

- Target base: final 0.80.1. At planning time develop/0.80.1-smart-kitchen is at 03540da2a0ed91e98d815aae467321bc0339e093. Existing 0.80.2-wall-display branch originated at the earlier 0.80.1 commit d89c0e018e9777c9840fbc8a5e17a247daf49c77 and contains the preliminary wall widgets/weather commit ead04a03f3fd32ea81298c0280e24bab82c15eb7. Reconcile all 0.80.1 changes and verify exact final base before further implementation; never overwrite parallel work.
- Extend the existing wall mode, settings, dashboard/page studio, people model, security and backup components. Do not create a replacement wall display or duplicate modules. Preserve existing settings, layouts and data with migrations.
- Before each milestone map every story to existing implementation, partial implementation or true gap, with code/test evidence. Regression-test already complete features rather than rebuilding them. Reconcile R5 backlog and 16 December R3 audit by original issue IDs; open P0/P1 are release blockers. Previously closed stories require regression evidence, not duplicate tickets.
- 0.80.1 already documents structured ingredients, tags/cookbooks, ratings, nutrition text/per-serving, cooking history and private journals, parallel timers, voice commands, Mealie and Paprika/Tandoor import, batch cooking and linked leftovers, cooking consumption preview/lot selection, weekly locks/time/budget rules, monthly view and FAQ. Verify these and extend only missing behavior.
- Follow AGENTS.md, docs/DESIGN-RULES.md and the Alltagshub skill whenever available. DE/EN parity, maintain the other supported locales, shared design system, fixture-only screenshots, real user instructions in both guides, no real data in documentation. No HA restart initiated by an agent.
- Work on isolated integration/development branch(es), keep main stable, no intermediate release tags or Marketplace promotion; internal milestone IDs may be tracking labels rather than runtime version bumps. Final manifest, frontend/backend, Android client, both README badges, changelogs and guides must agree on 0.81.0.

## Scope and acceptance gates

### 0.80.2 – Wall Display & Profiles
- Extend the existing wall view: independently toggle tasks, people without tasks, appointments, meal plan, shopping, weather and useful existing widgets. Weather is an independent card with selectable accessible weather.* entity, actual conditions, temperature, units, optional forecast where supported and clear unavailable state.
- Named wall profiles per tablet, widget order, visibility, sizes and density, person/calendar selection, portrait/landscape, preview/reset. Reuse existing layout editor concepts, retain default and legacy wall URL; no privileges granted by profile IDs.
- Every household person/child/HA user as applicable can have a round profile photo, change/delete it and use initials as fallback. Prefer existing HA avatar where appropriate; upload bounded JPEG/PNG/WebP, decode/re-encode, strip metadata, protected local storage, no SVG or unsolicited sharing. Distinguish user identity, linked household person and child profile.
- Gate: multi-tablet persistence, permission isolation, image upload/removal, no unwanted layout changes for existing users, portrait/landscape and weather entity failure.

### 0.80.3 – Wall Display Experience
- Custom buttons configurable per display: guest Wi-Fi QR generated locally on demand, babysitter notes, emergency contacts, informational popups and safe links. Never log or put Wi-Fi credentials in URL; protect private content.
- Extend existing photo-frame saver: local images and video, authorized camera feed, opt-in sandboxed HTTPS web page (e.g. ImmichFrame), blocked-frame fallback, contain/cover and size, nine overlay positions, clock/weather/next-up widgets. Preserve night dimming, touch/keyboard wake and current media behavior.
- Gate: invalid/unavailable media fallback, no auth-token forwarding, no unbounded resource usage, keyboard/touch, reduced-motion behavior.

### 0.80.4 – Privacy & Accessibility
- Privacy mode with PIN, discreet event mode shows times/colours/patterns without names or text; protect rendering, data delivery/caches and notifications according to permissions. Separate from existing wall exit/child lock.
- Kiosk per-person PIN login/logout, avatar selection, idle lock, audited action attribution, rate limiting, server-side salted hashes, no privilege escalation beyond HA/account permissions. Define what is security boundary and what is merely display privacy.
- Adjustable card transparency, safe compatible backgrounds, e-ink, high contrast, colour-blind shapes/patterns, readable fonts, text scale, reduced motion, larger buttons. Disable unsuitable animations/video on e-ink, preserve contrast.
- Gate: unauthorized/restricted roles, PIN failure/offline/timeout, no private text leakage, WCAG 2.2 AA targets, focus and screen-reader testing.

### 0.80.5 – Intelligent Household
- Enhance fair assignment based on availability, actual presence (opt-in), absences/vacation, weekly time budgets, capabilities/preferences, automatic rotations, substitute rules, shared voluntary task pool.
- Explain assignment and redistribution; avoid pile-ups on the first of a month; respect completed/manual tasks, dependencies, recurring intervals and explicit overrides. Device-triggered tasks/completion and explicit unique device assignment; no silent human reassignment.
- Prioritized reminders, quiet hours, deduplication, escalation/overdue options and fairness/workload statistics; preserve existing completion and history.
- Gate: multi-user scenarios, holidays, absence, month rollover, recurrence-after-completion, offline/deleted devices, no duplicate tasks or false completion.

### 0.80.6 – Kitchen Pro
- Audit 0.80.1 kitchen improvements first: no duplicate timers, cookbook/tag, imports, recipe ratings, structured ingredient, history, leftover, voice or FAQ implementation.
- Complete gaps: phone share-to-import where supported, step-linked automatic timer suggestions, voice controls and fallback, individual dietary profiles/allergens/exclusions/preferences, serving/nutrition calculations, recipe comments/ratings, budget-aware plan and pantry/expiry-based leftover suggestions. Separate unverified nutrition/allergen estimates from verified data; user confirms substitutions and plan.
- Gate: ambiguous quantity/unit handling, original amounts/package sizes, importing/reimport, portion scaling, multiple timers, locking and regeneration, leftovers counted once, dietary exclusions, atomic pantry deductions and privacy.

### 0.80.7 – Smart Shopping & Pantry
- Extend existing barcode/product catalog, lists, favorites, budgets, offline and stock features; barcode scanner and lookup/manual fallback, quantities/units, per-store aisle ordering, product history/prices and shopping analytics.
- Lot-level expiry/storage, multiple packages, minimum stock and replenishment suggestions, FIFO/FEFO where applicable, rest/leftover use, thaw reminders, freezer inventory. Preserve purchased/manual items during reconciliation.
- Revocable, expiring guest list sharing/QR if secure implementation is possible; scoped access, no implicit public household data. No automatic purchases.
- Gate: offline conflict/deduplication, quantity/price correctness, multiple stores, expiry lots, shopping-to-pantry and recipe-to-list flows.

### 0.80.8 – Family Pro
- Family calendar and availability overview, timetables, birthdays/anniversaries, school holidays/recurrence exceptions, school platform integration via documented adapters where available, school/homework planning, shared noticeboard.
- Children/teen profiles and age-appropriate routine UI; accessible read-aloud, help button, undo, parental approval, joint rewards, flexible points and family goals, smartwatch via supported HA/companion mechanisms where feasible.
- Preserve private/shared tasks and age/role restrictions, no compulsory school cloud link, avoid punishing children for absence.
- Gate: child/parent/adult roles, school holiday exceptions, correct time zones, recurrence, points not duplicated, approval/undo and profile privacy.

### 0.80.9 – Finance Pro
- Extend existing separate private/shared books, budgets, bank import, rules, contracts, Enable Banking and savings goals. Household expense splitting (equal, fixed shares or percentages), balances, shared/private views and optional settlement overview.
- Recurring transaction/fixed-cost detection and trends, upcoming commitments and cash-flow projections with assumptions. Idempotent imports and user-confirmed categorizations; no investment or payment initiation.
- Gate: exact cents/rounding, splits sum to original, duplicates/reversals/refunds, category rule scope, disconnect/reconnect, private owner isolation and read-only bank access.

### 0.80.10 – Home Management
- Extend existing maintenance/inventory/projects: link to HA device and area, sensor thresholds and operating hours, adaptive maintenance intervals, parts/consumables, history, receipts/warranties, QR/NFC where appropriate, safe offline fallback.
- Pets: feeding/walk logs, appointments/vaccinations, medication reminders (user-entered schedules, not medical dosing recommendations), shared care/holiday handover with limited access.
- Gate: unavailable/deleted sensors, duplicate events, unit thresholds, history/receipt retention, reminder acknowledgement and privacy.

### 0.80.11 – Connected Household
- Use native HA entities/services/events and configured Assist/conversation agents; validated module-aware read/write tools, e.g. week plan with vacation, expiring food and fair tasks. Preview/confirm meaningful writes, least privilege, explicit consent before external AI transfer, audit trail.
- Optional documented sync adapters for Mealie/Tandoor/Grocy/other relevant systems and HA to-do/calendar providers; map stable IDs, conflicts, deletions and failures, preserve local edits, opt-in direction/source of truth. No dependency on additional servers for core features.
- Controlled optional MCP interface using supported HA integration or authenticated scoped adapter; threat model, tool allowlist, no bypass of HA or private data rights; no autonomous sensitive actions.
- Gate: read-only and unauthorized paths, conflicts, offline/timeout, duplicate retries, no secret leakage, no mutation before confirmation.

### 0.80.12 – Backup & Recovery
- Extend existing manual ZIP backup and owner-scoped private export; automatic local settings backup every 12 hours, bounded configurable retention (proposed default 14 snapshots/7 days), download, inspect/preview and atomic restore.
- Include user-owned layouts, wall profiles and avatar references/media as authorized; exclude PINs, passwords, bank/AI tokens and secret Wi-Fi data from ordinary settings downloads; clarify what cannot be restored. Separate settings backup from full household/private data.
- Gate: corruption, invalid versions, missing media, permissions, rollback, restore from 0.80.1, scheduled restart recovery, no data rollback without confirmation.

### 0.80.13 – Experience & Quality
- Reconcile R5 and latest 16 Dec audit R3 with final 0.80.1 and all milestones. Fix confirmed issues; retain IDs/status/evidence and mark untestable/hypotheses honestly.
- Mobile 320/375/390/430px and iPhone 15 Pro class, tablets portrait/landscape including bottom navigation, desktop 1280/1440/1920/2560px; buttons, badges, cards, calendars, dialogs, headers, light/dark and seasonal themes, kiosk.
- Measure performance with realistic large synthetic datasets; prevent regressions, minimize render/requests, check offline/loading/empty/error. Improve onboarding/demo fixtures, contextual help, searchable FAQ, guided tours and recovery, use actual UI terms.
- WCAG 2.2 AA targets, keyboard/focus, touch and screen-reader checks, DE/EN plus existing locales; no unnecessary feature bloat.
- Gate: fresh screenshots from fixture-based production frontend, unit/integration/browser tests and measured benchmarks; no remaining confirmed critical/high release blockers.

## 0.81.0 – final release gate

All scoped requirements must have traceable acceptance results: passed, partial, failed, not testable or not checked. Do not claim incomplete work is done. Run Python, JS, Chromium, HA runtime, backend benchmark, Hassfest/HACS/Marketplace and documentation/release contract; clean install and migration from final 0.80.1, backup/restore, roles, privacy/security, mobile/tablet/wall and E2E tests. Live testing only with synthetic data or explicitly permitted test resources, no unapproved changes to production data. Any unavailable test is disclosed; no stable release while critical criteria fail or security behavior is unverified. Complete bilingual guides, README/showcases and changelogs from real synthetic captures. After final approval by tests, merge and publish **only 0.81.0**; verify release artifact SHA and Marketplace availability. Do not restart HA; actual loaded version is distinct from downloaded/available version.

## Status

0.80.2 has reconciled seven newer 0.80.1 commits through 03540da2a0ed91e98d815aae467321bc0339e093. Implemented on the development branch: selectable weather card and optional daily forecast, named wall profiles with widget/person/calendar filtering, ordering, adjustable column width (24–60%), three card-size and density presets, schematic preview and reset; local household-member photo upload/removal with sanitized 128×128 PNG, linked HA person image fallback, round avatars on wall/member views, preserving avatar on older client updates. Added Python and browser regression coverage. Still open: exact-head CI/live HA verification, standalone HA-user and unlinked child profile upload management, arbitrary two-dimensional free positioning/resizing if required, and full backup/restore and accessibility verification. No milestone or release marked complete.

### 0.80.3 checkpoint – in development
- Existing wall mode extended; configuration remains outside the wall view. Added settings for global and per-display overrides: photo frame, local media video, camera still refresh, sandboxed HTTPS website, clock-only mode, media scale/fit and nine overlay positions; clock/date, tasks, weather and next appointment overlays. Quick action buttons show information, emergency contacts, babysitter notes, safe external link (view-only when child lock is active), and a QR image from an existing HA image entity. No Wi-Fi credentials are stored in the display settings. Added strict backend validation and browser fixtures.
- Remaining: real camera streaming rather than periodic still images, on-device Wi-Fi QR generation without exposing credentials, protected/private quick action content and privacy-mode integration, provider-specific frame compatibility and full live/mobile verification. Do not mark the milestone complete.
- The 0.80.2 exact-head quality run 49991314585 had nine Chromium failures (kitchen editor, device presentation, seasonal theme and maintenance/navigation regressions). Prevented render-only mutation of profile drafts and corrected settings savebar updates; root cause coverage and CI rerun pending. These findings remain release blockers until confirmed fixed. Remaining 0.80.2 avatar and free-positioning requirements remain open. No release or merge to main.

### 0.80.3 follow-up
- Implemented native HA camera player when loaded, same-origin authenticated MJPEG camera stream fallback and still-image fallback; reduced-motion mode remains still. Camera-specific playback and stop-on-wake still require live-device verification.
- Added locally generated Wi-Fi QR images (qrcode 8.2, WPA/WPA2 or open network), protected notes and write-only administration UI. Action metadata is in settings; secret values remain in local HA storage, excluded from Alltagshub preferences, snapshots and ordinary household exports. Reading a protected action requires a configured server-verified wall PIN with shared rate limiting; protected notes additionally require HA admin. Results are cleared after 60 seconds, on dismissal, account/visibility change. Restoring a household backup requires re-entering secrets. This is not a substitute for OS/HA access controls, or encryption of HA system backups.
- CI 49993534874: 333/336 Chromium tests passed, with two meal-copy mobile overlap failures and one strict selector failure for nested wall settings. Fixed candidate CSS wrap and scoped selector; exact-head regression run pending. Added tests for QR image generation, escaping, role restriction, secret exclusion, expiry, camera stream and settings isolation. Remaining live browser/device and provider-specific embedded website verification; no release.

### 0.80.4 checkpoint – in development
- Added validated shared and per-profile privacy/accessibility settings, a separate locked wall surface without household cards or underlying non-style DOM, server-side redaction of wall calendar titles, and time-limited privacy leases using the existing wall PIN. The HA account retains its original authorization; display privacy does not protect against a person with direct access to the authorized HA account/API. Normal calendar API permissions remain unchanged.
- Added separate salted household-person PINs, avatar selection, sign-in/sign-out, scoped server leases, expiration and tab-hide locking, local bounded task audit (person, HA user, task, timestamp), and admin-only PIN/audit configuration. No privilege elevation. PIN hashes and audit are omitted from ordinary exports. Session duration is bounded, not an indefinite activity-renewed login.
- Added configurable opacity (70–100%), calm/gradient/plain backgrounds, e-ink, high contrast, patterns/shapes, system/sans/serif/mono fonts, 100–160% text size, large controls and reduced motion. E-ink/high contrast force opaque cards, e-ink/reduced motion suppress animated screensaver media.
- Added unit, real HA WebSocket fixture and Chromium fixture tests, bilingual guides and capture route. Pending exact-head CI, actual device/keyboard/screen-reader/contrast verification, further locale QA and security review. No release. Existing 0.80.2/0.80.3 outstanding acceptance gates still apply.

### 0.80.5 checkpoint – in development
- Extended existing planner rather than replacing it: per-task fair, rotation (12-week assignment counts) or voluntary pool; required skills, preferred skill tags and explicit substitutes; existing time budgets, holidays, absences, calendar availability and flexible monthly scheduling remain in effect. Completed rows and compatible manual assignments are preserved. Opt-in HA presence affects confirmed same-day redistribution suggestions only (unknown states are not home); no location history.
- Added reminder ordering by priority, optional high-priority-only task selection and generic notification text. Existing quiet hours and daily deduplication remain. Added stricter unique occurrence matching for device completion and workload summary distinguishing planned, completed planned and recorded actual effort.
- Configuration in existing full task and household member editors; existing advice view displays workload summary and reasons. Added deterministic unit tests for rotations, substitution, voluntary claims, presence and workload. Pending exact-head CI and browser/live verification, dependencies, explicit device-triggered creation, configurable escalation and fuller scenario tests. Do not mark milestone complete or publish.

### 0.80.5 follow-up
- Added same-week prerequisite completion guards, cycle detection, visible blocking reasons and enforcement in the app, Assist, HA service, To-do and device completion. No retroactive changes to completed rows. Event-only templates create on unique configured HA state transitions, at most one open occurrence per template and one creation per day, skip unknown/unavailable and vacation periods; existing events survive regeneration. Imported device triggers are disabled. Configurable 1–30 day overdue escalation with optional time, quiet hours, deduplication and count-only messaging to the existing assignee; no cross-recipient escalation. Added unit regression tests. Fixed the legacy reminder KeyError from CI 49998203803 (345 of 346 Python tests passed before fix). Remaining exact-head verification, UI/HA runtime coverage and broader dependency scheduling across week boundaries; no release.

### 0.80.6 checkpoint – in development
- Audited current Kitchen 0.80.1: existing parallel timers/voice fallback, nutrition scaling, recipe ratings/personal cooking journal, food preferences, weekly budget, batch leftovers, import flows and Android share via clipboard remain in place. Added structured 14-category allergen declarations (contains/may contain with source), selected diner exclusions, manual review warning even when no conflict is declared; no allergen-free guarantee. Added nutrition provenance (unknown, estimate, product label, recipe source), with explicit not independently verified label. Shared recipe comment complements the private journal and household rating.
- Added explicit step-linked timer proposals up to 240 minutes, combined hours/minutes and rejection of ranges/ambiguous decimal values; starts only on click within existing parallel timers. Excluded pantry entries with dates before today from weekly suggestion stock and near-date scoring (date label is not a food safety determination). Full per-lot future-date allocation remains in 0.80.7.
- Corrected the task-workspace optional DOM method regression from CI 50000203914 (three JS tests failed). Added unit and Chromium fixture assertions, DE/EN capture route and guides. Native iOS share extension/direct OS handoff, per-person shared ratings and full live validation remain open; Android's existing confirmed clipboard share is not an automatic import. CI and previous acceptance gates pending. No release.

### 0.80.7 checkpoint – in development
- Weekly meal planning now reserves dated pantry lots against each meal date, earliest eligible date first, and preserves shorter-dated stock for earlier meals when reserving later existing or locked meals. A lot is never allocated twice. Cooking consumption previews and confirmation exclude lots whose recorded date has passed, using the HA local date; manual stock bookings remain available. No food safety claim. Added deterministic regressions for future expiry, distinct lots, fixed reservations and changed date between preview and confirmation. Exact-head Python/browser/HA runtime verification pending.
- Remaining: audit existing barcode/store/order/price history, lot-level replenishment and freezer/thaw flows, offline conflicts and guest sharing before marking complete. No release.

### 0.80.7 follow-up – product catalog
- Existing product catalog validates GTIN checksums and already has local photo barcode detection where supported, manual or keyboard scanner fallback, explicit consent for Open Food Facts lookup, per-list and per-store aisle ordering and zone reminders. These are existing features, not newly delivered in this checkpoint; live scanner compatibility remains unverified.
- Added bounded per-product catalog price history (40 saved observations, 20 shown in the existing bilingual editor). Records explicit positive catalog price, local date, package quantity text and preferred list name at the time; unchanged saves and same-day duplicate observations are not recorded. No purchase inference or unit-price comparisons. History is server-owned and preserved in validated shopping backups; older products are compatible without inventing historical dates. Added backend and mobile browser fixtures. Exact-head CI pending.
- Remaining: grouped stock replenishment, freezer/thaw flows, offline conflict handling, secure guest list access and live/CI verification. No release.

### 0.80.7 follow-up – grouped stock
- Added server-calculated date-adjusted stock across lots with identical normalized names and compatible units (g/kg, ml/l, piece and pack separately); quantities and dates remain independent. Manual replenishment calculates deficit from combined stock. Opted-in automation evaluates matching rules after additions, edits and consumption; highest compatible deficit wins, conflicting destinations suppress automation, existing open shopping items are never changed. No scheduled expiry-only replenishment and no automatic purchase. Existing threshold fields are retained and evaluated against the group, not summed. Added total-stock presentation in both languages and corrected checkbox change handling. Regression tests cover mixed units, past dates, consuming a different lot and duplicate prevention.
- CI 50002821652: 361 JavaScript unit tests passed, Chromium 332/336. Two meal-copy fixtures timed out and two price-history visibility checks failed. Adjusted meal fixture to selected week and made price history initially expanded in the editor; rerun required to confirm. Pending freezer-specific inventory, review of existing thaw reminders, offline conflicts and guest access. No release.

### 0.80.7 follow-up – freezer inventory
- Extended existing pantry lots with optional explicit storage type (ambient, fridge, freezer, unspecified), freezing date, existing location and expiry; old entries remain unspecified and are not inferred from shopping category. Added freezer filter, date/quantity display and explicit thaw reminder from a selected nonempty frozen lot, using existing shared organization reminders. Date/time, stock revision, role, module and duplicate checks; no automatic thaw/consumption, no assertion about food safety. Reminder records the selected lot and stock quantity at creation; changes to stock do not automatically reschedule reminders. Existing meal-based preparation/thaw reminders remain unchanged. Added backup/role/unit and mobile fixture tests and capture route. Pending CI/live checks.
- CI 50005559959: 355 of 356 Python tests passed; the new grouped-stock fixture incorrectly indexed an absent empty shopping list. Corrected fixture to accept the legacy missing key, without changing production behavior. Earlier browser findings need exact-head rerun. Remaining offline conflicts and secure scoped guest sharing; no release.
