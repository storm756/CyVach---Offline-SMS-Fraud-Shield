# CyVach: Offline SMS Fraud Shield

An open-source **prototype** of a scam-detection aid for Android, from the Department of Cybersecurity, SAKEC, and the SAKEC CyberPeace Centre of Excellence.

CyVach reads the SMS messages on your phone and labels each one using a small AI model that runs on the phone itself. It is meant for research, teaching and awareness. It is not a finished security product and it is not on the Play Store.

## What it does

- Labels your latest 500 SMS messages, and new ones that arrive while the app is open, as **SCAM**, **CAUTION**, **PROMO** or **HAM** (ordinary), with a confidence score.
- Translates non-English messages on the device before classifying them (Google ML Kit).
- **Voice Scan:** dictate a message in English, Hindi, Marathi or Gujarati and get the same check. This uses your phone's speech recogniser, which may work online.
- Explains the four labels in English, Hindi, Marathi and Gujarati.
- Exports labelled messages to a CSV file with basic redaction.
- Links to the National Cybercrime Helpline (**1930**) and [cybercrime.gov.in](https://cybercrime.gov.in).

## Screenshots

| Inbox | Voice Scan | Menu |
|:---:|:---:|:---:|
| _screenshot to be added_ | _screenshot to be added_ | _screenshot to be added_ |

## Install the APK

You need an Android phone running Android 7.0 or newer.

1. Get the APK: from this repository's **Releases** page once a release is published, or from the **Actions** tab (open the latest "Build APK" run and download the `CyVach-apk` artifact; GitHub asks you to sign in), or [build it yourself](#build-it-yourself).
2. Open the APK on the phone. Android will ask you to allow installs from that app (your browser or file manager). Allow it for this install.
3. Play Protect may warn you, because the APK is not from the Play Store, is signed with a debug key and reads SMS. Only continue if you got the APK from a source you trust.
4. Open the app (it currently installs under the name **SMSReaderApp**) and tap **Grant Permissions** to allow SMS access.
5. On Android 13 and newer, SMS access for sideloaded apps may be greyed out. Go to **Settings → Apps → the app → ⋮ → Allow restricted settings**, then grant the permission again.

The first launch takes longer while the 66 MB model is copied into place. Connect to the internet once if you want non-English messages translated.

## How detection works

1. **Read.** The message comes from the Android SMS inbox or the incoming-SMS broadcast.
2. **Translate if needed.** ML Kit identifies the language on the device. Non-English text is translated to English on the device, if the language model has been downloaded.
3. **Tokenise.** The text is lower-cased, split into WordPiece tokens and cut to 128 tokens (`src/ml/scamDetector.ts`).
4. **Classify.** A DistilBERT model fine-tuned for four classes, int8-quantised (~66 MB), runs locally with ONNX Runtime. The highest softmax score becomes the label and the confidence.
5. **Apply rules.** For SMS, three hand-written rules can override the model (`getFinalClassification` in `src/components/SMSReader.tsx`):
   - a personal Indian mobile number sending text that contains words such as `otp`, `kyc`, `blocked`, `verify` or `refund` → **SCAM**
   - a sender ID ending in `-P` → **PROMO**
   - a sender ID ending in `-G` → **HAM**

   A label set by a rule shows 100% confidence; that is not a model score. Voice Scan does not apply these rules.

## Limitations

- **It will be wrong, in both directions.** A HAM label does not mean a message is safe. Never share an OTP, PIN or password because an app called a message safe.
- No accuracy figures are published for this model on a held-out test set, and the fine-tuning data is not fully documented. Do not quote it as validated.
- The model is English-only. Other languages depend on machine translation, and romanised text (Hinglish) is often misread.
- The rules are crude: keywords match inside other words (`pan` matches "company"), and the `-G` / `-P` rules trust the sender ID without reading the message.
- If the model fails to run, the message is shown as HAM at 50%.
- It only labels messages. It does not block them, inspect links, or check calls.
- New messages are picked up only while the app is running.
- Android only. The `ios/` folder is unused React Native scaffolding.

See [SECURITY.md](SECURITY.md) for known security issues.

## Privacy

**The text of your SMS messages does not leave your phone through this app.** Classification is local and there is no CyVach server.

Three qualifications: ML Kit downloads translation models from Google and collects its own usage diagnostics; Voice Scan hands your audio to the phone's speech recogniser, which may be online; and a short prefix of each classified message is written to the phone's system log. Details are in [PRIVACY.md](PRIVACY.md).

## Build it yourself

You need:

- Node.js 18 or newer
- JDK 17, with `JAVA_HOME` pointing at it
- Android SDK with platform 34, build-tools 34.0.0, NDK 26.1.10909125 and CMake 3.22.1, with `ANDROID_HOME` pointing at it

```bash
git clone https://github.com/storm756/CyVach---Offline-SMS-Fraud-Shield.git CyVach
cd CyVach
npm ci
cd android
./gradlew assembleRelease     # Windows: .\gradlew.bat assembleRelease
```

The APK is written to `android/app/build/outputs/apk/release/app-release.apk`. It is signed with the debug key in the repository, which is fine for trying the prototype and not suitable for store distribution.

On Windows, clone into a short path such as `D:\CyVach` to avoid path-length errors in the native build.

GitHub Actions builds the same APK on every pull request and push to `main`: see [`.github/workflows/build-apk.yml`](.github/workflows/build-apk.yml).

For development with live reload, run `npm start` in one terminal and `npm run android` in another.

## Built with

React Native 0.74, ONNX Runtime Mobile, DistilBERT, Google ML Kit, `@react-native-voice/voice`.

## Credits

Developed at the Department of Cybersecurity, Shah and Anchor Kutchhi Engineering College (SAKEC), with the SAKEC CyberPeace Centre of Excellence. Mentorship: Dr. Nilakshi Jain, Maj. Vineet Kumar, Ms. Vishakha Shinde.

## Licence

See [LICENSE](LICENSE) for the project's own code and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for libraries, the model, Google ML Kit (which is not open source) and the institutional logos (which are not covered).
