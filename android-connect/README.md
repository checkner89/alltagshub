# Alltagshub for Android

All of Alltagshub on your phone or tablet. Connect it once with your Home Assistant, then everything happens in the app.

# Android 0.90.0

Test build, not published in the Play Store. The version follows the Home Assistant integration.

## What you need

- Android 8 or newer with a current Android System WebView.
- Home Assistant with Alltagshub 0.90.0 or newer, reachable at an https address with a certificate that Android trusts. Addresses with http:// and self-signed certificates are not accepted.

## What it does

- **Connect once:** enter the address of your Home Assistant and sign in there. Your permissions in Alltagshub apply.
- **All of Alltagshub:** every area with its own navigation, including camera, file upload and downloads. Nothing in the app leads to the interface of Home Assistant.
- **Without a connection:** today's tasks and meals as last seen, and the shopping list to add and tick off items. Waiting changes are sent once and never overwrite what someone else changed. Alltagshub returns by itself.
- **App settings** in the menu of Alltagshub: start area, daily overview, shortcuts, tools and sign out.
- **Daily overview:** one notification a day, off at first.
- **Widgets** for the day and for quick access, sharing notes to the shopping list and a barcode scanner.
- **Tools on this device** without an account: text drafts, a local shopping draft, password protected backups and simple reminders.

## What it does not do

There is no push from a server. The app updates while it is open, about once an hour for the widget, and for the daily overview. Android decides on the exact moment. Tasks cannot be ticked off offline.

## Install a test build

1. Open the latest successful **Android connected beta checks** run in GitHub Actions and download the debug artifact.
2. Compare the app APK with `SHA256SUMS.txt`.
3. Install only the app APK, not the test APK.
4. Remove older test apps (before 0.90.0). This version has a new app ID and does not replace them. Export local drafts you want to keep first.
5. Each build is signed with a temporary test key. If Android refuses an update, remove the installed test build first.

Artifacts expire after a while. Please report problems with the beta feedback form and never post addresses, credentials or household data.

## Privacy and security

- The app talks to your Home Assistant only, always over TLS. It has no analytics and no server of its own.
- Sign-in uses the official Home Assistant flow with PKCE. The password stays on the page of your Home Assistant, which has no connection into the app.
- The session and the copy of your day are encrypted with a key in the Android Keystore and kept out of backups. The short-lived access token is never stored.
- Signing out revokes the session in Home Assistant and removes both.
- Only Alltagshub's own start page on your server can talk to the app. It holds no data and runs only its own scripts. Other pages of the server, the interface of Home Assistant included, do not open in the app. Links to other sites open in the browser.
- Camera images for barcodes are read on the device and not saved. A product name is looked up only when you ask for it, by your Home Assistant.
- Notifications hide their content on the lock screen.

## Build

JDK 17, Android SDK 36 and Gradle 8.11.1:

```sh
gradle -p android-connect testDebugUnitTest assembleDebug assembleDebugAndroidTest
gradle -p android-connect connectedDebugAndroidTest
```

The second command needs a connected test device or emulator. The tests bring their own made-up household.

A release build is signed only if `ALLTAGSHUB_KEYSTORE`, `ALLTAGSHUB_KEYSTORE_PASSWORD`, `ALLTAGSHUB_KEY_ALIAS` and `ALLTAGSHUB_KEY_PASSWORD` are set. Never add a key to the repository.
