# CyVach v0.1.0 (prototype)

_Draft. To be used when the maintainers decide to publish a release._

First public prototype of CyVach, an offline SMS scam-detection aid for Android, from the Department of Cybersecurity, SAKEC, and the SAKEC CyberPeace Centre of Excellence.

## What's in it

- On-device labelling of SMS as Scam, Caution, Promo or Ham (DistilBERT, int8, ONNX Runtime)
- On-device translation of non-English messages before classification (Google ML Kit)
- Voice Scan in English, Hindi, Marathi and Gujarati
- Label guide in four languages, CSV export with basic redaction, links to 1930 and cybercrime.gov.in

## Install

Download `app-release.apk` below and open it on a phone with Android 7.0 or newer. Full steps, including "Allow restricted settings" on Android 13+, are in the README.

## Please read first

- This is a research and teaching prototype. It makes mistakes, and a "safe" label is not a guarantee.
- The APK is signed with a debug key.
- SMS text is classified on the phone. ML Kit contacts Google for translation models and diagnostics, and Voice Scan may send audio to your phone's speech provider. See PRIVACY.md.
- Known security issues are listed in SECURITY.md.
