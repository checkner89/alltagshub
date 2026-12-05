# 0.22.9 – Quality acceptance / Qualitätsabnahme

**Candidate, not a release.** 0.22.0 and 0.22.1 automated checks passed. The consolidated candidate must pass its own checks before merging or advancing.

| Gate | Evidence / status |
|---|---|
| 0.22.0 | Quality 47438941017, Marketplace 47438940606, Android prototype 47438940628 passed |
| 0.22.1 | Quality 47492991053, Marketplace 47492991046, Android prototype 47492991068 passed |
| 0.22.9 | Python, frontend parse, Chromium, WebKit, screenshots, Marketplace, Android: pending |

## Manual acceptance / Manuelle Abnahme

- DE/EN, light/dark, iOS/Android HA app, 320–1440 px: check weekly form, dietary selectors, shopping preview, task and device advice, keyboard/focus and modal confirmation.
- Use synthetic profiles: exclusions are lexical matching only; style and hidden allergens must be checked manually. No allergy-safe labels. Verify restricted, locked, revoked and renewed sessions cannot read profiles or advice.
- Preview a week with occupied dates, external events, uncertain ingredient units and insufficient stock. Verify no writes until explicit save; recalculate after each saved meal. Shopping preview is not a reservation or purchase. Check final ingredient review and duplicate avoidance.
- Real AI Task: inspect exact outbound text, decline consent (no call), confirm with synthetic input, verify full recipe and available slot before saving. Check provider failures and stale revisions.
- Verify workload and priority ranking with fixed/manual assignments, absences and budgets; reject stale recommendations and confirm individually.
- Device review: select opt-in checkbox, test unavailable and denied entities, check no device control or task completion from status review. This candidate adds a read-only review of existing links, not a new event trigger system.
- Verify all previous 0.21.x physical-device and security acceptance gates.

No stable tag, no Marketplace publishing before the cumulative 0.25.x gate, no Home Assistant restart. No 1.0.
