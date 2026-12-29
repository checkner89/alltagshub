# Alltagshub release and documentation contract

For every user-facing change, keep both README files and docs/USER-GUIDE.de.md + docs/USER-GUIDE.en.md current in the same PR. Update actual instructions, names, constraints and screenshots, not just version strings. Keep the Marketplace README an approachable overview with an installation path and full guide links. Put release history in CHANGELOG.md, not the README. Both READMEs must end with their License / Lizenz section and its license notice. Never append feature notes after it; keep detailed changes in the changelogs and guides. README.md is English and is the Marketplace page; README.de.md is the German version.

Screenshot files are captured using the real production frontend and fictional fixtures in tests/browser.test.mjs (ALLTAGSHUB_CAPTURE=1). Never use a user's live HA data, tokens, addresses, financial or child records. Use the demo banner for simplified demo views. For new UI/screens, add or revise the capture route and both guides; ensure the automated capture passes.

The quality workflow validates documentation and captures fresh DE/EN screenshots. Stable releases publish them to the documentation-assets branch without creating an extra main commit. Do not manually edit generated screenshots. The branch is a generated snapshot, not an application development branch. README and guides link to its latest screenshot set. The manifest, frontend/backend, guides, README badges, and CHANGELOG version must agree. Publish and install tested versions only.

The banner and showcase images in assets/readme are marketing compositions, not screenshots. Rebuild them with `node tools/readme-showcase.mjs` (showcases) and `node tools/readme-banner.mjs` (banners) from a fresh fixture capture (ALLTAGSHUB_CAPTURE=1); never use live data in them.

UI changes follow docs/DESIGN-RULES.md (type scale, spacing, buttons, fields, surfaces, child dashboards). Add new styling to design-rules.js instead of one-off sizes, and update that document when a rule changes.

Stay inside public interfaces of Home Assistant. This is a condition for the Marketplace (HACS) and applies to every change:

- Never use the internals of another integration: no coordinator, client, session, `runtime_data`, `hass.data` entry or private attribute (`_name`) of it, and no import from its submodules.
- Never read or write files in `.storage` other than through the `Store` helper for our own keys. Data from another integration comes in through a file that the user chooses, a service or an entity.
- Only offer what an entity itself supports. Check `supported_features` and call its public methods or services. If a feature is missing there, contribute it to that integration or connect with credentials the user enters in Alltagshub.
- Say in the consent text where data goes and who can see it meanwhile, including shared folders of Home Assistant.

`tests/test_public_interfaces.py` checks this. Extend its lists only with documented interfaces, never to get a shortcut through.

Versions follow docs/VERSIONING.md (Semantic Versioning, manifest as the single source). Never edit version numbers by hand: run `python3 tools/bump-version.py patch|minor|major` and finish with `python3 tools/bump-version.py --check`.

CHANGELOG.md is English and is the source of GitHub release notes; CHANGELOG.de.md is the German log. Add every release to both in the same PR, with plain wording and no thought dashes.

Structure every release entry the same way (from 0.80.1 on; older entries stay as they are). The quality workflow publishes everything between `## x.y.z` and the next `## ` heading, so `###` subheadings reach GitHub unchanged:

```markdown
## x.y.z

One or two sentences on what this version brings for households.

### Action needed
### New
### Improved
### Fixed
### Under the hood
```

- Keep this order and leave out empty sections. "Action needed" only when users must do something (for example a new minimum Home Assistant version), and then first.
- One bullet per change, written as `- **Area:** what changes for you.` Use area names from the UI (Meal plan, Wall display, Shopping list), plain words, no thought dashes.
- End a bullet with the issue number in brackets when there is one, for example `(#186)`.
- "Under the hood" is for changes users do not see: tests, translations, manifest, build.
- CHANGELOG.de.md uses the same structure with the headings Handlungsbedarf, Neu, Verbessert, Behoben and Technisches.
