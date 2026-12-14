# Development roadmap 0.63 to 0.69

Development candidates, not published releases. Keep main and the installed Home Assistant integration unchanged until explicit release approval.

## 0.63.9 checkpoint

- Dashboard Studio: account-scoped device layouts, widget ordering, adaptive sizes, phone rotation, searchable library, presets, transfer, layout-only JSON and kiosk header.
- Tested commit: `2f27157b803a8a1587c0d65dcfc48c88dc3f9155` ([draft PR #166](https://github.com/checkner89/alltagshub/pull/166)).
- [Quality checks](https://github.com/checkner89/alltagshub/actions/runs/49261991919), [Android checks](https://github.com/checkner89/alltagshub/actions/runs/49261991825) and [Marketplace validation](https://github.com/checkner89/alltagshub/actions/runs/49261992018) completed successfully.
- [Screenshot artifact](https://github.com/checkner89/alltagshub/actions/runs/49261991919/artifacts/16739382822): 40 Studio screenshots inspected (DE/EN, light/dark). The clock is fully visible after saving the kiosk layout. Remaining polish: optimize desktop rows with unmatched wide tiles, reduce editor vertical footprint. Actual physical-device touch and live HA verification remain release gates; tests use synthetic fixtures.
- No merge, version tag, release, HA installation or restart.

## Proposed sequence

No approved feature-by-feature allocation was found for 0.64 to 0.69. This proposed order follows the existing audit follow-up, the Dashboard Studio work, and the remaining cross-module quality gaps. Confirm existing functionality first; extend rather than duplicate it.

| Candidate | Scope | Acceptance |
|---|---|---|
| 0.64.x | Fullscreen wall display: PIN/status lifecycle, account/session isolation, stale calendar/media responses, consistent device presentation, accessible controls, integration with kiosk layout where appropriate | No stale account data; no offline PIN bypass; existing person columns, photo frame and read-only roles preserved; screenshots across orientations |
| 0.65.x | Calendar and family organization: review existing source filters, agenda/person/month views and event-to-task workflows | Timezone, recurrence, access and empty-state regressions; no duplicate or unauthorized event details |
| 0.66.x | Kitchen and shopping: review recipe scaling, meal-plan templates, list reconciliation and offline conflict handling | Repeat imports and plan edits are idempotent; units/quantities and list boundaries preserved |
| 0.67.x | Finance and household planning: audit existing statement import, optional read-only bank connection, budgets and planning | Synthetic statements, privacy and duplicate detection; no real bank connections or payments in tests |
| 0.68.x | Cross-module reliability: permissions, stale responses, cache, migration, backup/restore, performance and accessibility | Account isolation, concurrent edits, load tests, documented recovery and keyboard/mobile regressions |
| 0.69.x | End-to-end product audit and release preparation through 0.69.9 | Complete test matrix, real screenshots reviewed, bilingual docs, consistent version metadata and changelog; no release before approval |

For each change: implement on a development branch, run relevant unit and browser regression tests, capture and inspect fixture screenshots for changed UI, update both guides and READMEs. A passing earlier commit is not evidence that a later commit passed. Record any unavailable test environment explicitly. Never restart HA or modify live household data.
