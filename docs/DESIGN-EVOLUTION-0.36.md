# Alltagshub Design Evolution 0.36.13 — development candidate

Status: implementation commits on a dedicated branch; not a public release. The visual direction is original and inspired by premium design-system principles, not copied from Fluvy or dependent on it. Base: released HA 0.27.10 plus repository-rename PR #118 and Android development PR #116, integrated only in this candidate.

| Step | Implemented scope |
|---|---|
| 0.36.0 | Separate shared premium-design module and theme tokens |
| 0.36.1 | Typographic hierarchy, tabular metrics and icon surfaces |
| 0.36.2 | Consistent cards, fields and control surfaces |
| 0.36.3 | Today cards and navigation appearance, existing routes preserved |
| 0.36.4 | Tasks, weekly views and calendar date treatments |
| 0.36.5 | Recipe, meal and shopping presentation without changing intrinsic image/row sizing |
| 0.36.6 | Family, people and calendar treatments |
| 0.36.7 | Finance metrics, reporting and rewards |
| 0.36.8 | Settings and existing palette-choice presentation |
| 0.36.9 | Dialog appearance and reduced-motion transitions |
| 0.36.10 | Android 0.35 development changes integrated; Material 3 Sage light/dark palette |
| 0.36.11 | Responsive guardrails and bilingual viewport regression coverage |
| 0.36.12 | Focus, contrast and forced-colors/reduced-motion coverage |
| 0.36.13 | Candidate version alignment, bilingual guides, release notes and CI preparation |

## Acceptance gates — still open
- [ ] All candidate CI workflows pass on the final head (quality, Marketplace/HACS/Hassfest, Android builds/instrumentation).
- [ ] Inspect regenerated DE/EN screenshots across all routes, not only fixture-based assertions; existing public screenshots still describe the released version.
- [ ] Physical iPhone/Safari and Android phone/tablet testing, repeated rotations, keyboard/IME and safe areas.
- [ ] VoiceOver, TalkBack, large text, all six palettes, focus order and contrast review.
- [ ] Native Android 0.35 capability acceptance and security boundaries; no production login or remote sync introduced.
- [ ] Confirm install/upgrade path from stable 0.27.10 and canonical renamed repository, verify Marketplace listing.
- [ ] Owner approval before main merge and stable release; no Home Assistant restart or installation by automation.

DE: Dieser Entwicklungsstand ist keine Freigabe. Die optische Überarbeitung erhält die bestehenden Routen und Funktionen; eine vollständige Neugestaltung der Informationsarchitektur, neue Symbolbibliothek, vollständig native Android-Ansichten und manuelle Apple-Abnahme sind nicht Bestandteil einer bestätigten Fertigstellung.
