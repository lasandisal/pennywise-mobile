# Pennywise Mobile — Known Limitations

This is an internal preview build (`versionCode 8`), not a Play Store or App Store release. It is meant for testing the journal on a real Android phone.

## Android

- **Install source:** The APK is sideloaded. Android may ask you to allow installing unknown apps for your browser or file manager. Only install the APK from the official link in the README.
- **Home-screen widget:** The quick-add widget is Android-only. It is a 2×2 widget and works best on Android 8+ launchers. If the launcher's widget picker will not place it, use **Settings → Quick-add widget → Add the quick-add widget** to open the system pin prompt.
- **Widget tap:** The widget opens a blank entry after sign-in and after the ledger is unlocked. It cannot prefill an amount, category, or note.
- **App lock:** Biometric and device-passcode unlock depend on the phone's hardware and enrolled credentials. If the phone has no secure lock screen, the ledger lock cannot be enabled.
- **Notifications:** Evening reminders and envelope alerts are local notifications, not push notifications. Battery optimisation, Do Not Disturb, or a restricted notification channel can delay or hide them. If Pennywise cannot create its own notification channel, Android's default channel is used.
- **Receipt scanning and voice entry:** These call the Pennywise backend and need a network connection. Camera, photo-library, microphone, and speech-recognition permissions must be granted. Results are drafts and are not saved until you review them.
- **Offline data:** Entries can be created, edited, and archived offline, but queued writes sync only when the same account reconnects. Signing out with pending writes can discard device-only changes after confirmation.
- **Updates:** This project does not use EAS Update in the current setup. A new APK is required to receive JavaScript changes; reinstalling over the existing app keeps local data when the same signing key is used.
- **Build size:** The preview APK is large because it contains native modules, fonts, and development/runtime assets. It is not size-optimised for production distribution.

## iOS

- **No iOS build in this release:** The download is an Android APK and cannot be installed on an iPhone or iPad.
- **Widget:** The current home-screen widget implementation is Android-only. No iOS widget or Live Activity is included.
- **App lock:** The code uses Expo Local Authentication, but iOS Face ID / Touch ID behaviour has not been verified in a shipped iOS build.
- **Notifications, camera, microphone, and speech:** These require an iOS native build, permission prompts, and platform testing that are not part of this preview.
- **Store distribution:** There is no TestFlight or App Store build configured for this release.

## Web and other platforms

- **Web preview:** The Expo web export is useful for layout and flow checks, but it does not provide the Android home-screen widget, native ledger lock, local notifications, receipt camera, or native speech recognition.
- **Desktop:** There is no native desktop app. The web build is the only desktop-oriented target.
- **Backend dependency:** Sign-in, cloud sync, receipt parsing, and voice parsing depend on the separate Pennywise API. If the API is unavailable, those features are unavailable; cached ledger pages and queued writes may still work.
- **Currency conversion:** Display conversions use the app's local reference rates. They are not live bank rates and do not rewrite the original transaction amounts.
- **Monthly letter and envelopes:** These are calculated on the phone from cached month data. They are not financial advice and do not include data that has not been synced or cached on the device.
- **No automated test suite:** Verification is currently TypeScript type-checking, linting, and Expo exports rather than automated end-to-end tests.

## Data and safety

- Pennywise is a personal ledger, not a bank or payment service. It does not move money, connect to bank accounts, or provide investment advice.
- Local data can be removed by uninstalling the app, clearing app storage, or signing out. Keep your own backups if the data matters.
- Never enter real banking passwords, card numbers, or other secrets into notes, receipts, or voice entries.

## Quick checks after installing

1. Sign in and add a test entry.
2. Lock and unlock the ledger from **Settings**.
3. Add the quick-add widget from **Settings** and tap it.
4. Create an evening reminder and tap the notification after locking the ledger.
5. If anything fails, include the Android version, phone model, and a screenshot with the report.
