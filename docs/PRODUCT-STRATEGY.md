# Alltagshub – Produktstrategie / Product strategy (0.16.0 RC)

## Positionierung / Positioning

DE: **Ein Zuhause, ein gemeinsamer Plan.** Alltagshub verbindet die täglichen Aufgaben, Einkauf, Küche, Familienorganisation und Smart Home in einer privaten, lokal betriebenen Haushaltszentrale. Persönliche Bereiche bleiben persönlich; Automatisierung unterstützt die Menschen, anstatt ihnen Entscheidungen abzunehmen.

EN: **One home, one shared plan.** Alltagshub brings chores, shopping, meals, family organization and smart-home automation into one private, locally hosted household hub. Personal spaces remain personal; automation helps people rather than taking their decisions away.

Heute läuft Alltagshub als Home-Assistant-Integration unter der Apache License 2.0 (bis 0.53.2 MIT). Local-first bedeutet lokale Speicherung durch HA; optionale KI-Anbieter und explizit aufgerufene externe Dienste können Daten extern verarbeiten. Keine Werbung, keine Pflicht-Cloud für den HA-Betrieb. Eine eigenständige Android-Version ist ein geplantes Produkt, kein bestehendes Feature.

## Nutzenversprechen / Value proposition

| Nutzerproblem | Alltagshub heute | Geplanter Differenzierungsnachweis |
|---|---|---|
| Mental Load in mehreren Apps | Aufgaben, Rezepte, Essensplan, Einkauf, Vorräte und Kalender in einer Oberfläche | Aufgaben und Mahlzeiten aus der Heute-Übersicht in maximal drei Interaktionen erreichen |
| Familie und private Daten | Freigabegeschützte Familien-/persönliche Profile, Schulorganisation, Pflege/Baby-Protokolle, private Finanzbücher | Gemeinsame Termine im bewusst abgerufenen Familienüberblick, persönliche Profile nicht aggregieren |
| Unverbundene Smart-Home-Signale | HA-Räume, Sensoren, Kalender, Benachrichtigungen, ausdrücklich aktivierte automatische Aufgabenerledigung | Beispiele für opt-in Smart-Home-Workflows mit überprüfbarer Zuordnung und manueller Alternative |
| Mehrere Endgeräte | Konto-/gerätebezogene Darstellung, Smartphone, Tablet/Kiosk | Identischer Datenbestand, passende Bedienung, getrennte Rollen |
| Komplexe Datenerfassung | Optionaler Text-KI-Assistent mit Zustimmung und Entwurfsprüfung | Keine implizite Übertragung; lokale, manuelle Alternative |

## FamilyHub benchmark (research snapshot 2026-12-02)

Mehrere Produkte heißen FamilyHub. Vergleichsquellen: [Family Hub (Android/Web)](https://familyhubhome.com/), [FamilyHub family organizer](https://apps.apple.com/de/app/familyhub-family-organizer/id6758140713), [FamilyHub – building responsible kids](https://www.family-hub.app/), [self-hosted FamilyHub](https://github.com/hardynetworks/FamilyHub). Öffentliche Beschreibungen, keine installierte Konkurrenz-App und kein unabhängiger Funktions-/Sicherheitstest.

| Pattern | Entscheidung |
|---|---|
| Family calendar, personal dashboards, shared chores and meal planning | Existing foundation; improve integrated agenda and device-specific workflows |
| Color/member context, activity and school schedules | Seven-day selected-profile agenda plus opt-in authorized multi-profile appointment preview (bounded to eight profiles, 40 rows, no personal spaces); richer color and recurring activity handling later |
| Packing lists, notes and caregiver handovers | Existing event types surfaced as one-tap draft actions |
| Allowance, rewards, wishes | Reward shop and private finance already exist; child-safe explicit allowance/wish flows are backlog, not financial automation |
| Family chat, photo sharing, location tracking | Not part of 1.0; high moderation/privacy/storage cost and little differentiation |
| Medication/health tracking | Existing private care logs are organizational, not medical advice; no medication dosage or automated care decisions |
| Configurable wall display | Prioritize glanceable meals, tasks and shopping; never use presentation mode as permission boundary |

## Evidence and market validation

The market potential is a hypothesis. The standard Marketplace listing is not confirmed, and download/active household numbers are not known. Avoid claiming unique features without evidence. Validate with 20 voluntary households, an installation success target of 90%, 30-day usage retention target of 60%, and at least three useful modules. These are targets, not measured results. No mandatory telemetry; collect anonymized feedback by opt-in. Maintain free Apache-2.0 HA version and optional support link. Do not promise Android monetization or feature parity before validation.

## Release positioning

0.14.9 is a candidate with automated tests and open manual device/data gates; 1.0.0 is a separate acceptance decision. Public distribution: GitHub stable release, HA Marketplace custom repository, standard catalog admission preparation, community examples. Android roadmap has its own architecture, security and distribution gates.

EN: Prioritize integrated daily workflows, private-by-design family organization and optional smart-home automation over a feature-count race. The HA version stays free; native Android and standalone synchronization remain planned.

## 0.12 product experience / Produktqualität

The 0.12 series deliberately limits new data features: calmer hierarchy, clearer dashboard actions, focused shopping, recipe presentation, compact family agenda, contextual AI hints and accessible controls. Manual device usability and market validation remain open.

## 0.13 intelligent household / Intelligenter Haushalt

The candidate introduces deterministic suggestions from authorized shared data, explicit navigation across kitchen modules and fixed localized AI prompt templates. It does not infer household needs from private data, create automations, or send records to providers. Smart-home completion examples are guidance for individually verified device links. End-to-end real-device workflows and market validation remain open.

## 0.14 platform & connected experience

The candidate introduces an injectable transport seam, capability detection, selected-day agenda and minimized meal projection, opt-in calendar dashboard preview, three actionable suggestions, focused shopping interactions, compact profiles, title-only AI recipe templates and manual device-state capture. These support the local-first differentiated workflow hypothesis. Native Android API authentication, full HA-domain separation, real-device validation, user adoption and monetization remain unproven. The Android launcher prototype is a connection experiment, not a native product launch.

## 0.15 reliability / Verbindungsstabilität

The first candidate improves the HA live-connection lifecycle and isolates late failed requests from new authorization epochs. No offline writes, native API authentication or standalone app are introduced. Physical devices and household beta validation remain open.

0.15.1 extends recovery behavior to weekly and family calendars while preserving the explicit auto-refresh preference, in-memory cache boundaries and draft protections.

## 0.15.8 design and business-case review / Design- und Produktprüfung

**Method:** code and documentation review of 0.15.1–0.15.7, using Apple's published [design principles](https://developer.apple.com/design/human-interface-guidelines/design-principles), [buttons](https://developer.apple.com/design/human-interface-guidelines/buttons), [tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars) and [accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility) as directional guidance, not Apple certification. The 44 CSS-pixel target is a web approximation of Apple's recommended 44-point target; device verification is required. No independent market research or real-device usability test was performed for this increment.

| Area | Assessment (code review) | Priority before 1.0 / evidence required |
| --- | --- | --- |
| Navigation and clarity | Four configurable shortcuts plus More; context-sensitive kitchen links. Sheet focus restored on rerender. | P1: verify shortcut discovery and stable navigation at short heights and enlarged text. |
| Layout and accessibility | Larger critical mobile controls, wrapping, keyboard focus in forced colors. | P0: iOS VoiceOver, Android TalkBack, 200% zoom, contrast, native safe areas, no clipping. |
| Reliability and privacy | Calendar reconnection reads, draft preservation, cached event isolation and known-offline request refusal. | P0: real reconnect/background, separate accounts, downgrade, no stale private records. |
| Android | Canonical HTTPS/WSS endpoint contract only. | P0 before native alpha: OAuth, secure storage, protocol/session negotiation, transport and physical devices. |
| Product value | Local-first HA household coordination across tasks, recipes, calendar and shopping. | P1: validate first-week activation, time to complete a household journey and 30-day usage with consenting households. |
| Commercial readiness | Free Apache-2.0 integration remains the entry point; no new revenue or demand evidence. | P1: establish acquisition and support cost before pricing; do not claim willingness to pay or market size. |

**Decision:** stabilize core recurring journeys before introducing additional modules. Preserve manual alternatives to HA and AI, never transfer private content without explicit consent, and keep Android Connect distinct from standalone. The 0.15 series is a reliability and product-quality increment, not a 1.0 launch or native app release. The product hypotheses and manual acceptance gates above remain open.

0.15.9 consolidates the reliability, performance, mobile, Android endpoint, security and kitchen navigation increments. Automated and manual acceptance remain distinct; neither the product review nor browser automation proves native accessibility or market demand.

## 0.16 platform readiness (proposed development sequence)

0.16.0 independent protocol range and explicit read-only compatibility probe; 0.16.1 authorized capability contract; 0.16.2 scoped transport and session lifecycle; 0.16.3 OAuth design and threat model; 0.16.4 secure credential adapter prototype; 0.16.5 bundled UI feasibility; 0.16.6 native device adapters; 0.16.7 Connect integration testing; 0.16.8 product and accessibility review; 0.16.9 consolidated release and acceptance. These are development targets, not promises of a native release; no feature should bypass the security or physical-device gates.

## 0.16.8 design and business review / Produkt- und Designbewertung
**Scope:** code/document review; no physical Android/iOS device, no live native OAuth, no measured household adoption. Apple's accessibility and clarity guidance and Android's own system UI conventions are directional design criteria, not certification. The launcher retains one primary action, labels the HTTPS field, uses theme-native text, at least 48dp primary action height, scrolling and safe-area handling. It explicitly distinguishes the prototype from an app login. The HA panel remains the product UI; shared assets are bundled, not rendered natively.

| Area | Finding | Priority / acceptance |
| --- | --- | --- |
| HA product stability | New protocol and capability reads are additive; existing HA panel continues without handshake changes. | P0: all existing HA regression, permissions, backup and browser tests pass. |
| Connect experience | Common protocol, capability and session contracts exist; debug launcher and pure OAuth/Keystore experiments remain disconnected. | P0: verified HTTPS callback ownership, live OAuth, secure lifecycle, real-device tests. |
| Accessibility | Clear single task, labeled endpoint field, native text contrast, 48dp primary action and scroll. | P1: TalkBack, font scaling, rotation, dark theme and screen reader test on physical devices. |
| Standalone differentiation | Local-first household workflows remain the product hypothesis; device capability discovery does not imply native sensors or database. | P0 before standalone: durable local data, permissions, migration and sync contract. |
| Business case | Preserve existing free HA entry point; prioritize first-session task completion and repeated weekly use. | P1: collect voluntary household activation/retention and support cost before pricing; no revenue estimate yet. |

No separate new module, paid feature, telemetry or cloud dependency was added. The remaining Connect security and device gates must be completed before public native distribution.

0.16.9 consolidates the implemented contracts and experimental Android building blocks. The actual native OAuth session, UI execution, permission-bearing adapters and native data transport remain pending; a successful debug build does not prove a usable native Connect alpha.
