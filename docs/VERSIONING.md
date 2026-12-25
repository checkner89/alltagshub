# Versioning

Alltagshub follows [Semantic Versioning 2.0.0](https://semver.org/): `MAJOR.MINOR.PATCH`, for example `0.81.9`. The version in `custom_components/haushalt_planer/manifest.json` is the single source of truth. Everything else that ships a version number is set from it with `tools/bump-version.py`, never by hand.

## What each number means

| Part | Before 1.0 | From 1.0 on |
|---|---|---|
| MAJOR | stays 0 | a breaking change (see below) |
| MINOR | new features, larger reworks, anything that needs a new section in the guides | new features that keep everything working |
| PATCH | fixes, wording, layout and translation corrections, no new settings | fixes only |

A breaking change is anything that makes an existing setup stop working without the household doing something: a removed or renamed entity, service, event or websocket field, a storage change without automatic migration, or a higher minimum Home Assistant version. Before 1.0 a breaking change raises MINOR and is listed first under **Action needed** in both changelogs.

## Releases

- One release bundles all finished work. Prefer fewer, tested releases over many small ones.
- A hotfix (PATCH) is published on its own only for data loss, security, a broken update or a feature that stopped working.
- Tags and GitHub releases use the plain version without a prefix: `0.81.9`, not `v0.81.9`. The quality workflow creates the release from the matching `## x.y.z` changelog section once all checks on `main` pass.
- Only the newest minor line is supported. Fixes go into the next release, not into older versions.
- Keep the five newest GitHub releases; tags stay.
- A deprecation is announced in the changelog at least one minor release before the removal.

## Pre-releases

A larger change can go to testers first as `x.y.z-beta.n`, for example `0.91.0-beta.1`.

- Set it with `python3 tools/bump-version.py 0.91.0-beta.1`. `patch` does not work on a beta, so name the next version. The finished `0.91.0` counts as newer than all of its betas.
- A beta stays on its working branch and is never merged into `main`. The release job on `main` accepts `x.y.z` only.
- Start **Quality checks** by hand on the working branch. When they are green, create the GitHub release for exactly that commit with `prerelease: true` and `make_latest: false`, and attach `haushalt_planer.zip` (the integration files at the root of the archive).
- A beta must not change the storage format in a way that the last finished version cannot read. Testers have to be able to go back.
- The Marketplace offers a beta only to people who switched on the **Pre-release** entity of the repository.
- The Android `versionCode` ignores the beta number.

## Version 1.0

1.0 marks the promise that updates keep working without manual steps. It is due when all of these are true:

1. Alltagshub is in the Home Assistant default catalog.
2. The storage format has been stable for at least two minor releases and every migration is covered by tests.
3. Both user guides describe every module, and the screenshots come from the automated capture.
4. No open issue labelled as a bug affects the core areas (tasks, calendar, shopping list, meal plan).

## Where the version lives

`tools/bump-version.py` sets all of them in one go:

- `manifest.json`
- the backend (protocol status, snapshot, user agent) in `custom_components/haushalt_planer/*.py`
- the cache-busting `?v=` imports and the Frontend label in `static/*.js`
- the badge in `README.md` and `README.de.md`
- the header line of `docs/USER-GUIDE.de.md` and `docs/USER-GUIDE.en.md`
- `android-connect/README.md`, `android-connect/app/build.gradle` (`versionName` and `versionCode`) and the artifact name in `.github/workflows/android-connect.yml`

The Android `versionCode` is `MAJOR × 10000 + MINOR × 100 + PATCH`, so `0.81.9` becomes `8109` and `1.2.3` becomes `10203`.

The tool never edits the changelogs and never touches feature markers such as "(ab 0.80.0)" or "(from 0.80.0)", because they name the release that introduced a feature.

## Release steps

```bash
python3 tools/bump-version.py patch     # or minor, major, or an explicit 0.82.0
# write "## 0.81.9" in CHANGELOG.md and CHANGELOG.de.md (structure in AGENTS.md)
python3 tools/bump-version.py --check   # every shipped reference agrees, both changelogs have the section
python3 -m unittest tests.test_release_contract
```

`--dry-run` shows which files would change without writing anything.
