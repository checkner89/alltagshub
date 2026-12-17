# Alltagshub release and documentation contract

For every user-facing change, keep both README files and docs/USER-GUIDE.de.md + docs/USER-GUIDE.en.md current in the same PR. Update actual instructions, names, constraints and screenshots, not just version strings. Keep the Marketplace README an approachable overview with an installation path and full guide links. Put release history in CHANGELOG.md, not the README. README.md is English and is the Marketplace page; README.de.md is the German version.

Screenshot files are captured using the real production frontend and fictional fixtures in tests/browser.test.mjs (ALLTAGSHUB_CAPTURE=1). Never use a user's live HA data, tokens, addresses, financial or child records. Use the demo banner for simplified demo views. For new UI/screens, add or revise the capture route and both guides; ensure the automated capture passes.

The quality workflow validates documentation and captures fresh DE/EN screenshots. Stable releases publish them to the documentation-assets branch without creating an extra main commit. Do not manually edit generated screenshots. The branch is a generated snapshot, not an application development branch. README and guides link to its latest screenshot set. The manifest, frontend/backend, guides, README badges, and CHANGELOG version must agree. Publish and install tested versions only.

The banner and showcase images in assets/readme are marketing compositions, not screenshots. Rebuild them with `node tools/readme-showcase.mjs` (showcases) and `node tools/readme-banner.mjs` (banners) from a fresh fixture capture (ALLTAGSHUB_CAPTURE=1); never use live data in them.

UI changes follow docs/DESIGN-RULES.md (type scale, spacing, buttons, fields, surfaces, child dashboards). Add new styling to design-rules.js instead of one-off sizes, and update that document when a rule changes.

CHANGELOG.md is English and is the source of GitHub release notes; CHANGELOG.de.md is the German log. Add every release to both in the same PR, with plain wording and no thought dashes.

## Active development agenda: 0.81.0

Read [docs/ROADMAP-0.80.2-0.81.0.md](docs/ROADMAP-0.80.2-0.81.0.md) at the start of every development session. Base on final 0.80.1, develop internal checkpoints 0.80.2 through 0.80.13 (split further only if justified), extend existing modules, test each checkpoint, and publish only the fully verified 0.81.0. No intermediate releases or live installs; never restart Home Assistant. Use the Alltagshub skill whenever available. This release decision overrides older per-version publication procedures.
