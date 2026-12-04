# Alltagshub 0.20.25 – Release candidate / Abnahme vor 1.0

Base: 0.18.0. Shopping and pantry UX candidate 0.20.9. A green CI run does not replace manual acceptance; publication requires a successful release workflow.

## CI gates
- [ ] Python compile, unit, access/backup/migration contract and benchmark.
- [ ] JS unit tests: transport and session purge, AI capability/error classification, household agenda date bounds and privacy exclusions, encrypted backups and legacy imports.
- [ ] Chromium: existing product regression and new semantic switches, localized file controls, adaptive Today, family profile/agenda, explicit family preview, guided AI activation and errors; DE/EN light/dark, 320–1440 px coverage across suites.
- [ ] Targeted WebKit: product flows, spacing, navigation, AI, permissions and backup consent. Not a native iPhone test.
- [ ] HACS and Hassfest without skipped checks; bilingual documentation and screenshot generation on final commit.
- [ ] Verify manifest, snapshot, host, localization versions, release notes and screenshot version.

- [ ] Focused shopping scope, unsent input retention, absence of writes, accessible row sizes, localized AI prompt hints and regenerated shopping-mode screenshots.

- [ ] Local suggestion scope, date boundaries, navigation without writes, prompt template consent and smart-home draft-only onboarding; regenerated bilingual screenshots.

- [ ] Calendar settings collapsed, weekly header first, card spacing, automatic refresh, retention during refresh/navigation, explicit manual mode and cache purge on access loss.

- [ ] Adapter seam and capability tests, day agenda projection and time zones, opt-in dashboard preview, focused shopping row actions, device-state draft capture, updated bilingual guides/screenshots. Android debug prototype build is a separate CI workflow; it does not gate the stable HA product.

- [ ] Reconnect status, offline event suppression, single live subscription, stale request isolation and draft-preserving refresh regressions.

- [ ] Weekly and family calendar offline suppression, retained same-scope events, reconnect refresh, manual-mode and access invalidation regressions.

- [ ] Verify 0.15.2–0.15.7 regressions: timezone/DST, wake-lock race, mobile focus and 44px quick-create, known-offline transport refusal and kitchen navigation without mutations. Android prototype JVM tests and debug build in separate workflow.

- [ ] Verify explicit authorized protocol status, overlapping ranges, malformed/legacy/incompatible response rejection, and no mutation during compatibility probing.

- [ ] Final-head capability policy, Connect session, OAuth callback JVM tests, asset parity, debug APK and instrumentation APK build. Do not mark the device test as executed when only the APK compiled.

- [ ] Settings polish DE/EN light/dark: equal module tile widths/heights, separate meal calendar, room and notification grids, keyboard-accessible native file picker, red/off and green/on password status, mobile single column, no horizontal overflow, existing draft and save behavior. Capture all settings screens with synthetic data.

- [ ] Today overview: content-width breakpoints, 3/4 cards, personal task filtering, opt-in calendar note, short and long content, no overflow in DE/EN dark/light Chromium and WebKit, narrow viewport and narrow host in wide viewport; regenerated desktop/tablet/mobile screenshots.

- [ ] Kitchen redesign: grouped shopping actions and same-row list/mode at 320px, accessible AI disclosure and explicit consent, focused mode preserves input and hides helpers, stock form core and advanced fields, stock history disclosure, responsive DE/EN dark/light Chromium/WebKit and synthetic screenshots.

## Manual P0 gates before 1.0
- [ ] Run Keystore instrumented test on Android API 26+ devices; confirm scope rejection, ciphertext tamper rejection and key deletion. Verify App Link ownership, actual HA OAuth, token revocation, secure network, native device permission and lifecycle before enabling native Connect. No credential tests on production accounts.
- [ ] Native iPhone and Android HA companion app, tablet/kiosk, desktop: focus, keyboard, safe areas, font scaling, screen reader, long labels, import, profile switching and recovery.
- [ ] Real backed-up test upgrade 0.18.0 → 0.20.9; confirm existing tasks, recipes/media, kitchen, household and private family/finance records. Restore fictional encrypted/legacy private backups and common ZIP. Never restart HA automatically.
- [ ] Real separate HA accounts, role downgrade, private visibility and restricted wall/kiosk; family aggregation only explicit and non-personal, preview discarded on leave/hide.
- [ ] Explicit consent to fixed AI provider check; no household data; confirm error messages and correct text-capable entity.
- [ ] Actual device performance with representative large libraries; do not infer device load time from backend benchmark.
- [ ] Volunteer beta households and documented feedback using [BETA-TEST](BETA-TEST.md).
- [ ] Visual inspection of generated screenshots, contrast and focus visibility, German and English.
- [ ] Verify release and Marketplace update independently. General catalog PR #15330 is pending; no duplicate submission.

## Explicit non-goals / boundaries
No native Android app yet; see [ANDROID-ARCHITECTURE](ANDROID-ARCHITECTURE.md). No persistent offline write queue, no new data schema for this candidate, no automatic transfer of private data to AI, no family location tracking or chat. Private encrypted JSON requires HTTPS; household ZIP, normal JSON/CSV and the HA database are not encrypted by that feature. Full frontend consolidation remains gradual. Product strategy and KPI targets are hypotheses: see [PRODUCT-STRATEGY](PRODUCT-STRATEGY.md).

## Publication
Development branch and PR first, confirm checks. When released, main pipeline publishes tested version only. The final 1.0 release requires separate acceptance. Home Assistant is not restarted by release tooling.

- [ ] Verify independent Today columns, full-width single suggestion, wide quick actions, narrow disclosure, personalized task filtering, no overflow and unchanged read/write permissions. Kitchen regression must explicitly confirm draft discard before routing; retain confirmation protection.

- [ ] Recipe/meal workspace: aligned toolbar, no overflow, serving adjustment, cooking mode unchanged, seven day cards and planning tools, AI disclosure and no automatic submission; distinct settings routes and active navigation, preserve shared draft, admin/password gates. Capture DE/EN production screenshots using synthetic data.

- [ ] Food fields: admin unlocked projection only, no kiosk or locked access, backup preservation, no task replanning. Explicit editable prompt copying without person names, consent before send, schema validation. Generated recipe + meal atomicity, revision conflict, exact duplicate reuse (not name-only), ingredient scaling and shopping add only after explicit request. Meal form DE/EN, mobile and desktop. No claim of allergen safety; physical-device and real-provider tests remain manual.

- [ ] Verify single/multiple meals, missing thumbnails, planned fractions, day/weekly ingredient distinction, no recipe preview after session changes, image-only AI provider, explicit confirmation, draft discard and save on desktop/mobile and in dark mode.

- [ ] 0.20.10: Verify member cards, live name heading, single-column food fields in narrow layouts, consistent spacing, separate family profile terminology and full-width inventory search/empty states. No changes to permissions or existing data.

## 0.20.11–0.20.25 UX acceptance gate

- Test each enabled module at 320, 390, 430, 768 and 1280 CSS px, light/dark, Chromium/WebKit. Check actual controls and parent card bounds, equal related button heights, date/time containment, keyboard and touch navigation, empty states and long labels.
- Check every route is reachable once, disabled modules hidden, admin-only controls inaccessible to non-admin accounts, profile switch and access revocation clear private data.
- Verify automatically refreshed calendars preserve selected sources, no duplicate events, offline/stale status, and explicit confirmation before copying external events into shared records.
- Verify task planning and project assignment remain drafts until explicit save; no automatic financial bookings without opt-in or external AI transfer without consent.
- Record per-module screenshots and real iOS/Android smoke tests separately; do not mark as passed when not performed.

- [ ] Central AI setup: saved household text/image provider, unavailable/empty provider fallback, no provider selector or duplicate trigger in daily views, automatic structured request assembly and exact consent preview, no AI provider import from backups. Verify both languages, narrow screens and real HA provider separately.


## Release ordering

- Publish 0.20.10 separately after all checks pass. Retarget this candidate to main only after that release is merged; incorporate all fixes and retest the final head.
- Intermediate 0.20.11–0.20.24 milestones are grouped in one cumulative 0.20.25 candidate, not claimed as individually published releases. Do not publish until all acceptance gates pass.
