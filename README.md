# Starlock: private photo and file vault

Draw a pattern, open a vault. Every pattern opens its own encrypted vault on the phone. iOS and Android from one Expo (React Native) codebase, no backend.

## What's in the repo

| Path | What it is |
|---|---|
| `src/core/` | Encryption, key derivation, vault storage, plans. Pure TypeScript, fully unit-tested. |
| `src/platform/` | Phone bits: Keychain/Keystore, files, photo and file pickers. `.web.ts` files are only for previews and tests. |
| `src/screens/`, `src/components/`, `src/ui/` | The app: onboarding, lock, vault, viewer, notes, settings, paywall, backup. |
| `src/purchases/` | RevenueCat: weekly, yearly and lifetime plans, `pro` entitlement. |
| `__tests__/` | Jest unit tests (61). |
| `e2e/` | Browser tests: end-to-end run with the real crypto, layout checks on 11 screen sizes, website checks, and the scripts that make store screenshots and icons. |
| `store/` | App Store and Google Play screenshots, icon and feature graphic. |
| `site-src/` → `site/` | Landing page, 8 SEO guides, free photo-location tool, privacy policy and terms. Build with `python3 tools/build_site.py`. |
| `docs/` | `LAUNCH_CHECKLIST.md` (your steps in App Store Connect, Play Console, RevenueCat, EAS), `STORE_LISTING.md` (all listing copy), `GROWTH_PLAN.md`. |
| `marketing/` | Ready-to-use drafts: short video scripts, launch posts, creator outreach, the daily SEO guide routine. |

## Run it

```bash
npm install
cp .env.example .env          # add RevenueCat public keys (see docs/LAUNCH_CHECKLIST.md)
npx expo run:ios              # or run:android (needs Xcode / Android Studio), or build with EAS
```
Without RevenueCat keys, development builds unlock Pro locally so you can try everything; release builds show "Store unavailable" instead.

Web preview with sample data (for layout work only): `npm run export:web`, serve `dist-web/`, and open `/?demo=vault` (also `lock`, `onboarding`, `paywall`, `settings`, `note`, `viewer`, `empty`, `backup`; add `&pro=1`).

## Tests

```bash
npm run check   # TypeScript + 61 unit tests
npm run e2e     # web build, 12-step end-to-end run, 110 layout checks on 11 screen sizes
cd e2e && node site-test.mjs ../site <photo-with-gps.jpg> /tmp/siteshots   # website + location tool
```

## Security design

* **Key per pattern.** `master = scrypt(HMAC-SHA256(pepper, pattern), salt; N=2^14, r=8, p=1)`. The salt and pepper are random per install and kept in the Keychain/Keystore (this device only), so copied app files alone aren't enough to try patterns offline. `encKey` and `idKey` come from HKDF.
* **No wrong pattern.** Every pattern yields a key. A vault's index is a blob named `HMAC(idKey, "index")[0..16]`; items are blobs with random names. All blobs share one folder and look alike, and indexes are padded to 4 KB steps.
* **Encryption.** XChaCha20-Poly1305 (`@noble/ciphers`, audited), 256 KB chunks, nonce = random 16 bytes + chunk counter, header and last-chunk flag bound as associated data (tests cover tampering, truncation, reordering and appending).
* **Face ID / fingerprint.** Stores the vault's master key in the Keychain/Keystore behind biometrics (`requireAuthentication`).
* **Backups.** One `.starlock` file, encrypted with a key from the backup password (scrypt N=2^15).
* **Privacy on screen.** Screenshot/recording block while a vault is open, a cover in the app switcher, auto-lock on leaving the app. Decrypted copies for sharing or video playback go to the cache and are deleted.
* **Known limits.** A 4x4 pattern has less entropy than a long passphrase; total storage used is visible; there is no recovery for a forgotten pattern by design.

## Plans

Free: photos and notes, 50 items per vault, unlimited vaults. Pro (weekly $1.99, yearly $19.99, lifetime $39.99): unlimited items, videos, any file, Face ID, encrypted backups. Pricing follows the vault app in Starter Story video 19.
