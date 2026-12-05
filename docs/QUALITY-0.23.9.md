# 0.23.9 – iPhone rotation and family experience acceptance

**Development candidate, not a stable release.** 0.22.9 automated checks passed: Quality 47493918531, Marketplace 47493918545, Android connection prototype 47493918536.

## Required automated gates

- Python unit suite, frontend syntax, version/import contract, Chromium and WebKit.
- Repeated 393×852 ↔ 852×393 touch viewport rotation (German/English, light/dark); dock stays visible, desktop navigation hidden, recipe action card geometry and active filters remain stable.
- Personal week projection, own reward balance, disabled modules, restricted child projection, and shared agenda authorization/minimal fields/revocation.
- Marketplace validation, Android prototype build, bilingual documentation capture.

Status: pending this candidate's GitHub Actions results.

## Required real-device checks

1. iPhone HA Companion app: open recipes, apply search/category/favorite filter, rotate to landscape and back repeatedly. Verify no dead space, no desktop navigation, no horizontal overflow, no lost editor or filters. Also rotate with More open, an import dialog open and during cooking. Check safe areas and keyboard.
2. Repeat rotation on Android and verify tablet/desktop navigation remains available. Check settings savebar and zoom/text size.
3. Two distinct HA accounts with separately linked persons: personal tasks/rewards do not cross accounts. Child account has no private-profile or reward access; guest/display/kiosk do not receive personal progress.
4. Share a synthetic family profile explicitly, request the agenda, revoke sharing from another device, and verify subsequent server reads are denied and the UI clears outdated entries at refresh. No real-time revocation claim until this is verified on actual devices.
5. Existing 0.21.x and 0.22.x physical device and security gates remain required.

No automatic Home Assistant restart. No 1.0 or stable publication before the cumulative 0.25.x release gate.
