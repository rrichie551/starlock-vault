# Launch posts (drafts, nothing has been posted)

Check each community's self-promotion rules on the day. Post from your own accounts.

## Product Hunt

**Name:** Starlock · **Tagline (60):** Draw a pattern, open a vault. Every pattern is its own.

**Description:** Starlock is a private photo and file vault for iPhone and Android. You open it by drawing a pattern, and every pattern opens its own vault, so there's no "wrong password" screen and nothing shows how many vaults exist. Files are encrypted on the phone with XChaCha20-Poly1305; there's no account, no cloud and no server. Free for photos and notes, with a one-time lifetime unlock for videos, files, Face ID and encrypted backups.

**First comment (maker):**
Hi everyone. I wanted a place on my phone for the stuff that shouldn't be in my camera roll: ID photos, wallet recovery words, contracts. Most vault apps ask for an account and a cloud upload, which is the opposite of what I wanted.
So Starlock has no backend at all. Your pattern plus a secret in the phone's secure hardware makes the key. Every pattern makes a different key, so every pattern opens a different vault. That's also why nobody, including me, can recover a forgotten pattern, so there's an encrypted backup option.
I'd love feedback on the onboarding and on what you'd want to store.

## Show HN

**Title:** Show HN: Starlock – a phone vault where every pattern opens a different vault

**Text:**
Starlock is an iOS/Android app (React Native/Expo) that stores photos, files and notes encrypted on the device. Design notes:

- Key: scrypt(N=2^14, r=8) over HMAC(pepper, pattern), with a random per-install salt. The pepper lives in the Keychain/Keystore (this-device-only), so copying the app's files off the phone isn't enough to brute-force patterns.
- Every pattern derives a valid key. The vault index is a blob named by HMAC(idKey, "index"); item blobs have random names. All blobs share one flat folder and look alike, and the index is padded to 4 KB steps, so the files don't show how many vaults exist or how many items each holds.
- Data: XChaCha20-Poly1305 (@noble/ciphers), 256 KB chunks, nonce = random 16 bytes || chunk counter, header plus a last-chunk flag as AAD (so truncation, reordering and appending fail).
- No server, no account, no analytics. Purchases go through RevenueCat.

Known limits I'd like eyes on: a 4x4 pattern has far less entropy than a passphrase, so the pepper and scrypt carry most of the weight against offline attacks; total storage used is visible to anyone with the files; a backup file is protected by its own password (scrypt N=2^15).

## Reddit (r/SideProject, r/iosapps, r/androidapps; check each sub's rules)

**Title:** I made a photo vault with no account and no cloud, where every pattern opens its own vault

**Body:** Short version: draw any pattern and a vault opens. A different pattern opens a different vault. Nothing is uploaded anywhere; files are encrypted on the phone. On Android it uses the system photo picker, so it never asks for access to your whole library. Free for photos and notes. Happy to answer questions about how the encryption works.

## X thread (build in public)

1/ I'm launching Starlock, a photo vault with one odd rule: there's no wrong password. Every pattern you draw opens its own vault.
2/ Why: a "wrong passcode" screen tells anyone holding your phone that something's there. With Starlock nothing shows how many vaults exist or what's in them.
3/ No backend. Your pattern + a secret in the phone's secure chip makes the key. I can't see your files, and I can't reset your pattern either.
4/ Pricing copied from a vault founder who shared his numbers on Starter Story: $1.99/week, $19.99/year, $39.99 lifetime. In his case most revenue came from lifetime.
5/ Growth plan is one useful guide a day on the website instead of fighting 15-year-old apps in App Store search. I'll share the numbers weekly.
