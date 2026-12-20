title: Why every pattern opens a vault: plausible deniability on your phone, explained
description: Starlock has no wrong pattern. Each pattern opens its own encrypted vault, so nothing shows how many vaults exist. Here's how that works and its limits.
---
In Starlock there's no "wrong pattern". Any pattern you draw opens a vault, and each pattern opens a different one. Because every vault looks the same on disk, nothing on your phone shows how many vaults exist, which one is "real", or how much is in each. That idea is called plausible deniability.

## How it works

1. When you draw a pattern, Starlock turns it into a key, mixing in a secret stored in your phone's secure hardware.
2. That key decides which vault opens. A new pattern makes a new, empty vault.
3. All files are stored as encrypted blobs with random names in one folder. Each vault's list of items is padded so its size doesn't reveal how many items it holds.

So if someone makes you open the app, you can open a vault and nothing indicates that others exist.

[cta]

## What it doesn't do

It's important to be honest about limits:

* **Total storage is visible.** Someone with your phone could see the app uses space. It can't show how that space splits between vaults.
* **Patterns are shorter than passwords.** A pattern is easy to remember but has fewer combinations than a long password. Starlock slows guessing down and ties keys to your phone's hardware, but use a long pattern with turns for anything sensitive.
* **No recovery.** If you forget a pattern, that vault can't be opened by anyone, including us. Use encrypted backups.

## Tips

* Use a long pattern for your main vault, with direction changes rather than straight lines.
* Keep a small, ordinary vault under a second pattern.
* Turn on auto-lock so the vault closes when you leave the app.
