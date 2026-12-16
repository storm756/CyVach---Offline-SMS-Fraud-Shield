# Privacy

CyVach is a research and teaching prototype. This page describes what the code in this repository actually does, including the places where data can leave the phone. Last checked against the source on 16 December 2026.

## Short version

- **The text of your SMS messages is not sent anywhere by this app.** Classification runs on the phone. The app has no server, no accounts, no analytics code of its own and makes no HTTP requests with message content.
- **The app is not fully network-free.** It holds the `INTERNET` permission for Google ML Kit (see below).
- **The Voice Scanner is different.** It uses your phone's speech recogniser, which may send your audio to Google or another provider. Do not dictate anything you want to keep on the device.

## What the app reads

| Data | Permission | Why | Where it goes |
|---|---|---|---|
| SMS inbox (latest 500 messages) | `READ_SMS` | To label messages | Processed in memory on the phone |
| Incoming SMS while the app is open | `RECEIVE_SMS` | To label new messages | Processed in memory on the phone |
| Microphone | `RECORD_AUDIO` | Voice Scanner only, asked for when you tap the mic | Handed to the system speech recogniser |
| Shared storage (Android 12L and older) | `WRITE_EXTERNAL_STORAGE`, `READ_EXTERNAL_STORAGE` | CSV export | A file on your phone |

The manifest also declares `RECEIVE_MMS` and `READ_PHONE_STATE`. No feature in the current app uses them.

## What can leave the phone

1. **ML Kit model downloads.** Language identification and translation run on the device, but translation models are downloaded from Google on first use (the app pre-fetches Hindi, Marathi and Telugu when it starts). The request is for a language model; it does not contain message text. Google will see your IP address and that a model was requested. A request for a model for a particular language can hint that you received a message in that language.
2. **ML Kit diagnostics.** ML Kit is a closed-source Google SDK. Google states that it processes input on the device but collects device information, performance and usage metrics. See [ML Kit's data disclosure](https://developers.google.com/ml-kit/android-data-disclosure). This project cannot audit that SDK and does not disable it.
3. **Voice Scanner audio.** `@react-native-voice/voice` calls Android's `SpeechRecognizer` without requesting offline mode. On most phones this is Google's recogniser and it may process audio online, under that provider's privacy policy. Only the resulting text is classified locally.
4. **Links you tap.** "Visit Cybercrime.gov.in" opens that website in your browser.
5. **Files you share.** CSV exports stay on the phone until you move or share them.

## What is stored on the phone

- A label and confidence score per message ID, in the app's private storage (AsyncStorage). Message text is not stored there. Entries expire after 14 days, checked when they are next read.
- A copy of the model and vocabulary in the app's cache.
- **CSV exports**, only if you choose Export. They are written to the public Downloads folder, where other apps with storage access may read them. Redaction of numbers, names and amounts is pattern-based and **will miss things**. Treat an export as containing your messages.
- **Device log.** The classifier currently writes the first 50 characters of each classified message (after any translation) to Android's system log. Ordinary apps cannot read it, but anyone with USB debugging access or a bug report from the phone can. This is a known issue.

Android backup is disabled for the app (`allowBackup="false"`). Uninstalling removes the app's private storage and cache; CSV exports remain until you delete them.

## How to check this yourself

- App code: `App.tsx` and `src/`. There is no `fetch`, `XMLHttpRequest` or WebSocket use in it.
- ML Kit calls: `src/ml/TranslationService.ts`.
- Speech recognition: `src/components/VoiceScanner.tsx`.
- For a strict test, deny the app network access with a firewall or use airplane mode. SMS classification of English messages keeps working; translation needs models that are already downloaded.
