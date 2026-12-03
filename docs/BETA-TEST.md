# Beta-Abnahme / beta acceptance (0.14.9 → 1.0)

This checklist is for voluntary households on a backed-up test installation. Do not share real school, care, health, financial or access data in issues. The demo uses fictional records only. Use GitHub issue reports with a redacted screenshot and exact version; no telemetry is required.

## Installation & first use (DE/EN)

- [ ] Install the candidate via the test repository; note HA version, device/browser and installation time. Back up first; restart only by the operator.
- [ ] Select one or more onboarding focus areas, create two household members, one recurring task and one one-time task, then enable only desired modules. Verify demo leaves real data unchanged.
- [ ] Complete a real task and add an item to a shared shopping list; verify that both appear on a second authorized account.
- [ ] Import a fictional Mela/PDF/website recipe, change servings to 2 1/3, plan a meal and transfer missing ingredients. Manually confirm the selected list and stock update.
- [ ] Create two shared family profiles and a personal profile; verify the opt-in family week includes only authorized non-personal appointments, hides notes and is unavailable to restricted wall users. Revoke a profile grant and refresh; verify no stale unauthorized preview.
- [ ] Enable the optional AI module, save, select a text-capable AI Task and explicitly consent to the fixed connectivity check. Verify excluded evaluation-only entities and actionable errors. Do not send sensitive records.
- [ ] Export/restore fictional private family and finance records in a secure context; incorrect password and modified ciphertext fail, correct password works with explicit confirmation; grants are not restored. Verify ordinary legacy exports and household ZIP with test data.
- [ ] Run native iPhone/Android HA app, mobile browser, tablet, wall/kiosk and desktop tests in both themes. Check keyboard, long labels, focus, safe areas, font scaling and screen reader behavior.
- [ ] Record real cold/warm dashboard and recipe library load times with sample datasets; record test sizes.

## Feedback / Rückmeldung

Use **More (three dots) → Give feedback (GitHub)** in Alltagshub, or the [structured beta feedback form](https://github.com/checkner89/haushalt-planer/issues/new?template=beta-feedback.yml). Sign in to GitHub and review before submitting. Only the frontend version is prefilled by the app; nothing else is sent automatically. Use public issues with the following fields: version, HA version, device, theme/language, area, expected result, actual result, exact steps, reproducibility, severity, redacted screenshot. Describe whether setup succeeded without help, which modules were actually useful, and what you stopped using. No passwords, provider keys, tokens, private names, grades, appointments or finance data.

## Acceptance targets, not measurements

20 voluntary test households; 90% unaided setup; at least three useful modules; 60% still active after 30 days; zero critical defects. Test results are separate from CI. Record measured denominators, not only percentages. No automatic 1.0 release from a green patch CI alone.

## Additional 0.12 product experience checks
- [ ] Phone: activate and exit shopping mode; verify unsent text remains, counters and management return, and changing accounts/lists clears the mode. No writes from toggling.
- [ ] Dashboard, recipe images, family week, navigation and AI hints: compare light/dark, DE/EN, long labels, touch and keyboard use. Confirm AI hints do not enter or submit data.

## Additional 0.13 intelligent household checks
- [ ] Verify personal overdue task counts, maintenance, stock warnings and date labels, meal suggestions and shopping counts against actual authorized records. Disabled modules and restricted roles must not expose suggestions.
- [ ] Open a suggestion and verify its navigation and filters; no household mutation or AI request should occur. Check mobile layout and screen-reader labels.
- [ ] Select an AI prompt template; ensure existing text is never replaced and no request is sent until confirmation. Try cancellation.
- [ ] Select Smart home assistance in setup; verify only the draft changes and no links or automations are created. Verify actual device transitions independently before enabling completion.

## Additional 0.14 acceptance
- [ ] Verify week/day agenda with timed, all-day and multi-day events, local meal slots, pickup tasks, calendar source access, and opt-in dashboard preview. Test date/time zones and revoked access. Confirm no event text persisted.
- [ ] Confirm focused shopping entry and row actions on real iPhone/Android keyboards; family profile switch, dashboard suggestions, recipe title-only AI draft, compact navigation, and text scaling with VoiceOver/TalkBack.
- [ ] Capture two actual device states without saving; reject identical/unavailable values. Confirm no device control or automatic completion before explicitly saving and verifying the mapping.
- [ ] Test Android HTTPS connection prototype separately, including invalid addresses and external login. It does not establish a native API session or provide a standalone app.
