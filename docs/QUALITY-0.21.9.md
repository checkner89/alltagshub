# 0.21.9 – Qualitätsabnahme / Quality acceptance

**Status: Candidate, not a release.** Real-device results are open; passing synthetic CI does not establish physical-device, actual HA permission or AI-provider acceptance.

## Automated gates / Automatisierte Freigaben

| Gate | Evidence |
| --- | --- |
| 0.21.0–0.21.4 | CI passed on respective heads; merged program CI 47436688543 passed |
| 0.21.5–0.21.9 | Pending final-head evidence |
| Full Python, JS, Chromium and WebKit checks | Pending final candidate |
| Marketplace and Android build | Pending final candidate |
| Bilingual fixture screenshot capture | Pending final candidate |

## Physical-device acceptance / Endgeräteabnahme

Use synthetic household records or a consenting test household. Do not restart HA automatically. Record device, HA version, integration version, browser/app version, language, theme, result and issue reference. Never attach credentials, household contents, AI payloads or private event titles.

| Test | Expected outcome | Status |
| --- | --- | --- |
| iOS HA app, portrait and landscape, safe areas | Bottom navigation present in regular settings, no duplicate primary menu, controls accessible, no overlay on savebar | Open |
| Android HA app, portrait and landscape | Same navigation/keyboard behavior, no horizontal overflow | Open |
| Desktop narrow and wide, light/dark, DE/EN | Stable layouts, keyboard focus, no duplicate routes | Open |
| Two HA accounts, changed role, lock and renewal | Old private responses never appear in new session; proper denial and recovery | Open |
| Real HA meal calendar permission | Selected permitted calendar loads; revoked permission removes events; no direct service bypass | Open |
| Real AI Task provider | Connection and full meal recipe drafts validate; consent remains explicit; no automatic writes | Open |
| Large recipe library and missing thumbnail | Search ranking correct, responsive paging, missing preview not blocking | Open |
| Backup/restore in disposable test HA | Preview errors leave original data intact; correct archive restores only after confirmation | Open |
| Offline/reconnect | No offline writes; fresh data after recovery; explicit conflict feedback | Open |

No 1.0 release. No claim of physical-device test success until evidence is recorded. Any failed gate becomes a tracked issue with a reproducible fixture or clear manual steps.
