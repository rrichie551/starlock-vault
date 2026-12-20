# Launch checklist: what you do in your own accounts

The app, tests, listing copy and images are ready. These steps happen in accounts only you can sign in to. Rough time: 2 to 3 hours the first time, then Apple and Google review (usually 1 to 3 days).

Identifiers used in the code (change them in `app.json` if you want your own):
* iOS bundle ID and Android package: `com.starlockvault.app`
* RevenueCat entitlement: `pro`

## 1. Products in the stores

**App Store Connect** (My Apps > + > New App, bundle ID `com.starlockvault.app`, name "Starlock: Private Photo Vault"):
1. Monetization > Subscriptions: create a subscription group "Starlock Pro" with two auto-renewable subscriptions:
   * `starlock_pro_weekly` (1 week, $1.99)
   * `starlock_pro_annual` (1 year, $19.99)
2. Monetization > In-App Purchases: create a **Non-Consumable** `starlock_pro_lifetime` ($39.99).
3. Fill in each product's display name and review screenshot (use `store/app-store/iphone-6.9in-1290x2796/3-add.png`).
4. Agreements, Tax and Banking: the Paid Apps agreement must be active (your US LLC and bank account go here).

**Google Play Console** (Create app, package `com.starlockvault.app`):
1. Monetize > Subscriptions: create `starlock_pro` with two base plans: `weekly` (P1W, $1.99) and `annual` (P1Y, $19.99), both auto-renewing.
2. Monetize > In-app products: create `starlock_pro_lifetime` ($39.99).
3. Payments profile: link your US LLC and bank account.
4. Play needs one uploaded build before you can create products. Upload the first build (step 3) to Internal testing, then come back.

## 2. RevenueCat

1. Create a project "Starlock" and add an App Store app and a Play Store app.
2. App Store: add the in-app purchase key (.p8) from App Store Connect > Users and Access > Integrations > In-App Purchase. Play: add the service account JSON (RevenueCat's guide walks through it).
3. Products: import the three products from each store.
4. Entitlements: create `pro` and attach all products (weekly, annual, lifetime, both stores).
5. Offerings: create `default` (mark as current) with packages **Weekly** (`$rc_weekly`), **Annual** (`$rc_annual`) and **Lifetime** (`$rc_lifetime`), each mapped to the matching product on both stores. The app reads these package types, so the names matter.
6. Copy the public SDK keys (Project settings > API keys) into a `.env` file in the app folder:
   ```
   EXPO_PUBLIC_REVENUECAT_IOS_KEY=appl_...
   EXPO_PUBLIC_REVENUECAT_ANDROID_KEY=goog_...
   ```
   For EAS cloud builds, add the same two values in expo.dev > your project > Environment variables (production), because `.env` is not uploaded.

## 3. Build with EAS (no Mac needed)

```bash
npm install
npx eas-cli@latest login            # your Expo account (free plan is enough)
npx eas-cli@latest init             # links the project; fills in extra.eas.projectId
npx eas-cli@latest build --platform all --profile production
```
EAS asks to create the iOS certificate and provisioning profile using your Apple developer login, and to generate an Android upload key. Let it manage both. The free Expo plan includes a monthly allowance of builds; queue times are longer than on paid plans.

## 4. Test on real phones before submitting

```bash
npx eas-cli@latest build --profile preview --platform android   # installable APK
npx eas-cli@latest build --profile production --platform ios     # then add yourself in TestFlight
```
Run through this on at least one iPhone and one Android phone:
- [ ] Create a vault, add 3 photos, a video (Pro) and a note. Lock and reopen.
- [ ] Draw a different pattern: an empty vault opens. Your first pattern still shows your items.
- [ ] Buy each plan with a sandbox/test account, then Restore Purchases on a fresh install.
- [ ] Face ID / fingerprint unlock on, lock, reopen with biometrics.
- [ ] Export a backup, erase the vault, restore the backup.
- [ ] Switch apps: the app switcher shows the Starlock logo, not your photos. Screenshots are blocked on Android.
- [ ] iOS: after importing, "Remove from Photos" deletes the originals.

## 5. Store listings

Paste from `docs/STORE_LISTING.md`, upload the images from `/store`, and set the privacy answers listed there. Host the landing page first (`/site`, see step 6) because both stores need a live privacy policy URL.

**Apple export compliance:** `app.json` sets `ITSAppUsesNonExemptEncryption` to false, so App Store Connect won't ask on each build. That reflects the common reading for apps that use standard encryption only to protect the user's own data; confirm it fits your situation, because the declaration is yours.

## 6. Landing page and guides

`/site` is a plain static site (no build step). Free hosting options: Cloudflare Pages, Netlify or Vercel (drag and drop the folder, or connect the repo). A custom domain costs about $10 a year and is worth it for SEO; until then the free `*.pages.dev` address works. Replace `starlockvault.com` in `site/`, `src/config/links.ts` and the listing copy with your real domain, and set the support email in `src/config/links.ts`.

Then add the site to Google Search Console and submit `sitemap.xml`.

## 7. Submit

* Apple: App Store Connect > the 1.0 version > select the build > Add for Review. Attach the three in-app products to this version.
* Google: Production (or if your Play account is a personal account created after November 2023, Google first requires a closed test with 12 testers for 14 days; organization accounts like an LLC skip this) > Create release > upload the .aab > Review > Start rollout.

Or from the command line once listings are filled in: `npx eas-cli@latest submit --platform all`.
