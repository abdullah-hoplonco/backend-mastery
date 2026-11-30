# Android package (Trusted Web Activity)

The Android app is a Trusted Web Activity (TWA). It opens the deployed PWA in a full-screen Chrome surface without browser UI. The content and the engine come from the web deployment, so **a web deploy updates the Android app**. You rebuild the APK/AAB only when the package metadata changes (name, icon, version for the store, signing key).

```
 Android launcher ──► TWA shell (APK/AAB) ──► https://<host>/  (Vercel)
                         │                        │
                         └── verifies ────────────┘
                     /.well-known/assetlinks.json  (SHA-256 of the signing key)
```

If the Digital Asset Links check fails, Android still opens the app, but it shows a browser address bar. That is the main symptom of a wrong `assetlinks.json`.

## 1. Prerequisites

- The PWA is deployed on HTTPS (Vercel) and passes the PWA checks: manifest, service worker, icons 192/512 and a maskable icon, offline start.
- The Vercel deployment serves `public/.well-known/assetlinks.json` with `Content-Type: application/json` (see `vercel.json`).

## 2. Generate the package with PWABuilder

1. Open https://www.pwabuilder.com and enter the production URL.
2. Select **Package for stores → Android → Generate package**.
3. Options:
   - Package ID: `app.backendmastery.twa` (it cannot change after the first store upload).
   - App name: `Backend Mastery`. Launcher name: `Backend`.
   - Version: `1.0.0`, version code: `1` (first build). `1.1.0`, version code `2` (2026-11-30, same key, signing mode "mine"). Increase the version code for each store upload.
   - Display mode: `standalone`. Fallback: `Custom Tabs`. Notifications: off.
   - Signing key: **New** for the first build. Keep the generated key for all later builds.
4. Download the ZIP. It contains:
   - `*.apk` — install on a device for testing (side-load).
   - `*.aab` — upload to Google Play.
   - `signing.keystore` and `signing-key-info.txt` — the upload key and its passwords.
   - `assetlinks.json` — the Digital Asset Links statement for this key.

> **WARNING**
> The keystore and its passwords are the identity of the app. If you lose them, you cannot publish an update under the same package ID. Store them in a password manager or a secrets vault. Never commit them to the repository (`.gitignore` blocks `*.keystore` and `*.jks`).

## 3. Publish the Digital Asset Links file

1. Copy the generated `assetlinks.json` to `public/.well-known/assetlinks.json`.
2. Commit and push. Vercel deploys it.
3. Verify: `curl -s https://<host>/.well-known/assetlinks.json` returns the JSON with your package ID and SHA-256 fingerprint.

> **CAUTION**
> When you publish on Google Play with **Play App Signing**, Google re-signs the app with its own key. Then add a second fingerprint: Play Console → Setup → App signing → "App signing key certificate" → SHA-256. Put both fingerprints in `sha256_cert_fingerprints`. Without the Play fingerprint, the store build shows the address bar.

## 4. Install the APK for testing

1. Copy the `.apk` to the phone, or run `adb install app-release-signed.apk`.
2. Allow installation from the source when Android asks.
3. Open the app. Check that no address bar shows. If one shows, check step 3.

## 5. Updates

| Change | Action |
|---|---|
| Lesson content, engine, UI | Push to `main`. Vercel deploys. The app gets it at next start (the service worker shows "A new version is available"). |
| App name, icon, colors in the Android shell | Generate a new package with the **same key** and a higher version code. |
| Signing key lost | Not recoverable for the same package ID. See the WARNING above. |
