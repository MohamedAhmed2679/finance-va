# Google Play submission notes

Text to paste into Play Console. Check each answer against the released build before submitting.
Nothing here is a promise of approval.

## Release builds and installing on your own phone

**Why a downloaded APK won't install.** Google Play Protect blocks any app that is installed from a
browser, chat app or file manager and asks for SMS permissions (READ_SMS, RECEIVE_SMS). This is an
anti-fraud rule, so an appeal doesn't lift it for sideloaded files. Debug builds also carry a
throwaway signature that changes with every CI run, so one can't update another. Test through
Play's **Internal testing** track instead (or `adb install` from a computer).

**One-time setup: the upload key.** Create this on your own computer; it never goes into git.
```
keytool -genkeypair -v -keystore zaylo-upload.jks -alias zaylo-upload -keyalg RSA -keysize 4096 -validity 10000
```
Keep the file and both passwords in a password manager: losing them means asking Google to reset
the upload key. Then add four repository secrets (GitHub → Settings → Secrets and variables → Actions):

| Secret | Value |
| --- | --- |
| `ZAYLO_UPLOAD_KEYSTORE_BASE64` | the .jks file as base64 (`base64 -w0 zaylo-upload.jks`, or on Windows `[Convert]::ToBase64String([IO.File]::ReadAllBytes("zaylo-upload.jks"))`) |
| `ZAYLO_KEYSTORE_PASSWORD` | the keystore password |
| `ZAYLO_KEY_ALIAS` | `zaylo-upload` |
| `ZAYLO_KEY_PASSWORD` | the key password |

With the secrets in place, every build on main produces a signed `Zaylo-android.apk` (public
test-build release) and a signed `Zaylo-android.aab` (the private `play-bundle` artifact of that
workflow run). versionCode is 1000 + the run number, so each upload is higher than the last.
For a local release build, put the same four values in `android/keystore.properties`
(`storeFile`, `storePassword`, `keyAlias`, `keyPassword`); that file is git-ignored.

**First upload.** Play Console → Create app → Test and release → Internal testing → Create release.
Accept Play App Signing (Google holds the app signing key; yours is only the upload key) and upload
the .aab. Add your Google account as a tester, open the opt-in link on the phone, and install from
Play. Earlier sideloaded test builds were com.financeva.app; the Play app is com.zaylo.cc, so uninstall the old one to avoid two Zaylo icons.

## Permissions declaration: SMS (READ_SMS, RECEIVE_SMS)

**Core functionality category:** SMS-based money management (budgeting and expense tracking from
financial transaction SMS).

**Why the app needs it (for the form):**
Zaylo is a personal expense tracker. AutoTrack, an optional feature that is off until the user sets
it up, reads incoming SMS from banks and mobile wallets on the device and turns transaction alerts
(purchases, withdrawals, deposits, bill payments) into draft expense or income records for the user
to review. Without SMS access the user must retype every alert by hand.

**How the access is limited:**
- Requested only when the user turns AutoTrack on, after an in-app disclosure screen that states
  what is read and why. The rest of the app works if the user declines.
- Android checks the sender first. Only bodies from eligible or user-selected senders are
  inspected for automatic capture or a user-requested history import. On-device filtering
  discards recognised verification texts before they can be queued or handed to AutoTrack.
- Other eligible incoming alerts can wait in an encrypted, app-private on-device queue until
  processed. History import is separately initiated and does not use the incoming queue.
  A synced draft contains transaction fields and a short masked excerpt. Optional AI reading
  of an eligible unrecognised alert requires separate consent and masks sensitive identifiers.
- SMS data is not used for advertising, is not sold, and is not shared with third parties other
  than the AI provider under the optional consent above.
- The user can turn AutoTrack off in Settings at any time, which stops all reading.

**Instructions for review (paste into the form, 476 of 500 characters):**
```
Sign in with the App access account. On Home tap Set up AutoTrack (or Transactions > AutoTrack). Step 1: in 'Not listed?' type the phone number you will text from, e.g. +1 650 555 0100, tap Next. Step 2: Ask me first, Next. Step 3: read the disclosure, tap Turn on AutoTrack, Allow SMS. From that number text: Purchase of USD 25.00 at Starbucks with card ending 1234. It shows in AutoTrack > Needs Review as a USD 25 Starbucks expense; tap Review & confirm. Video: link below.
```
Google’s stated finding on Dec 16, 2026 was “Unable to verify core functionality.”
One reproducibility issue in build 1048 (1.6.48) was that it ignored ordinary phone numbers,
even ones entered by the reviewer. The replacement allows a reviewer-selected number while
still skipping unselected numbers. Record and verify the instructions against the exact signed bundle.

**Demo video (unlisted YouTube link in the form's video field), about 90 seconds, one take on a real phone:**
1. 0:00 Open Zaylo, signed in to the review account. Home shows the "Log spending from your bank texts" card.
2. 0:10 Tap Set up AutoTrack. Step 1: pick CIB, then type the second phone's number under "Not listed?". Next.
3. 0:25 Step 2: Ask me first. Next.
4. 0:30 Step 3: pause on the three disclosure lines, tap Turn on AutoTrack, Android's SMS prompt, Allow.
5. 0:45 From a second phone, text "Purchase of USD 25.00 at Starbucks with card ending 1234."
6. 0:55 The draft appears in AutoTrack → Needs Review. Tap Review & confirm, then Confirm; it shows under Expenses.
7. 1:10 Text "Your verification code is 482913" from the same phone. No new item should appear.
   This checks the visible result only; validate queue and history behavior separately.
8. 1:20 Settings → AutoTrack → Turn off.
Use the screen recorder with touches shown; no real bank messages or numbers on screen.

### Production preflight (do not submit build 1048 again)

1. Run the Android build for this exact revision with the existing Play upload key. Keep
   the matching AAB and R8 mapping. The version code must exceed the highest code already
   uploaded, not just 1048. Check package, signer and version against Play Console.
2. On an internal test build using two phones and a review account, grant AutoTrack but
   leave optional AI off. With Zaylo stopped in the background (not Android Force stop),
   send a synthetic purchase and code from the added sender, and a purchase from an
   unselected sender. Only the eligible purchase should be pending. With the app open,
   confirm the purchase once. Repeat via the separately permitted history import; the code
   must not cross the native bridge. Exercise denial, pause/off, and a multipart code.
3. Inspect the **new** bundle in Play’s App bundle explorer. Check the DEX optimization,
   shrinking and obfuscation percentages (Play’s applicable threshold is 25%) rather than
   assuming that enabling R8 clears the 2% result for 1048. Keep the corresponding mapping
   with the release and check crash deobfuscation.
4. Smoke-test the minified build on Android 14 and 15/16, with gesture and three-button
   navigation, a cutout/landscape, and keyboard open. Check sign-in, AutoTrack setup,
   review/confirm, dialogs and bottom actions for obscured controls or bridge failures.
5. Replace the old AAB in both intended drafts (or save the Open testing draft for later).
   Confirm App access, SMS declaration, Data safety, privacy and account-deletion links
   against the signed build, and review country/region changes independently. The Android
   wrapper loads https://zaylo.cc; verify it opens the real app, and verify /privacy and
   /delete-account return the intended public pages while signed out. A parking page or
   404 blocks the release even if the Android artifact builds. The
   screenshots show Managed publishing off and a full Production rollout queued; don’t
   send that group of changes until you want it eligible to go live on approval.

**Risk:** Google reviews this declaration by hand and can refuse it. If it is refused, the fallback
is a build without the two permissions; paste, share-to-Zaylo and forwarding keep working.

## Store listing: make AutoTrack visible

Google checks that the SMS feature is promoted in the listing. Suggested changes:
- **Short description (79/80):** `Log spending from bank SMS, track bills and budgets, alone or with your family.`
- **Full description:** move the AutoTrack bullet to the first line under the opening paragraph.
- **Screenshots:** add one of AutoTrack → Needs Review with a confirmed bank alert as screenshot 2.

## Data safety form

| Data type | Collected | Shared | Purpose | Optional |
| --- | --- | --- | --- | --- |
| Name, email address, phone number | Yes | No | Account management, app functionality | Required (one of email or phone) |
| User IDs | Yes | No | App functionality | Required |
| Financial info: purchase history, other financial info (expenses, income, bills, savings the user enters) | Yes | Yes, with the AI provider (Google, Gemini API), only if the user allows AI features | App functionality | AI sharing is optional |
| SMS messages (bank and wallet alerts only) | Yes | Only under the optional AI reading consent | App functionality | Optional |
| Photos (receipts, price tags, chat attachments) | Yes | Receipts and price tags with the AI provider when the user submits them for reading | App functionality | Optional |
| Voice recordings (voice notes for adding an expense) | Yes | With the AI provider when submitted | App functionality | Optional |
| Messages in the app (workspace chat, support requests) | Yes | No | App functionality, customer support | Optional |
| App diagnostics (device, app version, sent with a support request) | Yes | No | Customer support | Optional, shown before sending |

- Data is encrypted in transit: **Yes**.
- Users can request that data is deleted: **Yes**. URL: https://zaylo.cc/delete-account
- Advertising or tracking: **None**. The app has no advertising or analytics SDK.

## Other declarations

- **Financial features:** personal budgeting and expense tracking only. No loans, no money
  transfer, no payments, no investment, no crypto.
- **AI-generated content:** the assistant's answers can be reported from each answer (flag icon).
  Reports reach the Zaylo team.
- **Privacy policy URL:** https://zaylo.cc/privacy
- **Target API level:** 36.
- **Exact alarms:** not requested (removed from the manifest); reminders use ordinary alarms.
- **Backups:** Android backup is off for the app; account data lives in the user's Zaylo account.
- **Content rating:** complete the questionnaire; the app has user-to-user chat inside invited
  workspaces only (no public content).

## Reviewer access

Create a review account in the released app (do not reuse a real account), add sample records,
and enter its sign-in details in Play Console → App access. Use email and password (not Google
sign-in) and leave two-step verification off on that account, or the reviewer can't get in. Add these steps:
1. Sign in. Home shows the current cycle.
2. Help (More → Help on phones): guides, Contact support, Report a security concern.
3. Help → Zaylo AI Assistant: ask a question; the permission screen appears first.
4. Settings → AutoTrack: disclosure screen, then the SMS permission.
5. Settings → Security & Privacy → Delete account.
