# Reddit Distribution Research - PayShield

**Date:** 2026-04-08 **Topic:** Subreddits where PayShield (freelancer
late-payment SaaS) can post or seed value **Wedge:** Late payments + free demand
letter generator (`/tools/demand-letter`) + free late-fee calculator
(`/tools/late-fee-calculator`) **Goal:** Funnel traffic to free tools, then
waitlist (`/#waitlist`)

---

## Method

1. **Initial framework** - 27 subreddits across 4 tiers from model knowledge
2. **Web-search supplement** - added 13 more subreddits (40 total), dropped Tier
   D legal subs per direction
3. **Deep research** - 5 parallel agents × 8 subs each, scoring against 31
   fields (basics, fit, rules, activity, strategy)
4. **Live verification** - **blocked** (sandbox denied WebFetch on reddit.com);
   skipped per direction

**Confidence note:** Subscriber counts and many karma/automod fields are
`[uncertain]` because Reddit removed public sub counts in 2025 and live fetches
were blocked. Rule directionality is reliable (sourced from secondary
subreddit-marketing trackers + Reddit's `/about/rules.json` for Batches 4–5).
Operational specifics (exact karma gates, automod keywords, weekly thread days)
need a 1-hour manual verification pass before posting.

---

## Final priority ranking

### 🟢 Top tier (priority 7–9) - post here first

| Sub                       | Score | Best format                            | Why                                                          |
| ------------------------- | ----- | -------------------------------------- | ------------------------------------------------------------ |
| **r/Invoicing**           | 9     | Modmail → tool drop                    | Niche, on-topic, low strictness                              |
| **r/freelance**           | 8     | Value-first comment                    | Highest wedge density, text-friendly                         |
| **r/freelanceWriters**    | 8     | Story post                             | Chronic non-payment, long-form friendly                      |
| **r/agency**              | 8     | Data/case-study                        | Ideal ICP (agency owners with AR pain)                       |
| **r/wedding_photography** | 8     | Value-first comment                    | Deposit/balance disputes are native content                  |
| **r/editors**             | 8     | Modmail → Developer product megathread | **Has a sanctioned tool-drop channel**                       |
| **r/Copywriting**         | 8     | Free-resource post                     | Rules explicitly allow free-tool self-promo                  |
| **r/Freelancers**         | 7     | Comment engagement                     | Smaller, low-risk                                            |
| **r/webdev**              | 7     | Story post (Monday Showcase)           | Largest dev audience, build-in-public friendly               |
| **r/smallbusiness**       | 7     | "Promote Your Business" weekly thread  | Sanctioned channel, large audience                           |
| **r/videography**         | 7     | Modmail first                          | **Rule 2 reportedly invites mod contact for product owners** |

### 🟡 Mid tier (priority 5–6) - secondary, value-first only

r/graphic_design (6), r/web_design (6), r/Entrepreneur (6, Thank You Thursday
only), r/bookkeeping (6, channel play to SMB clients), r/VoiceActing (6, modmail
invited), r/virtualassistants (6), r/EntrepreneurRideAlong (5), r/sidehustle
(5), r/artcommissions (5)

### 🟠 Low tier (priority 3–4) - comment only or skip

r/Upwork (4, escrow pre-empts wedge), r/consulting (4), r/startups (4, "I will
not promote" rule), r/SaaS (3, builder audience), r/indiehackers (3, builder
audience), r/3Dmodeling (3)

### 🔴 Skip entirely (priority 1–2)

| Sub               | Reason                                                      |
| ----------------- | ----------------------------------------------------------- |
| r/marketing       | **Permanent-ban zero-tolerance promo** + 30d/300-karma gate |
| r/Illustration    | Showcase-only, bans even social handles in artwork          |
| r/translator      | Volunteer helpdesk, not freelancers                         |
| r/musicproduction | "No buying or selling, no exceptions"                       |
| r/Screenwriting   | Explicitly bans free funnels to paid services               |
| r/juststart       | Affiliate audience, not service freelancers                 |
| r/forhire         | Strict [HIRING] template, format hostile                    |
| r/Accounting      | Wrong audience (career/meme sub)                            |
| r/Fiverr          | Escrow pre-empts wedge                                      |
| r/WorkOnline      | Same                                                        |
| r/userexperience  | Mostly employed designers                                   |
| r/photography     | Too hobbyist                                                |
| r/taxpros         | Wrong audience (uses Canopy/TaxDome)                        |

---

## Key strategic findings

### 1. There are exactly two sanctioned tool-drop channels

Most freelancer subs ban or restrict promo. Two stand out:

- **r/editors Developer product megathread** - explicitly sanctioned for tool
  drops (URL needs verification)
- **r/smallbusiness Promote Your Business thread** - weekly, scheduled

These should be **week-1 targets**, not buried in the queue.

### 2. Two subs explicitly invite mod contact

- **r/videography Rule 2** - reportedly tells product owners to modmail first
- **r/VoiceActing Rule 4** - same

These are higher-effort (modmail before posting) but lower-risk than guessing.

### 3. The wedge density distribution is uneven

"Client won't pay" thread frequency varies wildly:

- **High:** r/freelance, r/freelanceWriters, r/wedding_photography, r/editors,
  r/videography, r/Copywriting
- **Low:** r/Upwork, r/Fiverr, r/WorkOnline (escrow models pre-empt the problem)
- **Zero:** r/Accounting, r/photography (wrong audience)

Don't waste effort on low-density subs even if they're large.

### 4. Reddit removed public subscriber counts in 2025

All counts are triangulated estimates. **Stop using subscriber count as a
primary signal.** Active-user count and post-frequency are the only reliable
size proxies now.

### 5. Common automod kill-words to avoid in copy

From multiple sub rules:

- "I built", "my SaaS", "check out", "my startup", "freemium"
- Lead-magnet language ("free download", "click here")
- Newly-registered domains (r/Entrepreneur reportedly filters domains <30 days
  old)

### 6. Two builder-audience subs are NOT for user acquisition

**r/SaaS** and **r/indiehackers** are full of builders, not freelancers. Use
them only for **build-in-public storytelling about PayShield itself**, not for
tool drops aimed at end users. Wrong place for the demand letter generator.

---

## What's still uncertain

These need a 1-hour manual verification pass before posting:

1. **Karma/age gates** for r/freelance, r/Entrepreneur, r/smallbusiness,
   r/webdev - verify in sidebar or via test comment
2. **Exact day** of r/smallbusiness "Promote Your Business" thread (probably
   Tue, unverified)
3. **URL** of r/editors Developer product megathread - modmail to find it
4. **Exact Rule 2 wording** for r/videography
5. **Whether r/Copywriting still allows free-resource posts** - rule may have
   changed since secondary source was written
6. **Subscriber counts** - all estimates, ignore these

---

## Files

```
reddit-subreddits-payshield/
├── outline.yaml           # 40 subs, 3 tiers, batching config
├── fields.yaml            # 31-field framework
├── results/               # 40 JSON files (one per sub)
├── post-templates.md      # 3 reusable post formats
└── research-summary.md    # this file
```
