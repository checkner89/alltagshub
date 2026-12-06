# Audit follow-up · 2026-12-06

Status: draft; not a release. Source: product audit for 0.36.15 and desktop screenshot. No live HA changes.

## Implemented in this branch, pending CI and real-device validation
- Desktop header/full-width workspace, wider sidebar, single visible navigation when every existing route is represented; responsive fallback.
- Demo tomorrow and week navigation (DE/EN).
- Direct calendar setup from Today; Family Hub-inspired relative event timing (ongoing/upcoming) in the existing authorized per-profile calendar, suppressed on stale/error/offline data. No new data collection.
- Remove the old viewport-based centering rule for the desktop header.
- Recipe-owned shopping entries reconcile open quantities for the selected week/list. Legacy/manual items are not inferred or overwritten. Checked items, conflicting units and other destinations need review. Add tests for persistence and idempotency.

## Remaining audit release sequence (not completed)
- 0.36.16: validate both fixes and explicit UI resolution for legacy, checked, ambiguous and cross-list entries, update docs/version consistently.
- 0.36.17: multi-account access, cache, search, export, backup/restore with media, concurrent mutations in an isolated HA instance.
- 0.37.0: simplify dashboard zero states; onboarding and calendar setup CTA; align navigation terminology and focus.
- 0.37.1: rotation with drafts, keyboard and safe areas, accessible labels/focus/contrast, calendar refresh and stale state.
- 0.38.0: linked plan-change preview, confirmed handovers, time/person-aware meal suggestions, undo.
- 0.39.0: shared business logic/locale, versioned client contract, offline shopping queue with conflict handling.
- 0.99.0: real-device performance, native builds, installation/update/rollback and per-channel evidence.
- 1.0: only after four-week pilot and release criteria; 1.1 optional motivation/minimal plan.

## Family Hub comparison
Reference: https://github.com/JVarhol/HA-Family-Hub (GPL-3.0). Independent implementation; no source code copied.
Prioritize gaps after confirming current Alltagshub functionality:
1. Calendar: person columns, month/agenda views, multiple HA calendar sources per person; combine with meals, holidays, no-school/no-work and confirmed handovers. Respect read/write capability; no unauthorized event details.
2. Event-linked checklists, reminders and countdowns; use existing task/notification mechanisms. Test recurrence, timezone and deletion.
3. Weekly meal templates and copying previous week: verify existing templates first; add explicit preview and no duplicates.
4. Wall display: optional present/next summary, weather and opt-in per-person HA sensor links; discreet display without private names/details, only allowlisted data. Never infer location.
5. Kid-friendly step-by-step routines, large controls, optional picture tiles and timer. Reuse existing roles, goals and rewards; no forced points.
6. Existing HA to-do lists: improve interoperability rather than duplicate data. Check current native list support first.
7. Optional daily digest, shared timers and custom shortcut tiles. Reuse current notifications, device modes and permissions; postpone screensaver/camera, wish-list scraping and extra themes until core quality is proven.

Acceptance: independent implementation, bilingual, optional by module, no private data leak, no HA restart, stable version only after CI and explicit channel checks.
