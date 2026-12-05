# Alltagshub – pre-1.0 development program / Entwicklungsprogramm

Target: a tested cumulative 0.25.x release, no 1.0 tag, no production Android launch.
Base: 0.20.25 published after independent checks (main CI 47429059861).
The milestones below are acceptance targets, not claims of implemented features.

| Milestone | Scope | Acceptance gate |
| --- | --- | --- |
| 0.21.0–0.21.9 | Quality, accessibility, responsive UX, performance, data safety and multi-user | All existing modules pass Chromium/WebKit DE/EN, light/dark, 320–1440 px; permission revocation, stale sessions, backup roundtrip, large data and cache isolation; synthetic benchmarks and documented actual device checks |
| 0.22.0–0.22.9 | Intelligent household: weekly meal/ingredient recommendations, dietary preferences, recipe drafts, explainable task allocation and device signals | Deterministic recommendations with reason and manual fallback; AI requires exact input review and consent; no unsupported allergy guarantee; opt-in device triggers and no implicit data disclosure |
| 0.23.0–0.23.9 | Family experience: personal dashboards, age-appropriate views, shared goals and rewards, authorized family planning | HA account/profile separation, no personal-data leakage, child permissions on server, explicit sharing, revoke access across devices; no real-world payments or location tracking |
| 0.24.0–0.24.9 | Platform core: transport, persistence, authentication and capability boundaries; standalone feasibility and offline policy | Contract tests for HA and synthetic standalone adapters; threat model, conflict policy, no secrets in logs; no silent offline mutations, account-scoped storage, no HA feature emulation |
| 0.25.0–0.25.9 | Android closed beta: installable test build, onboarding, diagnostics, opt-in feedback and security validation | Signed/testable APK, device and emulator evidence, secure token lifecycle if native authentication is implemented, restricted capabilities clearly labelled, reproducible build; no Play Store production release |

## Release gates

- Every phase: implement actual code, bilingual documentation, tests, and version-specific changelog. Re-run prior regression suites before proceeding. No placeholder functionality or fabricated acceptance results.
- HA remains supported; no automatic HA restart, no automatic live data import, no new cloud account requirement for the HA integration.
- Keep Android HA-connected beta and standalone beta distinct. A standalone product requires a real storage, identity and synchronization architecture; document unresolved dependencies rather than silently simulating them.
- No stable tag until the final 0.25.x candidate passes Quality checks, Marketplace validation, Android build, documentation capture and applicable manual device/security gates. Publish HA via the existing GitHub/Marketplace workflow. Android beta distribution is separate.
- Leave 1.0 entirely out of scope. Product validation, business case, user testing and release readiness remain subsequent work.

## Initial 0.21 quality work

- [x] Add cache regression coverage for LRU ordering and person/permission/week separation.
- [x] Initial LRU and isolation regressions passed on base program head (CI run 47425725695).
- [x] Proactively evict stale household snapshots at state/date changes and evict account projections at explicit lock, password or access-policy changes; device revocation clears projections.
- [x] Bind live subscriptions and asynchronous responses to the exact active session, including renewal on the same connection; suppress detached-panel refresh.
- [x] Set 0.21.0 candidate metadata and enforce cache-version alignment across all imported frontend modules.
- [x] 0.21.0 checks passed (47428692898); 0.21.1 keyboard regression checks passed (47429196320), merged into program.
- [x] Implement 0.21.2 retry identity/session scoping, late-completion isolation and settings-token revocation protection.
- [x] 0.21.2 checks passed (47431404691); 0.21.3 checks passed (47431564489), merged into program; merged-head checks passed (47433799247).
- [x] Stage keyboard focus recovery for navigation rerenders (0.21.1 accessibility work; verify browser tests before merging).
- [x] Stage 0.21.3 search optimization for large recipe collections with ranking-equivalence tests and synthetic p50/p95 benchmark. No live performance claim until measured.
- [x] Integrate 0.20.26 mobile/AI hotfix after its independent checks passed (47434039968). Combined regression checks required.
- [x] Stage 0.21.4 meal calendar reads through the existing permission-checked calendar endpoint instead of direct service calls. Keep access denial local and preserve timezone/selection guards.
- [x] 0.21.4 passed (47435442811), merged into program.
- [x] Implement 0.21.5 request-local recipe thumbnail reuse, missing preview tolerance and normalized category selection beyond the first 100 categories.
- [x] Stage 0.21.6 strict backup envelope, duplicate-key and non-finite JSON rejection before import; regression tests verify original state remains untouched.
- [x] Stage 0.21.7 guard access polling, device gate and lock responses by the exact account/session; ignore superseded gate requests. Reject exponent-overflow numbers in backup parser as well.
- [x] Stage 0.21.8 mobile shortcut focus recovery on rerender or disabled module; revalidate navigation after discard confirmation before clearing settings draft.
- [x] Prepare consolidated 0.21.9 metadata, complete local frontend import contract and manual acceptance checklist in QUALITY-0.21.9.md.
- [ ] Verify 0.21.5–0.21.9; record final candidate CI evidence and physical-device/security acceptance before advancing to subsequent functional milestones. before starting subsequent functional milestones.

## 0.22 intelligent household – staged program

0.21.9 candidate automated checks passed: quality 47437722138, Marketplace 47437722111 and Android prototype 47437722172. Physical-device acceptance and stacked merges remain open.

| Version | Scope | Status |
| --- | --- | --- |
| 0.22.0 | Pantry-based local recipe recommendations for selected portions, manual selection | Candidate CI passed: quality 47438941017, Marketplace 47438940606, Android prototype 47438940628 |
| 0.22.1 | Weekly suggestions that preserve existing meals and account for stock allocation | Candidate CI passed: quality 47492991053, Marketplace 47492991046, Android prototype 47492991068 |
| 0.22.2 | Explicit dietary preference selection and conservative ingredient review | Implemented; 0.22.9 consolidated CI passed (47493918531, 47493918545, 47493918536) |
| 0.22.3 | AI meal plan draft with clear consent and full recipe review | Implemented; 0.22.9 consolidated CI passed (47493918531, 47493918545, 47493918536) |
| 0.22.4 | Suggested shopping requirements with explicit confirmation | Implemented; 0.22.9 consolidated CI passed (47493918531, 47493918545, 47493918536) |
| 0.22.5 | Explainable task distribution based on workload and availability | Implemented; 0.22.9 consolidated CI passed (47493918531, 47493918545, 47493918536) |
| 0.22.6 | Household task priorities and opt-in suggested changes | Implemented; 0.22.9 consolidated CI passed (47493918531, 47493918545, 47493918536) |
| 0.22.7 | Permission-checked opt-in smart-home signals | Implemented; 0.22.9 consolidated CI passed (47493918531, 47493918545, 47493918536) |
| 0.22.8 | Integrated UX, accessibility and performance verification | Implemented; 0.22.9 consolidated CI passed (47493918531, 47493918545, 47493918536) |
| 0.22.9 | Consolidated candidate, regressions and bilingual documentation | Implemented; 0.22.9 consolidated CI passed (47493918531, 47493918545, 47493918536) |

No release until the cumulative 0.25.x acceptance gate. Never infer allergy safety from a recipe name or partial ingredient match.

0.22.9: consolidated candidate, not a release. Scope details and remaining acceptance checks: [QUALITY-0.22.9.md](QUALITY-0.22.9.md).

## 0.23 family experience – consolidated candidate

| Version | Scope | Status |
| --- | --- | --- |
| 0.23.0 | iPhone orientation navigation hotfix | Implemented, CI pending |
| 0.23.1 | Recipe layout, filter and rotation stability | Implemented, CI pending |
| 0.23.2 | Account-linked personal weekly dashboard | Implemented, CI pending |
| 0.23.3 | Restricted child weekly progress | Implemented, CI pending |
| 0.23.4 | Aggregated shared goals and own reward shortcut | Implemented, CI pending |
| 0.23.5 | Server-side minimal shared family agenda | Implemented, CI pending |
| 0.23.6 | Exact-session scope and membership revalidation | Implemented, CI pending |
| 0.23.7 | Profile-revocation and privacy regression checks | Tests added, CI pending |
| 0.23.8 | Bilingual touch/rotation and family projection tests | Tests added, CI pending |
| 0.23.9 | Consolidation, documentation and release gates | Candidate staged; acceptance pending |

Existing explicit sharing and role policies are retained; no new child access to private profile data or reward redemption. No physical-device result or instantaneous cross-device revocation claim. See [QUALITY-0.23.9.md](QUALITY-0.23.9.md).

## 0.24 platform architecture – consolidated feasibility candidate

0.23.9 Marketplace and Android prototype checks passed; Quality checks 47495213309 failed on two family overview browser fixtures expecting the old endpoint. Fixtures updated in 0.24 candidate; full rerun pending.

| Version | Scope | Status |
| --- | --- | --- |
| 0.24.0 | Correct inherited family agenda regression fixture | Code committed; CI pending |
| 0.24.1 | Shared shopping domain callable without HA | Prototype implemented |
| 0.24.2 | SQLite storage and schema compatibility | Prototype implemented |
| 0.24.3 | Account-isolated storage | Prototype implemented |
| 0.24.4 | Trusted-host, memory-only sessions and expiry/revocation | Prototype implemented, no production identity provider |
| 0.24.5 | Revision conflicts and bounded idempotent retries | Prototype implemented |
| 0.24.6 | Independent bridge client and explicit module capabilities | Prototype implemented; synthetic bridge only |
| 0.24.7 | Offline policy and stale-session/error isolation | Prototype implemented |
| 0.24.8 | Contract tests, local smoke command, threat model | Tests and docs added; CI pending |
| 0.24.9 | Candidate consolidation and version alignment | CI and production architecture decisions pending |

See [STANDALONE-0.24.md](STANDALONE-0.24.md). This is a feasibility kernel for shopping only, not a standalone app or HA replacement. No HA data migration, production credentials, network server or cross-device sync.

## 0.25 Android HA-connected closed-beta candidate

0.24.9 passed Quality checks 47495989544, Marketplace validation 47495989432 and Android prototype build 47495989491. Earlier physical-device gates remain open.

| Version | Scope | Status |
| --- | --- | --- |
| 0.25.0 | Versioned connected beta launcher | Source committed |
| 0.25.1 | Guided DE/EN HTTPS setup and explicit destination confirmation | Source committed |
| 0.25.2 | External browser authentication boundary, no native credentials | Existing boundary retained; native OAuth deferred |
| 0.25.3 | Local address validation and sanitized diagnostics | Source committed; reachability not tested |
| 0.25.4 | Explicit GitHub feedback, public-data warning | Source committed |
| 0.25.5 | Native light/dark theme, app icon, configuration retention | Source committed |
| 0.25.6 | JVM and Android instrumentation; actual emulator workflow | Tests and workflow added; results pending |
| 0.25.7 | Debug APK signature verification and checksum artifact | Workflow added; build evidence pending |
| 0.25.8 | Bilingual tester instructions and security acceptance | Documentation added; physical tests pending |
| 0.25.9 | Consolidated candidate and cumulative HA release gate | Staged; not released |

See [ANDROID-BETA-0.25.md](ANDROID-BETA-0.25.md). Native OAuth, durable signed beta distribution, full standalone UI and production Play Store submission are excluded until their prerequisites are verified. No stable HA release before all applicable gates, no 1.0.

## 0.25.10 – Android full HA panel follow-up

0.25.9 quality 47497777515 and Marketplace 47497777477 passed. Android 47497777530 produced a signature-verified debug APK (job 145604683532), but emulator boot failed (job 145604683355). The follow-up provides all 19 HA navigation shortcuts and the shared browser-owned UI, preserves authorization and adds route contracts, bilingual browser regressions and emulator startup diagnostics. Pending full CI, real-device tests and authenticated HA session parity, including file import/export, AI, calendars, child/account permissions and native capability limitations. No stable release or 1.0. See [ANDROID-FULL-PANEL-0.25.10.md](ANDROID-FULL-PANEL-0.25.10.md).

## 0.26 native Android development — 0.26.9 candidate

| Version | Scope | Status |
| --- | --- | --- |
| 0.26.0 | Approximate local reminders and widget | Automated quality, Marketplace, APK and emulator passed |
| 0.26.1 | Six public widget shortcuts | Source implemented; CI/device checks pending |
| 0.26.2 | Delegated still-image capture and local QR/barcode decoding | Source implemented; no live scanner or product database |
| 0.26.3 | Native document picker and plaintext draft export | Source implemented; no direct HA writes |
| 0.26.4 | Android share input/output and explicit clipboard transfer | Source implemented; text only |
| 0.26.5 | Native authentication | Device-lock gate for local draft implemented; native HA OAuth blocked by verified callback/signing prerequisites |
| 0.26.6 | Device-local encrypted draft storage | Source implemented; real credential/Keystore acceptance pending |
| 0.26.7 | Background functions | Local reminder implemented; authenticated HA background sync and remote push open |
| 0.26.8 | DE/EN UX and regression coverage | Source/tests implemented; new CI pending |
| 0.26.9 | Consolidation and acceptance | Candidate only; not all original scopes complete |

See [ANDROID-NATIVE-0.26.md](ANDROID-NATIVE-0.26.md). Real-device gates from earlier versions remain open. No stable publication, HA restart or 1.0.
