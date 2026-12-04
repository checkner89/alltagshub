# Android product architecture – proposed ADR for 1.0

Status: architecture proposal plus 0.14 transport seam and separate Android connection prototype; no production native app published. The shared web-component UI and the centralized PlatformClient are usable foundations. Current storage, scheduling, permissions, recipes and sensors depend on the Python Home Assistant integration; a web wrapper alone is NOT an independent application.

## Two product modes

1. **Alltagshub Connect** (first Android deliverable): install the existing HA integration, connect the app to a user-provided HA URL using HA OAuth, use the same authorized websocket protocol and data store. Build a Capacitor Android shell around bundled, version-matched web assets. Do not copy long-lived HA access tokens into web/local storage. Use a reviewed native Keystore-backed credential plugin; TLS, explicit local-network handling, no untrusted mixed content. Keep HA server as source of truth; handle remote connectivity separately (HA Cloud, VPN or configured secure endpoint).
2. **Alltagshub Standalone** (independent app, separate acceptance): portable application services and local SQLite data store with versioned schema and transactions, local account/profile model and optional self-hosted household synchronization. Port and test Python domain logic or implement a shared backend; do not pretend HA websocket commands work without HA. Local device storage is not multi-device synchronization. No automatic cloud requirement. Privacy-sensitive records need an equivalent access model and encrypted backups; local authentication and secure key management are mandatory.

## Capability mapping

| Capability | HA Connect | Standalone target |
|---|---|---|
| Tasks, recurring plans, recipes, grocery, pantry, family, finance | Existing HA backend | Port data schema/domain logic; transactional SQLite |
| Sensor-driven completion, HA areas, device links, entity-based triggers, Home Assistant sensors | Real HA entities with scoped permissions | Hide HA-only controls; manual completion and manual rooms; optional bridge if HA is later connected |
| Calendar | Read authorized HA entities | Explicit Android calendar permission or local calendar; manual fallback |
| Notifications | Existing HA services with user-selected targets | Native notifications with Android permission and scheduling limitations; reschedule after restart |
| AI | Existing text-capable AI Task with consent | Optional separately configured provider or local model; no embedded API key, no implicit data upload |
| Mela, PDF, images | Existing import/backend processing | Android document picker/share target; port parser or service, explicit OCR capabilities |
| Barcode, camera, photos | Web/browser or existing optional external lookup | Android camera/file picker, permission and manual entry |
| Multiuser and live refresh | HA accounts and websocket subscriptions | Explicit household membership, authenticated sync and conflict rules; unavailable until implemented |
| Backups | HA + private exports | Versioned portable encrypted export/import, tested migrations and Android secure storage |

## Layer contract

UI: localized shared web components, device-responsive layout. Application: platform-neutral commands, query results, permission checks, feature capabilities. Domain: tasks, kitchen, family, finance; no references to HA sensor ids in mandatory data models. Adapters: HA transport/store, Android local store, optional sync server and device integrations. Device capability adapter exposes available functions; absent/denied/unsupported capabilities must have a manual fallback or be hidden. A single user-facing data model should be versioned and tested with shared fixtures across runtimes. Current PlatformClient extraction is the first step, not the finished separation.

## Android delivery gates

A. Inventory direct hass references and server endpoints. Extract platform-neutral facade and capability manifest, contract tests with synthetic data. Bundle assets and implement secure OAuth flow with trusted origin and logout.
B. Connect alpha: build debug APK, use physical Android devices and test HA connection, deep links, network change, safe areas, account switch, file selection and permissions. No production credentials in logs, screenshots or app bundle.
C. Connect beta: version negotiation, backup/recovery, notification handling, offline read/write decisions, accessibility, Play target SDK / release signing / current Play policies. Use internal testing first; no public claim until approved.
D. Standalone: schema and domain migration, manual workflows, offline durability, sync strategy and role parity, explicit HA integration optional. Independent tests and release approval.

Sources: [Capacitor Android](https://capacitorjs.com/docs/android), [Capacitor storage](https://capacitorjs.com/docs/v8/guides/storage), [HA authentication](https://contributors.home-assistant.io/core/internals/auth-api/), [HA websocket](https://contributors.home-assistant.io/core/internals/websocket-api/), [HA mobile app API](https://contributors.home-assistant.io/companion/mobile-app-api/), [Capacitor local notifications](https://capacitorjs.com/docs/v8/apis/local-notifications).

## 0.14 implementation status

`PlatformClient` accepts an injected adapter and exposes entity-domain state and capability access; the default `HAPlatformAdapter` preserves HA websocket, session and stale-response checks. AI and calendar use the domain adapter. This is not a complete platform-independent data/service layer: the panel still uses the HA user, settings and server data model. See [Android Connect connection prototype](../android-connect/README.md) for a separate JDK 17/SDK 35 debug project. It validates an HTTPS origin and opens the existing panel in the external system browser/HA app. It stores no credential and has no native OAuth/session, native websocket client, offline database, standalone mode, native notifications, or Play release. The security and device gates above remain mandatory for the real Connect alpha; do not mistake an APK of the launcher for a native Alltagshub app.

## 0.15.5 endpoint contract

The Android prototype has a pure Java `Endpoint.origin`, `Endpoint.panel` and `Endpoint.webSocket` contract. HTTPS origins are validated before canonicalization; WSS is derived from the same origin. This is groundwork only: an authenticated API transport, secure token lifecycle, protocol negotiation, network security review and real-device acceptance are required before the native Connect alpha.

## 0.16.0 wire protocol
The existing authorized `haushalt_planer/platform` status action adds `protocol: {min: 1, max: 1}`. Existing version, live and storage_schema fields remain intact. Protocol range describes transport compatibility, never user permissions. A future Connect client explicitly probes status after authentication, selects the highest intersecting integer protocol, and refuses writes when metadata is missing, malformed or incompatible. The HA panel does not add a mandatory probe; the JS helper is a foundation, not a fully enforced native session or a native Android implementation.

## 0.16.9 implementation boundary
Authorized `platform/capabilities` (action in the existing platform command) returns conservative module availability hints. It does not reveal individual records, entity permissions or private profile membership. The separate ConnectSession facade requires status and capabilities reads before requests and binds readiness to an injected, non-secret instance/account/session identity. The future transport must invalidate on every disconnect, logout, instance switch or auth rotation; no native transport is implemented yet. All request authorization remains server-side.

The Android project contains OAuthAttempt, CredentialVault, DeviceCapabilities, shared asset packaging and JVM/instrumentation test sources. None is wired to native authentication or a WebView. The Keystore experiment uses authenticated encryption scoped to canonical HA origin and account; key deletion invalidates the prototype envelopes. Before production: audited OAuth exchange, verified App Links, credential lifecycle and durable encrypted storage, actual HA websocket transport, native UI bridge review, real-device tests, separate account permission and migration testing. Standalone storage and synchronization remain separate projects.
