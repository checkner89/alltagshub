# Alltagshub Connect

Android test app that opens your existing Alltagshub in Home Assistant.

# Android 0.91.0-beta.11

Test build, not published in the Play Store. The version follows the Home Assistant integration.

## What it does

- Checks your HTTPS address and opens Alltagshub in a browser tab. You sign in there, not in the app.
- Offers shortcuts to 19 areas. Your permissions in Alltagshub decide what opens.
- Reads barcodes and QR codes on the device, takes shared text as a draft and keeps a local shopping scratchpad.
- Saves drafts encrypted if the device has a secure screen lock. Backups of the local shopping list are password protected.
- Sets simple local reminders and offers a home screen widget.

## What it does not do

There is no sign-in inside the app, no automatic sync with Home Assistant, no push from a server and no offline household. The local shopping list is separate from the one in Home Assistant. Addresses that only support HTTP are not accepted.

## Install a test build

1. Open the latest successful **Android connected beta checks** run in GitHub Actions and download the debug artifact.
2. Compare the app APK with `SHA256SUMS.txt`.
3. Install only the app APK, not the test APK, on a test device with Android 8 or newer.
4. If the signature differs from an older test build, remove the older test app first.

Artifacts expire after a while. Please report problems with the beta feedback form and never post addresses, credentials or household data.

## Privacy and security

- No INTERNET permission, no embedded web view, no stored address, password or token.
- Camera images are read on the device and not saved.
- Reminders contain no draft text.
- OAuth and token classes are prototypes and not connected to a sign-in. Before they are, the app needs a verified HTTPS app link, PKCE support confirmed with Home Assistant, secure token storage, revocation and a security review.

## Build

JDK 17, Android SDK 36 and Gradle 8.11.1:

```sh
gradle -p android-connect testDebugUnitTest assembleDebug assembleDebugAndroidTest
gradle -p android-connect connectedDebugAndroidTest
```

The second command needs a connected test device or emulator. Use a test account with made-up data.
