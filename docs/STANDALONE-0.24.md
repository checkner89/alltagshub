# Standalone architecture / Standalone-Architektur (0.24.9)

## Scope / Umfang

Alltagshub's existing HACS integration and its HA authentication, permissions, storage and WebSocket API remain unchanged. The new isolated feasibility kernel can run **without** importing Home Assistant. It is not a production app or a replacement for HA.

```text
HA panel -> HAPlatformAdapter -> HA WebSocket/auth -> HA domain and storage
                                                   |
                                          shared shopping rules
                                                   |
Prototype client -> injected bridge -> LocalPlatform -> LocalStore (SQLite)
                                        trusted host issues sessions
```

The two runtime stores are separate. No migration, automatic replication or HA emulation is present. The prototype is single-process for session handling, and only the shopping module is enabled. Its JSON storage schema is independent of the HA store even though the compatibility numbers currently coincide.

## Local verification / Lokale Verifikation

From the repository root, using Python 3.12:

```sh
python -m standalone
python -m unittest discover -s tests -p test_standalone_core.py -v
node --test tests/standalone-client.test.mjs
```

The smoke command uses a temporary database and synthetic groceries, verifies persistence across reopening and deletes the temporary directory. No real household or HA data is read.

## Capability matrix / Funktionsgrenzen

| Feature | HA integration | Standalone kernel |
| --- | --- | --- |
| Local shopping logic | Existing | Implemented |
| Persistent local data | HA store | SQLite account stores |
| Sessions | Existing HA/Alltagshub rules | Host-issued, expiring, memory-only |
| Household/family sharing | Existing role/profile rules | Not implemented |
| Tasks, meals, recipes, finance, rewards | Existing modules | Not implemented |
| HA entities, calendar, AI Task | Existing capabilities and permissions | Not available |
| Network, login, sync | HA runtime | Not implemented |

## Threat model and conflict policy

- Trusted host provisioning/session issuance is **not** callable through the prototype request interface. No login endpoint exists; production authentication is unresolved.
- Account identity comes from a session, not a caller-supplied account ID. Tokens are random, held only in memory (hashed on the server side), expire after 900 seconds, and are revocable in the same process. Restart invalidates all sessions.
- SQLite transactions cover read/revision check/write. All mutations require expected revision and request ID. Duplicate identical requests return current state without applying again while their receipt is retained (512 per account); conflicting IDs and stale revisions are rejected. No last-writer-wins behavior. No persistent offline mutation queue, no silent replay.
- Database files are **not encrypted** by this prototype. Use synthetic data only. Production requires OS storage/access controls and an explicit encryption/backup policy.
- Unknown schemas and unsupported modules fail closed. No token, private payload or raw transport error is printed by the smoke/client path. No network listener, telemetry, account passwords or HA credentials.
- Same-process revocation is not multi-process or cross-device revocation. A real network bridge needs TLS, verified host identity, authenticated provisioning, rate limits, secure native token storage and a server-side membership policy. Native Android release security and distribution remain separate.

## Remaining decisions / Offene Entscheidungen

Before shipping a standalone product: choose supported local-only vs shared-server architecture; design household identity and membership, production login/account recovery, encrypted persistence and media storage, data deletion/export, sync conflict resolution, migrations and Android/iOS integration. Port and verify additional domains incrementally instead of advertising unsupported features. The 0.25.x Android HA-connected closed-beta path is separate from this standalone feasibility kernel.

## Acceptance

0.23.9 Marketplace and Android build passed; its quality check failed on two family overview fixture expectations. This candidate updates those expectations; the full inherited suite must pass. New Python storage/session/conflict tests, JS bridge tests and smoke test are staged in Quality CI; results and physical-device gates remain pending. No stable release or HA restart. No 1.0.
