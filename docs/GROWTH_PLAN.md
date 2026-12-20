# Growth and conversion plan (zero ad spend)

Starlock copies the playbook of the vault app in Starter Story video 19 ("I built an app that makes $2K PER DAY"): native app, no backend, lifetime-heavy pricing, and growth from web guides instead of App Store search. Figures from the videos are the founders' own claims.

## What the source video says worked

* **Don't fight old apps in App Store search.** Vault apps there are 15 years old with millions of downloads. The founder went after the same searches on Google instead, where the incumbents don't bother.
* **One high-quality guide a day, written by an AI routine.** Every morning it reads Google Search Console, finds searches where the site shows up but gets no clicks (for example 16,000 impressions, ranked 50th), writes one guide for that search, and adds internal links from pages that already get traffic. Google picks a new guide up in 3 to 4 days.
* **Calls to action where readers stop reading.** The guides put the download button where people usually drop off. He reports about 10% of web visitors downloading, and the web became most of his traffic.
* **Pricing: $1.99 a week, $19.99 a year, $39.99 lifetime.** About 60% of purchases and over 80% of revenue were lifetime.
* **People pay late.** Day-1 conversion was 5.47%; it peaked around day 35 to 60, once the vault held things people cared about. So a hard day-1 paywall is the wrong tool here.
* **Costs near zero.** No ads, PostHog free tier, Claude doing the writing.

## What other videos add, at no cost

* **A free web tool that leads into the app** (PepIQ, video 11: about 70% of revenue from Google, through articles plus a free calculator). Starlock's version is the free "remove location from a photo" tool in `/site/tools/`. It runs in the browser and ends with the download button.
* **TikTok and Reels slideshows, 2 to 3 a day, from a few accounts** (Stacker, video 7). Faceless, cheap to make. Scripts are in `marketing/short-video-scripts.md`.
* **Reply-to-comment videos** (Go Tall): answer real questions in the comments with a new video each.
* **Creators paid only from revenue** (CalBuddy gave two influencers 50% revenue shares). No upfront money. Terms and the outreach message are in `marketing/creator-outreach.md`.

## Where I'd go further

1. **Launch in places where "privacy" and "encryption design" get attention:** Show HN with the crypto design write-up, r/privacy-adjacent subreddits that allow self-promotion days, Product Hunt. Drafts in `marketing/launch-posts.md`.
2. **Android first-class.** Starlock needs no photo-library permission on Android (it uses the system photo picker), which is rare in this category and worth saying in the listing and in posts. One app in the videos (Levla) made 70-80% of its revenue on Android.
3. **US web checkout later.** In the US App Store, apps may now link to their own web checkout. RevenueCat Web Billing with your Stripe account can sell the lifetime plan on the website and unlock it in the app. Worth adding once there's traffic; check Apple's current rules before you turn it on.
4. **Localize the listing and the top 10 guides** into Spanish, Portuguese and German once English guides rank. Each store language is a separate set of search results.

## Conversion: what's already in the app

| Moment | What happens | Why |
|---|---|---|
| First items added | After the 3rd item, one soft paywall (closeable) | Ask after they've used it, not on day 1 |
| 40 of 50 free items | A banner: "10 free spaces left" | The limit hits when the vault matters, around the day 35-60 window |
| Adds a video or file | Paywall for that feature, with a matching headline | Intent is highest at the tap |
| Paywall | Lifetime pre-selected, labelled "Best value", plus yearly and weekly | Matches the 60%+ lifetime split in the video |
| Engaged users (5+ opens, 5+ items) | One App Store / Play rating prompt | Ratings help store ranking for free |

Tests to run once you have about 1,000 installs (RevenueCat Experiments or a new offering): a 3-day free trial on yearly; lifetime at $29.99 vs $39.99; the soft paywall after 3 items vs after 10.

## The first 30 days

**Days 1-3 (before approval):** host `/site`, add it to Google Search Console, submit the sitemap. Create the TikTok, Instagram and YouTube accounts. Post the "building it" thread on X.

**Week 1 (launch):** publish the 10 guides already written (2 a day, not all at once). Product Hunt on a Tuesday, Show HN the next day. Post 2 slideshows a day.

**Weeks 2-4:** turn on the daily guide routine (`marketing/seo-routine.md`). Message 10 creators a week from `marketing/creator-outreach.md`. Reply to every comment, and turn the best questions into videos.

**Weekly numbers to watch (all free):** Search Console clicks and impressions, App Store Connect and Play Console installs by source, RevenueCat trial and purchase counts, and conversion by day since install.

## What I did not do

Nothing was posted, sent or paid for. Every post, message and outreach above is a draft for you to send.
