# Marketplace catalog and publication

The repository is already submitted to the general catalog: [hacs/default PR #15330](https://github.com/hacs/default/pull/15330), opened 2026-11-30. As of 2026-12-02 it is open and the HACS bot confirms it is in the review queue. Do not request reviews, open duplicates, comment to expedite, or merge the default branch into the submission unless the maintainers request it. Continue updating Alltagshub normally; reviewers see the updated repository. Catalog admission and per-version GitHub publishing are independent.

Sources: [Marketplace catalog guide](https://contributors.home-assistant.io/marketplace/guides/catalog/), [HACS requirements](https://www.hacs.dev/docs/publish/include/), [custom integration publishing](https://contributors.home-assistant.io/marketplace/guides/integrations/).

## Repository rename

The canonical repository is now `checkner89/alltagshub` (same repository ID). Keep the Home Assistant domain and integration directory `haushalt_planer` unchanged. Verify the existing catalog submission and installed custom repository resolve to the renamed repository before publishing; do not create a duplicate catalog submission or remove an installed integration to test migration.

## Each release
- One integration under custom_components/haushalt_planer, correct manifest and hacs.json, version consistency and Apache 2.0 license.
- Keep the bilingual README, explicit supported HA version, privacy limits, setup guide, My Home Assistant install link and genuine current screenshots.
- HACS and Hassfest without skipped checks, quality checks, screenshots and release notes; publish only a passing version on main.
- Verify GitHub latest and tag SHA, then refresh repository information in the user's Marketplace and verify available version. Never restart HA automatically.
- Report public catalog status separately; don't equate a custom repository refresh with approval of the general catalog.
- 1.0 requires manual device, migration, restoration, security and beta acceptance in addition to passing CI.

## Public description

DE: Ein Zuhause, ein gemeinsamer Plan. Alltagshub vereint Aufgaben, Einkauf, Rezepte, Essensplanung, Familienorganisation und Smart Home in einer privaten Haushaltszentrale. Lokal in Home Assistant, mit optionaler KI und geschützten persönlichen Bereichen.

EN: One home, one shared plan. Alltagshub brings chores, shopping, recipes, meal planning, family organization and smart-home automation into one private household hub. Locally hosted in Home Assistant, with optional AI and protected personal spaces.

Android is planned; do not advertise it as available. Local-first describes the HA data store, not every optional external integration.
