# Security

CyVach is a prototype. It has not been security audited and should not be your only defence against fraud.

## Reporting a vulnerability

Use GitHub's private reporting: **Security → Report a vulnerability** on this repository. If that option is not available, open an issue that says only that you have a security report and ask for a private channel.

Never attach real SMS messages, OTPs, phone numbers or bank details to a report.

This is a student and faculty project maintained on a best-effort basis. There is no bug bounty and no guaranteed response time.

## Known issues

- The SMS broadcast receiver is exported without requiring `android.permission.BROADCAST_SMS`, so another app on the phone may be able to inject fake "incoming" messages into the CyVach list.
- Sender rules trust the header: any sender ID ending in `-G` is labelled safe and `-P` is labelled promotional, whatever the message says.
- If inference fails, the message is labelled `HAM` (safe) at 50% instead of "unknown".
- The first 50 characters of classified messages are written to the Android system log.
- CSV export redaction is pattern-based and incomplete, and the file is written to the public Downloads folder.
- Release APKs built from this repository are signed with the public React Native debug key. A matching signature proves nothing about who built an APK; only install builds from a source you trust.
- `npm audit` reports vulnerabilities in the React Native 0.74 toolchain dependencies; they have not been upgraded.

## Supported versions

Only the latest commit on `main`.
