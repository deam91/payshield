# PayShield Marketing - Live Execution Plan

> **This is the live execution doc.** For positioning, ICP, and constraints, see
> `memory/marketing_plan.md`. For sub research, see `research-summary.md`. For
> post copy, see `post-templates.md`.

---

## Status snapshot (2026-04-08)

- **Stage:** Pre-launch, waitlist live, 0 paying customers
- **Shipped:** Free demand letter generator, free late-fee calculator, full
  Phase 1 platform
- **Goal:** 1,000 waitlist → 100 paying via Product Hunt launch (week 8)
- **Wedge (one sentence):** Late payments - statutory math, demand letters,
  escalation engine. PayShield is the only freelance OS where the late-payment
  system is the headline feature, not an afterthought.
- **Bottleneck:** Distribution. Asset creation is done.

### ✅ Wednesday 2026-04-08 - DONE

- [x] `/last30days` research pass on 11 top-tier subs (deep + 11 quick runs)
- [x] `marketing_plan/last30days-full-results.md` saved (914 lines of raw
      research data)
- [x] `marketing_plan/competitor-paystorm.md` full gap analysis
- [x] `marketing_plan/competitor-watchlist.md` (InvoiceFlow MCP, Ghost Client,
      Swiss builder, r/smeSingapore tool, Frihet, Paystorm, Upflow/Chaser,
      Bonsai/HoneyBook/Moxie)
- [x] `marketing_plan/reddit-entrepreneur-reply-draft.md` Draft A + B created
- [x] Draft A posted to r/Entrepreneur `1sdf5iq` - **removed as AI-generated**
- [x] `reddit-subreddits-payshield/post-templates.md` Template 1 rewritten to
      strip AI polish, fabricated experience, and unverified statute citations
- [x] `marketing_plan/reddit-entrepreneur-reply-draft.md` Draft A rewritten in
      founder voice (hedged, no statute numbers)
- [x] ScrapeCreators API topped up, 11-sub re-run completed
- [x] `marketing_plan/week-1-targets.md` - 3 Week 1 targets queued
      (r/marketingagency `1sdfbud`, r/AskMarketing `1sf0x8a`, r/smallbusiness
      `1saf5zk`)
- [x] `src/lib/tools/late-fee-calculator.ts` rates corrected: **ECB 4.5% →
      2.15%**, **BoE 5.25% → 3.75%** (verified against ECB 2026-03-19 Governing
      Council decision + BoE 2026-03-18 MPC decision). Added inline comment
      flagging the 2026-04-30 MPC re-verify window.
- [x] New competitor signals captured: r/smeSingapore `1sdsv0t` (unknown),
      Frihet `frihet.dev` (Spanish solo-freelancer tool, launched 2026-02-13,
      direct ICP overlap - needs classification Thu)
- [x] `marketing-next-steps.md` Week 1 table patched with UK sub additions +
      Week 1 targets + AI-flag kill rule
- [x] This file's Thu 04-09 checklist rebuilt around the 3 new targets + Swiss
      builder + Frihet + BoE reminder

**Not done today (intentional cooling-off):** No additional Reddit comments
after Draft A removal. Account needs 24h quiet before the next Template 1 drop
to avoid compounding AutoMod suspicion.

---

## Pre-flight (this week - blocks everything)

A 1-hour manual verification pass on the 11 top-tier subs. The deep-research
data is partly `[uncertain]` because Reddit's JSON API was sandbox-blocked.
Without verifying, every post is a coin flip.

### Verification checklist

For each sub below, open the sidebar in a logged-in browser and capture:

1. **Karma/age gates** (sub-specific or AutoMod-enforced)
2. **Self-promo rule wording** (verbatim)
3. **Promo thread name + day** (if any)
4. **Required flairs**
5. **Account/domain warm-up requirements**

Save findings to `reddit-subreddits-payshield/results/verified/{slug}.md` (one
file per sub, ~10 lines each).

| #  | Sub                   | Specific thing to verify                                                     |
| -- | --------------------- | ---------------------------------------------------------------------------- |
| 1  | r/freelance           | Karma/age gate. Whether AI-advice ban (per research) is real.                |
| 2  | r/freelanceWriters    | Karma gate. Acceptable post length.                                          |
| 3  | r/Freelancers         | Whether self-promo is restricted at all.                                     |
| 4  | r/Invoicing           | Modmail policy - is direct tool drop allowed?                                |
| 5  | r/agency              | Self-promo rule + whether case studies are allowed.                          |
| 6  | r/wedding_photography | Whether "tool" posts are permitted at all.                                   |
| 7  | r/editors             | **Find the Developer product megathread URL** (modmail if needed).           |
| 8  | r/Copywriting         | Whether the "free resource" exception is still active.                       |
| 9  | r/webdev              | Confirm the Showcase thread is Monday + its rules.                           |
| 10 | r/smallbusiness       | Confirm "Promote Your Business" thread day (probably Tue).                   |
| 11 | r/videography         | **Verify Rule 2 verbatim** - does it actually invite tool-owner mod contact? |

### Domain warm-up (if needed)

If r/Entrepreneur's reported 30-day domain filter is real, post one value-first
comment in r/Freelancers and one in r/sidehustle linking to
`payshield.app/tools/late-fee-calculator` (low-risk subs) before any high-stakes
drops. This puts the domain on Reddit's radar without burning karma in a
high-priority sub.

---

## The 8-week sequence

### Week 1 - Pre-flight + low-risk seeding

> **⚠️ 2026-04-08 status update:** The r/Entrepreneur Draft A comment was posted
> and **removed as AI-generated**. Template 1 has since been rewritten to strip
> AI polish and fabricated personal experience (see `post-templates.md`). Week 1
> is now the rewrite's second chance - if any of the 3 targets in
> `marketing_plan/week-1-targets.md` get removed as AI-generated, dial hedging
> up another 50% and try once more. Two removals in a row = kill Template 1 and
> move to Template 3 sanctioned-channel drops only.

| Day        | Action                                                             | Sub                             | Format                                                                                                                                        | Effort | Expected outcome                      | Kill if                               |
| ---------- | ------------------------------------------------------------------ | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------- | ------------------------------------- |
| Mon        | Manual verification pass                                           | All 11 top-tier                 | -                                                                                                                                             | 1h     | 11 files in `results/verified/`       | -                                     |
| Mon        | **Priority reply (highest):** $15.5K thread crosspost              | r/marketingagency               | Template 1 (rewritten), **rephrased** vs r/Entrepreneur version                                                                               | 30m    | 5+ upvotes, 1+ DM                     | Removed → dial hedging, try target #2 |
| Mon or Tue | **Priority reply:** $20K "should I shame on LinkedIn" thread       | r/AskMarketing                  | Template 1, **lead with "don't shame, file"** beat                                                                                            | 30m    | 5+ upvotes                            | Removed → try target #3               |
| Tue        | Search "client won't pay" threads, reply to 2                      | r/freelance                     | Template 1 (no link)                                                                                                                          | 30m    | 5+ upvotes per reply                  | Removed twice → comment-only mode     |
| Tue        | **UK-specific reply rotation:** chasing-late-payments thread       | r/ContractorUK                  | Template 1 w/ UK statute angle (Late Payment Act 1998, 8% + BoE base + £40–100)                                                               | 20m    | 5+ upvotes                            | Removed → drop sub                    |
| Wed        | Search same, reply to 2                                            | r/freelanceWriters              | Template 1 (rewritten)                                                                                                                        | 30m    | Same                                  | Same                                  |
| Wed or Thu | **Backup target:** 5-yr client relationship thread                 | r/smallbusiness                 | Template 1 **trimmed** - only "friendly nudge is the problem" + "format shift to specific numbers" beats (drop statute + demand letter beats) | 20m    | 5+ upvotes on a 19-comment discussion | Removed → drop Template 1 for Week 1  |
| Wed        | **UK-specific reply rotation:** employer/contract late-pay threads | r/LegalAdviceUK                 | Template 1, **no statute citation** (founder hasn't verified)                                                                                 | 20m    | 5+ upvotes                            | Removed → drop sub                    |
| Thu        | Search same, reply to 1                                            | r/wedding_photography           | Template 1 (rewritten)                                                                                                                        | 15m    | Same                                  | Same                                  |
| Fri        | Repeat Tue + Wed                                                   | r/freelance, r/freelanceWriters | Template 1                                                                                                                                    | 30m    | Karma accrual                         | Same                                  |

**Goal:** ~14 comments live (10 core + 4 UK/tactical), all value-first, **zero
links**. Build per-sub karma. Watch for any DM asking for the demand letter
template - if one comes, drop the link in a reply and screenshot it for the Week
5 build-in-public arc.

**Why the UK subs were added (2026-04-08 research update):** The last30days
research pass found the top-tier 11 subs had near-zero "client won't pay"
activity in the last 30 days. The three highest-signal threads on the actual
topic were in **r/Entrepreneur** ($15.5K unpaid, 39 comments, live),
**r/ContractorUK** ("How do you lot deal with chasing late payments?"), and
**r/LegalAdviceUK** (adjacent employer-payroll thread). These are Week 1
additions, not replacements - the 11 top-tier subs still get the main rotation.
See `marketing_plan/last30days-full-results.md` for the raw data.

**r/Invoicing watch:** The research pass returned zero on-topic activity in
r/Invoicing in the last 30 days. Before Week 4 sanctioned-channel drop (Open
decision #3), verify the sub isn't dead by checking the last 90 days of posts
manually during the Pre-flight verification pass. If it's dead, demote from
priority 9 and skip entirely.

**Week 1 kill conditions:**

- Any of 3+ comments removed → stop in that sub, modmail to ask why
- 0 organic upvotes after 5 comments → tone is wrong, rewrite Template 1 before
  continuing

---

### Week 2 - First story posts

| Day | Action                                   | Sub                   | Format                 | Effort | Expected outcome                     | Kill if                                  |
| --- | ---------------------------------------- | --------------------- | ---------------------- | ------ | ------------------------------------ | ---------------------------------------- |
| Mon | Story post (your real horror story)      | r/freelanceWriters    | Template 2             | 1h     | 50+ upvotes, 10+ comments            | Removed → modmail, no repost             |
| Mon | More comment seeding                     | r/freelance           | Template 1             | 20m    | -                                    | -                                        |
| Wed | Story post                               | r/wedding_photography | Template 2 (shortened) | 1h     | 30+ upvotes                          | Removed → modmail                        |
| Fri | Story post (only if Mon hit ≥30 upvotes) | r/freelance           | Template 2             | 1h     | 80+ upvotes, traffic spike to /tools | Removed → drop r/freelance from rotation |

**First link-in-comment opportunity:** When Mon's story post gets a "where's the
template?" comment, reply with the late-fee calculator + demand letter URLs.
This is the actual conversion event we're optimizing for in week 2.

**Week 2 kill conditions:**

- Mon post hits <10 upvotes after 6h → Template 2 is wrong, rewrite before Wed
- Two story posts removed → revert to comment-only for week 3

---

### Week 3 - Sanctioned channels + build-in-public start

| Day   | Action                                      | Channel                         | Format     | Effort | Expected outcome                       | Kill if                                   |
| ----- | ------------------------------------------- | ------------------------------- | ---------- | ------ | -------------------------------------- | ----------------------------------------- |
| Mon   | Promote Your Business thread entry          | r/smallbusiness                 | Template 3 | 30m    | 20+ upvotes, 5+ profile clicks         | Thread day is wrong → re-verify           |
| Mon   | Modmail "I built a free tool, can I share?" | r/editors                       | -          | 15m    | Mod replies w/ Dev product thread URL  | No reply in 5 days → assume no            |
| Tue   | Same modmail                                | r/videography                   | -          | 15m    | Same                                   | Same                                      |
| Wed   | Begin 7-day build-in-public arc             | X + LinkedIn                    | See below  | 1h/day | 100+ impressions/day, slow follow gain | 3 days of zero engagement → reframe hooks |
| Daily | Continue comment seeding                    | r/freelance, r/freelanceWriters | Template 1 | 20m    | -                                      | -                                         |

**Build-in-public arc (X + LinkedIn, 1 post/day, week 3 starting Wed):**

| Day | Hook                                                                                                                               |
| --- | ---------------------------------------------------------------------------------------------------------------------------------- |
| 1   | "73% of freelancers get paid late. The math nobody runs." (data hook + late-fee calculator screenshot)                             |
| 2   | "I built a free statutory late-fee calculator. Here's why no one else has." (link to /tools/late-fee-calculator)                   |
| 3   | "The actual email that got me paid after 73 days." (story, no link)                                                                |
| 4   | "WIP: a 5-stage escalation engine that walks you from polite reminder to small claims." (screenshot of platform UI)                |
| 5   | "The horror story behind why I'm building PayShield." (founder story, no link)                                                     |
| 6   | "I built a free demand letter generator too. EU/UK/US presets, sandboxed iframe, downloads as PDF." (link to /tools/demand-letter) |
| 7   | "If you're building a freelance business, get on the waitlist." (link to /#waitlist)                                               |

**Week 3 kill conditions:**

- r/smallbusiness post pulls <5 upvotes → wrong thread day or wrong template
- 0 mod replies from r/editors AND r/videography by Friday → drop both from
  sanctioned-channel plan
- X arc gets <100 impressions/day for 3 days → hooks are wrong, founder rewrites
  for week 4

---

### Week 4 - Megathread + email nurture

| Day     | Action                                                           | Channel                           | Format                       | Effort  | Expected outcome                                                                               | Kill if                  |
| ------- | ---------------------------------------------------------------- | --------------------------------- | ---------------------------- | ------- | ---------------------------------------------------------------------------------------------- | ------------------------ |
| Mon     | If r/editors mods approved: drop in Developer product megathread | r/editors                         | Template 3 (editors variant) | 45m     | 10+ upvotes, traffic spike                                                                     | Removed → drop r/editors |
| Mon-Wed | Write 3-email nurture sequence                                   | Resend                            | See below                    | 4h      | Sequence shipped to all `source=demand_letter` + `source=late_fee_calculator` waitlist signups | -                        |
| Daily   | Continue comment seeding                                         | r/freelance + 1 mid-tier rotation | Template 1                   | 20m     | -                                                                                              | -                        |
| Daily   | Continue X/LinkedIn (3 posts/wk minimum)                         | X + LinkedIn                      | -                            | 30m/day | -                                                                                              | -                        |

**3-email nurture sequence (for `source=demand_letter` +
`source=late_fee_calculator` signups):**

| # | Send            | Subject                                                    | Body theme                                                                                                                               |
| - | --------------- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| 1 | T+0 (immediate) | "Here's the demand letter I wish I'd had at 22"            | Founder story. Why I built PayShield. The first horror story. No CTA.                                                                    |
| 2 | T+3 days        | "The 5 escalation stages most freelancers stop at stage 2" | Educational. The escalation framework as content (matches the wedge). Soft CTA: "this is what the platform automates, waitlist is open". |
| 3 | T+7 days        | "Sneak peek: the escalation engine in action"              | Product. Screenshot/GIF of the platform's escalation flow. Hard CTA: "join the waitlist for early access".                               |

Use existing Resend setup (per `memory/marketing_plan.md`). Tag links
`?ref=email_nurture_{n}`.

**Week 4 kill conditions:**

- Email 1 open rate <40% → subject line is wrong, A/B before sending email 2
- Email 3 click-through rate <5% → product screenshots aren't selling, redo
  before scaling sequence

---

### Week 5 - r/webdev + IndieHackers

| Day   | Action                                | Channel          | Format                            | Effort | Expected outcome                                  | Kill if                                         |
| ----- | ------------------------------------- | ---------------- | --------------------------------- | ------ | ------------------------------------------------- | ----------------------------------------------- |
| Mon   | r/webdev Showcase story post          | r/webdev         | Template 2 (dev-focused, shorter) | 1h     | 50+ upvotes, GitHub-style "show your work" tone   | Removed → drop r/webdev                         |
| Wed   | IndieHackers launch post              | indiehackers.com | Build-in-public bundle            | 2h     | Front-page hit, 200+ visits, 30+ waitlist signups | Buried after 2h → try /milestones forum instead |
| Daily | Continue Reddit comments + X/LinkedIn | All              | -                                 | 1h/day | -                                                 | -                                               |

**IH post structure:** Lead with the wedge story → drop both tools as "the
wedge" → talk about the build-in-public arc → CTA to waitlist. Don't pitch the
platform - pitch the journey.

**Week 5 kill conditions:**

- r/webdev removed → Showcase rules are stricter than expected, never retry
- IH post <50 upvotes after 24h → it's not going to break, move on

---

### Week 6 - Show HN

| Day        | Action                             | Channel              | Format                                                                        | Effort                         | Expected outcome               | Kill if                      |
| ---------- | ---------------------------------- | -------------------- | ----------------------------------------------------------------------------- | ------------------------------ | ------------------------------ | ---------------------------- |
| Tue OR Wed | Show HN post                       | news.ycombinator.com | "Show HN: free late-fee calculator + demand letter generator for freelancers" | 4h (founder available all day) | Front-page top 30 → 1k+ visits | Buried in 90m → already over |
| Same day   | X + LinkedIn amplification         | X + LinkedIn         | "We're on Show HN today"                                                      | 30m                            | Drive HN traffic               | -                            |
| Same day   | All comments answered in real-time | HN                   | Founder presence                                                              | 4h                             | Conversion to waitlist         | -                            |

**Show HN structure:** Title is product names, not pitch. Top comment from
founder explains the wedge story in 4 sentences. Tools open in a new tab without
signup. Waitlist link in last paragraph only.

**Week 6 kill conditions:**

- Posts at <10 upvotes after 30m → flag from HN, never retry the same week
- If front-page hit: postpone Week 7 PH prep by 2 days, milk the HN momentum

---

### Week 7 - PH prep

| Day | Action                                                      | Effort | Owner                 |
| --- | ----------------------------------------------------------- | ------ | --------------------- |
| Mon | Lock launch tagline + first comment                         | 1h     | Founder               |
| Mon | Cut 30-second product demo video                            | 4h     | Founder or freelancer |
| Tue | Build hunters list (10–15 people who can engage launch day) | 2h     | Founder               |
| Wed | Submit Product Hunt listing as scheduled (Tue of week 8)    | 30m    | Founder               |
| Thu | Soft-warn waitlist of upcoming launch                       | 30m    | Founder               |
| Fri | Review weeks 1–6 PostHog data, tighten any leaky pages      | 2h     | Founder               |

**What "tighten leaky pages" means:** Find the source/page combo with highest
traffic and lowest waitlist conversion in PostHog. Either fix the CTA or remove
the funnel.

---

### Week 8 - Product Hunt launch

| Time                   | Action                                                                                                                 |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| 12:01am PT             | Listing goes live                                                                                                      |
| 6am PT                 | Email to entire waitlist + `source=*` segments. Subject: "We're live on Product Hunt (and the waitlist just unlocked)" |
| 6am-6pm PT             | Founder available for every comment, every question                                                                    |
| 9am, 12pm, 3pm, 6pm PT | Staggered X + LinkedIn posts, each different angle                                                                     |
| 6pm PT                 | "Thank you" post on PH if top 5, "we're still here" if not                                                             |
| Tue evening            | Follow-up email to anyone who clicked but didn't sign up                                                               |

**Goal:** 100 new waitlist signups. Aim for top 5 PoD if hunters list executes.
Convert ~10% of new waitlist to paying within 14 days = 10 paying customers from
launch alone.

---

## Tracking + measurement

### URL tagging convention

Every external link gets `?ref={source}`:

| Channel                  | ref value                                                                   |
| ------------------------ | --------------------------------------------------------------------------- |
| Reddit (per sub)         | `reddit_freelance`, `reddit_freelancewriters`, `reddit_smallbusiness`, etc. |
| IndieHackers             | `ih`                                                                        |
| Show HN                  | `showhn`                                                                    |
| Product Hunt             | `ph`                                                                        |
| X build-in-public arc    | `x_buildpublic`                                                             |
| LinkedIn build-in-public | `li_buildpublic`                                                            |
| Email nurture #1         | `email_nurture_1`                                                           |
| Email nurture #2         | `email_nurture_2`                                                           |
| Email nurture #3         | `email_nurture_3`                                                           |

### PostHog events to watch (weekly review every Monday morning)

- `demand_letter_generated` (top of funnel quality)
- `late_fee_calculated`
- `waitlist_signup` (broken down by `source` parameter)
- **Tool → waitlist conversion rate** (the actual KPI for tool quality)

### The single number to optimize

**Waitlist signups per day, grouped by source.** If a channel doesn't drive
waitlist signups, kill it even if it drives traffic.

---

## Kill switches (decision rules, not vibes)

| Trigger                                             | Action                                                               |
| --------------------------------------------------- | -------------------------------------------------------------------- |
| Post removed in any sub                             | Modmail asking what to fix. **Never repost.**                        |
| Temp ban anywhere                                   | 30-day comment-only mode on that account                             |
| Tool events spike but waitlist flat                 | Stop scaling traffic. Fix the post-tool CTA first.                   |
| Two consecutive zero-signup posts in the same sub   | Drop that sub from rotation                                          |
| Founder posting fatigue                             | Drop X/LinkedIn cadence to 3/week, never zero (consistency > volume) |
| Two consecutive weeks of declining waitlist signups | Pause new channels, double down on whatever's converting             |

---

## Explicit non-goals

- **No paid ads** until PH launch reveals a converting funnel
- **No multi-platform social** (X + LinkedIn only - skip TikTok/IG until video
  story exists)
- **No conferences, no influencer partnerships** (no margin yet)
- **No new product features** until paying customers exist
- **No automated Reddit posting** (manual is the right call at this stage)

---

## Open decisions (the user must answer before week 1)

1. **PH launch day:** Tuesday or Wednesday of week 8?
2. **Reddit account:** Founder's main account, or a dedicated PayShield-team
   account? (Main = more karma, more authenticity. Dedicated = lower personal
   risk if banned.)
3. **r/Invoicing timing:** Drop in week 1 as an experimental modmail test
   (priority 9, lowest risk) - or wait until week 4 with the other sanctioned
   channels?

---

## What to do tomorrow (Thursday 2026-04-09)

Wednesday 04-08 is already logged: Draft A posted + removed as AI-generated,
Template 1 rewritten, SC topped up + re-ran, 3 Week 1 targets logged in
`marketing_plan/week-1-targets.md`, `src/lib/tools/late-fee-calculator.ts` rates
corrected (ECB 4.5% → 2.15%, BoE 5.25% → 3.75%), new competitor signals captured
(r/smeSingapore `1sdsv0t`, Frihet `frihet.dev`).

### Thursday 04-09 checklist

**Priority 1 - Manual sub verification pass (1h, blocks Week 1).** Open
r/freelance, r/freelanceWriters, r/Freelancers, r/Invoicing, r/agency,
r/wedding_photography, r/editors, r/Copywriting, r/webdev, r/smallbusiness,
r/videography in 11 browser tabs. For each: read the sidebar, copy any rules
about self-promo + karma gates into
`reddit-subreddits-payshield/results/verified/{slug}.md`. Stop at 1h; the top 4
are enough to start Monday. **Also verify r/Invoicing isn't dead** - scroll last
90 days, if empty on-topic, note it and drop from rotation.

**Also verify** the 3 Week 1 target subs (r/marketingagency, r/AskMarketing,
r/smallbusiness) - especially r/marketingagency since it isn't in the original
11 and its self-promo rules are unknown. If it has a hard karma gate, swap
Target 1 for the r/Entrepreneur crosspost (`1sdf5iq`) retry using a rephrased
hedged Template 1 (only if the account isn't shadowbanned from yesterday's
removal).

**Priority 2 - Grab Swiss builder intel (2 min).** Open
`https://www.reddit.com/r/buildinpublic/comments/1sdbca1/im_building_the_tool_i_wished_existed_as_a/`.
Copy into a scratchpad:

- OP's reddit username
- Any X/Twitter handle in the body or their reddit profile bio
- Any landing page URL
- Whether the tool mentions late-payment, demand letters, invoicing, or EU
  statutory math

Paste back into chat; assistant will fold it into
`marketing_plan/competitor-watchlist.md` §3.

**Priority 3 - Classify Frihet (5 min).** Skim
`https://dev.to/frihet/why-i-built-frihet-solo-one-developer-zero-investors-43jd`.
Spanish solo-developer freelancer tool, launched 2026-02-13 - exact PayShield
ICP overlap. Decide: watch-row-only or full gap analysis. Paste decision back in
chat.

**Priority 4 - Answer the 2 open decisions (blocks Week 7–8 prep).**

- **PH launch day:** Tue 2026-06-02 (recommended) or Wed 2026-06-03?
- **Reddit account:** founder main account (recommended) or dedicated
  PayShield-team account?

**Priority 5 - Set the 2026-04-30 reminder.** BoE MPC decision 2026-04-30. Add a
calendar reminder to re-verify `RATES.boeBaseRate` in
`src/lib/tools/late-fee-calculator.ts` after that meeting and bump
`RATES.lastUpdated`. Critical: Week 6 Show HN (2026-05-19/20) sits inside the
post-decision window - don't launch with stale rates.

**Do NOT post any Reddit comments on Thursday.** The account needs a cooling-off
day after yesterday's AI-flag removal to avoid compounding AutoMod suspicion.
First new comments go out Monday 04-13 via targets 1 + 2.
