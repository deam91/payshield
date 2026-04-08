# PayShield - 8-Week Day-by-Day Execution Plan

## Context

PayShield is pre-launch (waitlist live, 0 paying customers, both free tools
shipped). The wedge is EU statutory late-payment math + demand letter
generator + 5-stage escalation engine. The bottleneck is **distribution**, not
asset creation.

Over the last session we produced five planning artifacts that collectively
describe _what_ to do. This plan consolidates them into a single calendar with
an explicit action per day so the founder can execute without re-reading four
documents each morning.

**Source artifacts (all in repo):**

- `marketing_plan/launch-marketing-plan.md` - 20-week strategy reference
- `marketing_plan/competitor-paystorm.md` - Paystorm gap analysis + "Client Risk
  Score" P1 recommendation
- `marketing_plan/competitor-watchlist.md` - InvoiceFlow MCP, Ghost Client,
  Swiss builder
- `marketing_plan/last30days-full-results.md` - raw Reddit/X/YouTube research
  data
- `marketing_plan/reddit-entrepreneur-reply-draft.md` - Draft A + B for the
  $15.5K thread
- `reddit-subreddits-payshield/marketing-next-steps.md` - the live 8-week
  execution doc (just patched with Week 1 UK sub additions)
- `reddit-subreddits-payshield/post-templates.md` - Template 1/2/3 copy
- `memory/marketing_plan.md` - strategy/positioning reference

**Intended outcome:** 1,000 waitlist signups → 100 paying customers via Product
Hunt launch on **Tuesday 2026-06-02** (Week 8).

**Calendar anchor:**

- Today = **Wed 2026-04-08**
- Week 1 starts **Mon 2026-04-13**
- PH launch = **Tue 2026-06-02**

---

## This week (pre-flight, 2026-04-08 → 2026-04-12)

The 8-week sequence hasn't started. These 5 days are for unblocking everything.

### Wed 2026-04-08 (today)

- [ ] **Paste `marketing_plan/reddit-entrepreneur-reply-draft.md` Draft A** into
      the r/Entrepreneur $15.5K thread (`/r/Entrepreneur/comments/1sdf5iq/...`).
      Founder account, no link. Walk away for 2h. **30 min.** This is the single
      highest-leverage comment opportunity found in the research - it's decaying
      fast.
- [ ] **Top up ScrapeCreators** at https://scrapecreators.com ($20 starter
      pack). This unlocks the 11-sub re-run with comment-level data. **5 min.**
- [ ] Ping back when SC is topped up. I'll re-run `/last30days` on the 3 subs
      that returned zero (r/webdev, r/smallbusiness, r/videography) + comment
      enrichment on the other 8. **(Assistant task, same day.)**

### Thu 2026-04-09

- [ ] **1-hour manual sub verification pass.** Open r/freelance,
      r/freelanceWriters, r/Freelancers, r/Invoicing, r/agency,
      r/wedding_photography, r/editors, r/Copywriting, r/webdev,
      r/smallbusiness, r/videography. Save findings to
      `reddit-subreddits-payshield/results/verified/{slug}.md` (sidebar rules,
      karma gates, promo thread day, required flairs). Stop at 1h; top 4 are
      enough to start Week 1.
- [ ] **Verify r/Invoicing isn't dead** - check last 90 days of posts. If dead,
      note it in that sub's verified file and drop from rotation.
- [ ] **Answer open decision #1:** PH launch day - Tue or Wed of Week 8?
      (Recommend **Tue 2026-06-02** - Tuesdays historically have higher PH
      traffic.)
- [ ] **Answer open decision #2:** Founder's main Reddit account vs dedicated
      PayShield account? (Recommend **founder main account** - karma +
      authenticity > personal risk.)

### Fri 2026-04-10

- [ ] **Draft the 3-email nurture sequence** (Resend). Per
      `marketing-next-steps.md` §Week 4 → pull forward into pre-flight so it's
      ready when Week 1 traffic starts hitting `source=demand_letter` and
      `source=late_fee_calculator`. **2-3h.** Subjects:
  - Email 1 (T+0): "Here's the demand letter I wish I'd had at 22" - founder
    story
  - Email 2 (T+3d): "The 5 escalation stages most freelancers stop at stage 2" -
    educational
  - Email 3 (T+7d): "Sneak peek: the escalation engine in action" - product
    screenshot + waitlist CTA
- [ ] **Verify hardcoded ECB/BoE rates** in
      `src/lib/tools/late-fee-calculator.ts` are current (per
      `memory/marketing_plan.md` §Highest-leverage assets). **10 min.**
- [ ] **Read the Swiss builder's r/buildinpublic post in full** (from
      `competitor-watchlist.md` §3), capture their X handle, follow quietly.
      **15 min.**

### Sat 2026-04-11

- [ ] **Draft your research pitch** (the one you'll use in Week 2 Monday story
      post). Research-based framing per the `post-templates.md` Template 2
      rewrite - the founder has no real horror story, so the angle is "I've been
      digging into why freelancers keep losing money to late-paying clients for
      a few months" → the depressingly-consistent pattern → the missing middle
      section of the playbook → the two free tools. Keep it under 500 words.
      Hedged statute language ("EU and UK both have real statutes on this, worth
      googling for your specific jurisdiction"), no fake dollar amounts, no fake
      timelines. Save to `marketing_plan/research-pitch-draft.md`. **1h.**
- [ ] Start a founder X account + LinkedIn profile review. Pinned post should
      hint at the build-in-public arc starting Week 3. **30 min.**

### Sun 2026-04-12

- [ ] **Rest or buffer.** Do not post on Sunday - nothing converts on Sundays in
      these subs.
- [ ] Optional: skim `launch-marketing-plan.md` one last time. Mentally rehearse
      Monday's first comment drop.

---

## Week 1 - Low-risk seeding (2026-04-13 → 2026-04-19)

**Goal:** ~14 comments live across core + UK subs, **zero links**. Build per-sub
karma. First DM asking "where's the template?" = first sanctioned link drop.

**Core subs this week:** r/freelance, r/freelanceWriters, r/wedding_photography
**UK/tactical additions (from the 2026-04-08 research patch):** r/Entrepreneur
(already dropped Wed), r/ContractorUK, r/LegalAdviceUK, r/AskMarketing

### Mon 2026-04-13

- [ ] Check the Wed Apr 8 r/Entrepreneur comment. Upvote count, replies, any
      DMs. Log in `results/week-1-log.md`.
- [ ] Search "client won't pay" / "overdue invoice" in r/freelance. Reply to 2
      threads with Template 1. **30 min.**
- [ ] Weekly competitive watch: `competitor-watchlist.md` monitoring checklist
      (7 items, ~20 min).

### Tue 2026-04-14

- [ ] r/ContractorUK - find an active chasing-late-payments thread. Reply with
      Template 1 using **UK-specific** statute framing (Late Payment of
      Commercial Debts Act 1998, 8% + BoE base, £40–£100 fixed recovery). **20
      min.**
- [ ] r/freelance - 1 more Template 1 reply if a good thread exists. **15 min.**

### Wed 2026-04-15

- [ ] r/freelanceWriters - 2 Template 1 replies. **30 min.**
- [ ] r/LegalAdviceUK - find an adjacent employer/contract late-pay thread.
      Template 1 with UK statute angle. **20 min.**

### Thu 2026-04-16

- [ ] r/wedding_photography - 1 Template 1 reply. **15 min.**
- [ ] r/AskMarketing - find the "should I shame them on LinkedIn" $20K thread or
      equivalent. Template 1 with "don't shame, file" framing. **20 min.**
- [ ] Mid-week review: how many comments live? Any removed? Any DMs? Update the
      log.

### Fri 2026-04-17

- [ ] r/freelance + r/freelanceWriters - repeat Tue/Wed rotation. 2 more replies
      each. **30 min.**

### Sat-Sun 2026-04-18 → 04-19

- [ ] Quiet days. Check inbox for DMs. Draft any replies for Monday morning.

**Week 1 kill conditions (check Sun evening):**

- 3+ comments removed anywhere → stop in that sub, modmail
- 0 organic upvotes after 5 comments → tone wrong, rewrite Template 1 before
  Week 2

---

## Week 2 - First story posts (2026-04-20 → 2026-04-26)

**Goal:** First story post lands 50+ upvotes. First sanctioned link drop happens
in a reply to "where's the template?"

### Mon 2026-04-20

- [ ] **r/freelanceWriters story post** (Template 2 research-pitch variant from
      `research-pitch-draft.md`, drafted Sat 04-11). 1h prep, post before 8am
      ET. **1h.**
- [ ] r/freelance - 1-2 Template 1 comment replies. **20 min.**
- [ ] Weekly competitive watch (20 min).

### Tue 2026-04-21

- [ ] Monitor the r/freelanceWriters post. If someone asks "where's the
      template?" - reply with both tool URLs (`?ref=reddit_freelancewriters`),
      screenshot the exchange for Week 5.
- [ ] r/freelance Template 1 comments.

### Wed 2026-04-22

- [ ] **r/wedding_photography story post** - shorter variant (≤300 words).
      **1h.**
- [ ] Check Mon's r/freelanceWriters post upvote count. **If <10 after 48h →
      rewrite Template 2 before Friday.**

### Thu 2026-04-23

- [ ] r/freelance + r/freelanceWriters rotation continues. 2 replies total.

### Fri 2026-04-24

- [ ] **r/freelance story post** - ONLY if Mon's r/freelanceWriters post hit ≥30
      upvotes. Otherwise skip and do Template 1 comments instead. **1h.**
- [ ] Email nurture sequence check: are `source=demand_letter` signups arriving?
      If yes, email 1 auto-sends.

### Sat-Sun 2026-04-25 → 04-26

- [ ] Review week: story post upvotes, traffic to tools pages in PostHog,
      waitlist signups by source.

**Week 2 kill conditions:**

- Mon post <10 upvotes after 6h → Template 2 wrong
- Two story posts removed → revert to comment-only for Week 3

---

## Week 3 - Sanctioned channels + build-in-public start (2026-04-27 → 2026-05-03)

**Goal:** First sanctioned-channel drop (r/smallbusiness). Build-in-public arc
begins Wed.

### Mon 2026-04-27

- [ ] **r/smallbusiness "Promote Your Business" thread** entry with Template 3.
      Verify the thread day in pre-flight file first. **30 min.**
- [ ] **Modmail r/editors**: "I built a free tool, can I share in the Developer
      product megathread?" **15 min.**
- [ ] r/freelance Template 1 comments (daily).
- [ ] Weekly competitive watch (20 min).

### Tue 2026-04-28

- [ ] **Modmail r/videography** with same message. **15 min.**
- [ ] Continue r/freelance + r/freelanceWriters comment seeding.

### Wed 2026-04-29 - **Build-in-public arc DAY 1**

- [ ] **X + LinkedIn post:** "73% of freelancers get paid late. The math nobody
      runs." Screenshot of late-fee calculator. **1h/day.**
- [ ] Continue comment seeding.

### Thu 2026-04-30 - **Arc DAY 2**

- [ ] **X + LinkedIn post:** "I built a free statutory late-fee calculator.
      Here's why no one else has." Link to
      `/tools/late-fee-calculator?ref=x_buildpublic`.

### Fri 2026-05-01 - **Arc DAY 3**

- [ ] **X + LinkedIn post:** "The actual email that got me paid after 73 days."
      Story, no link.

### Sat 2026-05-02 - **Arc DAY 4**

- [ ] **X + LinkedIn post:** "WIP: 5-stage escalation engine from polite
      reminder to small claims." Screenshot of platform UI.

### Sun 2026-05-03 - **Arc DAY 5**

- [ ] **X + LinkedIn post:** "Why I'm building PayShield." Honest founder story
      - not a fake personal late-payment incident, but the real "I've been
      researching this for months and the gap in the playbook is obvious" angle.
      No link. (Note: originally drafted as "horror story behind PayShield" -
      rewritten 04-08 because the founder doesn't have a real horror story and a
      fake one would blow up the build-in-public arc if anyone asked for
      details.)

**Week 3 kill conditions:**

- r/smallbusiness <5 upvotes → wrong thread day/template
- 0 mod replies from r/editors + r/videography by Fri → drop both from
  sanctioned-channel plan
- X arc <100 impressions/day for 3 days → hooks wrong, rewrite for Week 4

---

## Week 4 - Megathread + email nurture live + Client Risk Score build (2026-05-04 → 2026-05-10)

**Goal:** Email sequence running on autopilot. r/editors megathread (if
approved). Begin building the Client Risk Score feature for Pro tier (per
`competitor-paystorm.md` §A - 2-3 day rules-based build to close the one real
gap vs Paystorm before PH).

### Mon 2026-05-04 - **Arc DAY 6**

- [ ] **X + LinkedIn post:** "I built a free demand letter generator too.
      EU/UK/US presets, sandboxed iframe, PDF download." Link to
      `/tools/demand-letter?ref=x_buildpublic`.
- [ ] **If r/editors mods approved last week** → drop in Developer product
      megathread with Template 3 (editors variant). **45 min.**
- [ ] Weekly competitive watch (20 min).

### Tue 2026-05-05 - **Arc DAY 7**

- [ ] **X + LinkedIn post:** "If you're building a freelance business, get on
      the waitlist." Link to `/#waitlist?ref=x_buildpublic`. **End of arc 1.**
- [ ] **Begin Client Risk Score (CRS) build.** Rules-based: days since last
      payment, avg days past due per client, escalation history, industry
      default rate lookup table, client country. Colored badge (green/amber/red)
      on project/invoice view. **Day 1 of 3.**

### Wed 2026-05-06

- [ ] **CRS build day 2.** Ship the badge UI + scoring function.
- [ ] Continue r/freelance + 1 mid-tier sub Template 1 comments.
- [ ] X/LinkedIn: 3 posts/week minimum now that the arc ended. One should be
      "CRS" screenshot teaser.

### Thu 2026-05-07

- [ ] **CRS build day 3.** Ship to Pro tier (feature flag). Add to pricing page.
      **Done.**
- [ ] Continue comment seeding.

### Fri 2026-05-08

- [ ] **Review email nurture metrics:** open rate ≥40%? Click-through ≥5% on
      email 3? If not, A/B subject/body before scaling further.
- [ ] **Paystorm competitive re-check** (weekly): pricing changes, new features?

### Sat-Sun 2026-05-09 → 05-10

- [ ] Buffer / reply to late-week DMs / prep Week 5.

**Week 4 kill conditions:**

- Email 1 open rate <40% → subject wrong, A/B before email 2
- Email 3 click-through <5% → screenshots aren't selling, redo

---

## Week 5 - r/webdev + IndieHackers launch (2026-05-11 → 2026-05-17)

**Goal:** First high-stakes public launches on developer-adjacent platforms. CRS
is shipped and mentionable.

### Mon 2026-05-11

- [ ] **r/webdev Showcase thread** story post - dev-focused Template 2 variant,
      shorter, GitHub-style "show your work" tone. Verify the thread day is
      Monday in pre-flight file. **1h.**
- [ ] Weekly competitive watch (20 min).

### Tue 2026-05-12

- [ ] Monitor r/webdev post. Respond to every comment personally in first 4h.
- [ ] X/LinkedIn: "Show your work - PayShield is on r/webdev today" thread.

### Wed 2026-05-13

- [ ] **IndieHackers launch post.** Lead with the wedge story, drop both tools,
      tie to the build-in-public arc, CTA to waitlist. **2h.**
- [ ] Real-time comment replies all day.

### Thu 2026-05-14

- [ ] Continue comment seeding in core subs.
- [ ] X/LinkedIn: "IH post + numbers from yesterday" transparency post.

### Fri 2026-05-15

- [ ] Review IH metrics. If <50 upvotes after 24h, accept and move on.
- [ ] Begin drafting the Show HN post for Week 6 (Tue or Wed).

### Sat-Sun 2026-05-16 → 05-17

- [ ] Show HN post final draft. Test the link structure. Verify the tools work
      in incognito.

**Week 5 kill conditions:**

- r/webdev removed → never retry
- IH <50 upvotes after 24h → accept, move on

---

## Week 6 - Show HN (2026-05-18 → 2026-05-24)

**Goal:** Front-page top 30 → 1k+ visits → 50+ waitlist signups. This is the
single biggest pre-launch moment.

### Mon 2026-05-18

- [ ] Final Show HN pre-flight: tagline, first-comment founder story (4
      sentences), link structure. **2h.**
- [ ] Weekly competitive watch - **is any competitor about to post Show HN this
      week?** Especially the Swiss builder.

### Tue 2026-05-19 OR Wed 2026-05-20 - **SHOW HN LAUNCH DAY**

- [ ] **9am ET: Post "Show HN: free late-fee calculator + demand letter
      generator for freelancers"** on news.ycombinator.com. Title = product
      names, not pitch.
- [ ] **Stay available 9am-5pm ET.** Reply to every comment within 10 minutes.
- [ ] **30 min in:** X + LinkedIn amplification post "We're on Show HN today."
- [ ] **If buried within 90 min → accept, never retry same week.**
- [ ] **If front-page hit → postpone Week 7 PH prep by 2 days, milk the
      momentum.**

### Thu 2026-05-21

- [ ] Follow-up content: "What I learned from Show HN" X thread. Link to
      whichever tool got the most HN love.
- [ ] Continue reply responses on HN if the thread is still alive.

### Fri 2026-05-22

- [ ] Pull PostHog data: Show HN → tool → waitlist conversion rate. Compare to
      Reddit channels.
- [ ] Start writing the PH launch tagline + first comment.

### Sat-Sun 2026-05-23 → 05-24

- [ ] Prep for Week 7. Rest.

**Week 6 kill conditions:**

- Show HN <10 upvotes at 30 min → flagged, never retry this week

---

## Week 7 - PH prep (2026-05-25 → 2026-05-31)

**Goal:** Everything locked in for Tue 2026-06-02 launch.

### Mon 2026-05-25

- [ ] **Lock launch tagline + first comment** for PH. **1h.**
- [ ] Weekly competitive watch.

### Tue 2026-05-26

- [ ] **Cut 30-second product demo video.** Founder or freelancer. **4h.**

### Wed 2026-05-27

- [ ] **Build hunters list** - 10–15 people who commit to engaging on launch
      day. **2h.**
- [ ] **Submit PH listing** as scheduled for Tue 2026-06-02. **30 min.**

### Thu 2026-05-28

- [ ] **Soft-warn waitlist** of upcoming launch - 1 short email. **30 min.**

### Fri 2026-05-29

- [ ] **Review PostHog weeks 1-6.** Find the source + page combo with highest
      traffic + lowest waitlist conversion. Either fix the CTA or remove the
      funnel. **2h.**

### Sat-Sun 2026-05-30 → 05-31

- [ ] Final staging checks. Assets locked. Sleep.

---

## Week 8 - Product Hunt launch (2026-06-01 → 2026-06-07)

**Goal:** 100 new waitlist signups. Top 5 PoD. Convert ~10% within 14 days =
**10 paying customers from launch alone.**

### Mon 2026-06-01

- [ ] Dry run: every link, every form, every waitlist source tag. **2h.**
- [ ] Go to bed early.

### Tue 2026-06-02 - **🚀 PRODUCT HUNT LAUNCH DAY**

- [ ] **12:01am PT:** Listing goes live. Founder awake, first comment posted.
- [ ] **6am PT:** Email blast to entire waitlist + `source=*` segments. Subject:
      "We're live on Product Hunt (and the waitlist just unlocked)."
- [ ] **6am-6pm PT:** Founder available for every comment, every question.
- [ ] **9am, 12pm, 3pm, 6pm PT:** Staggered X + LinkedIn posts, each a different
      angle.
- [ ] **6pm PT:** "Thank you" post on PH if top 5, "we're still here" if not.
- [ ] Tue evening: Follow-up email to anyone who clicked but didn't sign up.

### Wed 2026-06-03

- [ ] Reply to every late comment on PH. Pull overnight metrics.
- [ ] X/LinkedIn: "Day after - here's what happened" transparency post.

### Thu-Fri 2026-06-04 → 06-05

- [ ] Convert waitlist → paying. Personal email to every high-signal signup.
      Target: 10 paying by end of week.

### Sat-Sun 2026-06-06 → 06-07

- [ ] **Retrospective.** What converted? What didn't? Build post-launch
      content/referral plan from the data.

---

## Things running continuously (every week of the plan)

| Cadence               | Task                                                                        | File ref                                       |
| --------------------- | --------------------------------------------------------------------------- | ---------------------------------------------- |
| Daily                 | r/freelance + r/freelanceWriters Template 1 comment seeding (20 min)        | `post-templates.md`                            |
| Daily from Wed Week 3 | X + LinkedIn post (daily during arc, 3x/wk after)                           | `marketing-next-steps.md` §Week 3 arc          |
| Mon weekly            | Competitive watch checklist (7 items, 20 min)                               | `competitor-watchlist.md` §Monitoring          |
| Mon weekly            | PostHog review - waitlist signups per day by source                         | `marketing-next-steps.md` §Tracking            |
| Ongoing               | Screenshot any DM asking about the tools - feeds Week 5 build-in-public arc | `reddit-entrepreneur-reply-draft.md` §Rules #5 |

---

## Kill switches (apply any week)

| Trigger                                     | Action                                        |
| ------------------------------------------- | --------------------------------------------- |
| Post removed in any sub                     | Modmail, **never repost**                     |
| Temp ban anywhere                           | 30-day comment-only on that account           |
| Tool events spike but waitlist flat         | Stop scaling traffic, fix post-tool CTA first |
| Two zero-signup posts in same sub           | Drop that sub from rotation                   |
| Founder posting fatigue                     | Drop X/LI to 3/week, never zero               |
| Competitor ships EU demand letter generator | Escalate immediately - pull Show HN forward   |
| Swiss builder posts Show HN in Week 5/6     | Delay PayShield Show HN by 1 week, re-plan    |

---

## Files to modify (ready for plan exit)

This plan is a standalone calendar file. No code changes required to execute it.
The execution artifacts already exist:

- **To paste:** `marketing_plan/reddit-entrepreneur-reply-draft.md` →
  r/Entrepreneur (Wed 04-08)
- **To write during pre-flight:** 11×
  `reddit-subreddits-payshield/results/verified/{slug}.md` (Thu 04-09)
- **To write during pre-flight:** `marketing_plan/research-pitch-draft.md` (Sat
  04-11) - research-based framing, not a fake horror story
- **To build during Week 4:** Client Risk Score feature - new file likely
  `src/lib/client-risk-score.ts` + Pro tier flag. Scope per
  `competitor-paystorm.md` §A.
- **To update weekly:** PostHog dashboard +
  `reddit-subreddits-payshield/results/week-{n}-log.md`

## Verification

The plan "works" if these gates are met:

1. **Wed 04-08 EOD:** r/Entrepreneur comment live, SC topped up, full re-run
   data captured
2. **End of Week 1 (Sun 04-19):** ≥10 comments live, 0 bans, ≥1 DM asking about
   the template
3. **End of Week 2 (Sun 04-26):** ≥1 story post with 50+ upvotes, first
   sanctioned link drop complete
4. **End of Week 4 (Sun 05-10):** Email nurture live, CRS shipped to Pro tier,
   3-email metrics meeting thresholds
5. **End of Week 6 (Sun 05-24):** Show HN complete, ≥1k visits logged
6. **Tue 06-02 PH launch:** ≥100 new waitlist signups
7. **Sun 06-07:** ≥10 paying customers converted from launch

Weekly review happens every **Monday morning** - pull PostHog numbers, check
kill switches, update the per-week log file.

---

## Notes / open items the user must decide this week

1. **PH launch day:** recommended **Tue 2026-06-02** (this plan assumes Tue).
2. **Reddit account:** founder main vs dedicated - recommended **founder main**.
3. **r/Invoicing Week 4 modmail test:** **decision blocked on Thu 04-09
   verification** - if dead, skip entirely.
4. **ScrapeCreators top-up:** **blocks the re-run and is the single cheapest
   unblocker** - do it Wed 04-08.
