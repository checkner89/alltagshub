# Alltagshub – Produktstrategie / Product strategy (0.15.1 RC)

## Positionierung / Positioning

DE: **Ein Zuhause, ein gemeinsamer Plan.** Alltagshub verbindet die täglichen Aufgaben, Einkauf, Küche, Familienorganisation und Smart Home in einer privaten, lokal betriebenen Haushaltszentrale. Persönliche Bereiche bleiben persönlich; Automatisierung unterstützt die Menschen, anstatt ihnen Entscheidungen abzunehmen.

EN: **One home, one shared plan.** Alltagshub brings chores, shopping, meals, family organization and smart-home automation into one private, locally hosted household hub. Personal spaces remain personal; automation helps people rather than taking their decisions away.

Heute läuft Alltagshub als MIT-lizenzierte Home-Assistant-Integration. Local-first bedeutet lokale Speicherung durch HA; optionale KI-Anbieter und explizit aufgerufene externe Dienste können Daten extern verarbeiten. Keine Werbung, keine Pflicht-Cloud für den HA-Betrieb. Eine eigenständige Android-Version ist ein geplantes Produkt, kein bestehendes Feature.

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

The market potential is a hypothesis. The standard Marketplace listing is not confirmed, and download/active household numbers are not known. Avoid claiming unique features without evidence. Validate with 20 voluntary households, an installation success target of 90%, 30-day usage retention target of 60%, and at least three useful modules. These are targets, not measured results. No mandatory telemetry; collect anonymized feedback by opt-in. Maintain free MIT HA version and optional support link. Do not promise Android monetization or feature parity before validation.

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
