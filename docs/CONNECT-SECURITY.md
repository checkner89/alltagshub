# Android Connect security gates – 0.16.3

The current launcher still opens the existing HA panel in the external system browser. The new OAuthAttempt is a pure protocol prototype, not an enabled login.

## Threat model and decisions
- A HA origin is explicitly entered by the user and validated as HTTPS. Never accept insecure TLS, embedded passwords, arbitrary redirect origins, or untrusted token endpoint discovery.
- HA uses an application website as client ID; redirect must be same-origin or explicitly declared by that website. Use a verified HTTPS App Link for a real deployment; ownership, association file and callback routing are not yet configured. No custom-scheme fallback is enabled.
- Browser-based authorization only. Bind each attempt to its selected server, client ID, exact redirect and cryptographic state; enforce a short deadline and single-use callback. Treat errors, duplicates and replay as failure.
- Before enabling login, verify actual HA support for PKCE and use a reviewed library/protocol implementation, HTTPS transport with redirects disabled for credential exchange, token expiry, refresh serialization, secure revocation and logout. Do not invent support for PKCE. The prototype does not exchange authorization codes.
- HA account permissions and Alltagshub managed sessions remain independent and server-authorized. A compatible wire protocol or module hint is not permission. Clear local state on account/instance changes.
- No secrets in URLs other than the required short-lived OAuth authorization code/state callback; never log URLs or codes, tokens, private data or diagnostic payloads. No production token storage in web assets.
- No network permission, callback activity, WebView or OAuth login is enabled by this increment. Real device, origin ownership, threat review and protocol tests remain release gates.

Reference: [HA authentication API](https://contributors.home-assistant.io/core/internals/auth-api/), [HA mobile app setup](https://contributors.home-assistant.io/companion/mobile-app-api/setup/).
