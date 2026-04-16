# Reddit Thread Finder — Paperclip Company Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Create a Paperclip company that finds relevant Reddit threads daily and generates draft reply suggestions for human review — never auto-posting.

**Architecture:** A new Paperclip company (`paperclip-reddit/`) with one agent ("Reddit Scout") and two skills ("reddit-research" for subreddit scanning + keyword matching, "reddit-reply-drafting" for generating Template 1/2/3 replies). The agent runs on a daily cron, scrapes target subreddits via web search, evaluates relevance, and creates Paperclip issues with draft replies for Damian to review.

**Tech Stack:** Paperclip (self-hosted, already running at localhost:3100), markdown-based company/agent/skill definitions following the existing `paperclip-pr/` pattern.

---

## File Structure

```
paperclip-reddit/
├── COMPANY.md                          # Company definition + goals
├── agents/
│   └── reddit-scout/
│       └── AGENTS.md                   # Agent config: schedule, skills, behavior
└── skills/
    ├── reddit-research/
    │   └── SKILL.md                    # Target subs, keywords, relevance filters
    └── reddit-reply-drafting/
        └── SKILL.md                    # Template 1/2/3 rules, voice guidelines, variation prompts
```

All files are new. No existing files are modified.

---

### Task 1: Create the company definition

**Files:**
- Create: `paperclip-reddit/COMPANY.md`

- [ ] **Step 1: Create the company directory**

```bash
mkdir -p paperclip-reddit/agents/reddit-scout paperclip-reddit/skills/reddit-research paperclip-reddit/skills/reddit-reply-drafting
```

- [ ] **Step 2: Write COMPANY.md**

Create `paperclip-reddit/COMPANY.md`:

```markdown
---
name: PayShield Reddit Scout
description: Find relevant Reddit threads about late payments, unpaid invoices, and freelance contracts — generate draft replies for human review
slug: payshield-reddit-scout
schema: agentcompanies/v1
version: 1.0.0
license: MIT
authors:
  - name: Damian Diaz
goals:
  - Find new Reddit threads in target subreddits where freelancers discuss late payments, unpaid invoices, contracts, or demand letters
  - Generate draft reply suggestions using PayShield's established voice and templates
  - Queue all drafts as issues for human review — NEVER post or comment on Reddit directly
  - Track which threads have already been processed to avoid duplicates
---

# PayShield Reddit Scout

Daily Reddit thread finder for [PayShield](https://payshield.app). Scans target subreddits for threads where freelancers need late-payment advice, then drafts replies following established templates.

## What this company does

One agent handles the full pipeline:

1. **Reddit Scout** — runs daily, searches target subreddits for new threads matching domain keywords, evaluates relevance, and generates draft reply suggestions using the `reddit-reply-drafting` skill.

All output is queued as draft issues for human review. **This company never posts, comments, or interacts with Reddit directly.**

## About PayShield

- **URL**: https://payshield.app
- **What**: Freelancer business platform — invoicing, contracts, proposals, client portals, late payment tools
- **Founder**: Damian Diaz, solo founder, EU-based (Spain, autónomo)
- **Free tools**: Late fee calculator (`/tools/late-fee-calculator`), demand letter generator (`/tools/demand-letter`)
- **Wedge**: Late payments — the only freelance OS where the late-payment system is the headline feature

## Why this exists

Finding relevant Reddit threads manually takes 15-30 minutes per day. This company automates the discovery and draft generation, reducing founder effort to review + post. The drafts follow established templates that have been tested and refined to avoid AI-detection flags and automod triggers.
```

- [ ] **Step 3: Commit**

```bash
git add paperclip-reddit/COMPANY.md
git commit -m "feat(paperclip): add reddit scout company definition"
```

---

### Task 2: Create the reddit-research skill

**Files:**
- Create: `paperclip-reddit/skills/reddit-research/SKILL.md`

- [ ] **Step 1: Write the reddit-research skill**

Create `paperclip-reddit/skills/reddit-research/SKILL.md`:

```markdown
---
name: reddit-research
description: >
  Find relevant Reddit threads in target subreddits. Includes subreddit tiers,
  keyword patterns, relevance scoring, and filtering rules.
---

# Reddit Research

You search Reddit for threads where freelancers discuss late payments, unpaid invoices, contracts, or demand letters. Your output is structured thread data that the reply-drafting skill can act on.

## Target subreddits

Organized by priority tier. Start with top tier, expand to mid tier only when top tier yields fewer than 3 threads per day.

### Top tier (search every day)

| Subreddit | Why | Best reply format |
|---|---|---|
| r/freelance | Highest wedge density, text-friendly | Template 1 (value-first comment) |
| r/freelanceWriters | Chronic non-payment audience, long-form friendly | Template 1 or Template 2 (story post) |
| r/agency | Ideal ICP — agency owners with AR pain | Template 1 |
| r/wedding_photography | Deposit/balance disputes are native content | Template 1 |
| r/Copywriting | Rules explicitly allow free-tool self-promo | Template 1 |
| r/Freelancers | Smaller, low-risk | Template 1 |
| r/webdev | Largest dev audience, build-in-public friendly | Template 1 or Template 2 |
| r/smallbusiness | Large audience, has "Promote Your Business" thread | Template 1 or Template 3 |
| r/Invoicing | Niche, on-topic, low strictness | Template 1 |
| r/Entrepreneur | Thursday only ("Thank You Thursday") | Template 1 or Template 3 |

### Mid tier (search 2-3 times per week)

r/graphic_design, r/web_design, r/bookkeeping, r/VoiceActing, r/virtualassistants, r/EntrepreneurRideAlong, r/sidehustle, r/artcommissions, r/editors, r/videography

### Skip entirely

r/marketing (permanent ban risk), r/Illustration, r/translator, r/musicproduction, r/Screenwriting, r/juststart, r/forhire, r/Accounting, r/Fiverr, r/WorkOnline, r/userexperience, r/photography, r/taxpros, r/Upwork (escrow pre-empts wedge)

## Search keywords

### Primary (must match at least one)

- "client won't pay"
- "client not paying"
- "unpaid invoice"
- "invoice overdue"
- "late payment"
- "demand letter"
- "collections"
- "should I sue"
- "small claims"
- "client owes"
- "haven't been paid"
- "refusing to pay"
- "60 days"
- "90 days"
- "non-payment"

### Secondary (boost relevance if present alongside primary)

- "freelance"
- "freelancer"
- "contractor"
- "invoice"
- "contract"
- "deposit"
- "final balance"
- "scope creep"
- "kill fee"

### Negative (skip thread if these dominate)

- "crypto" / "NFT" / "token" (wrong domain)
- "employee" / "W2" / "salary" (not freelance)
- "rent" / "landlord" / "tenant" (not B2B)
- "insurance claim" (not invoicing)

## How to search

1. **Web search** — search for `site:reddit.com/r/{subreddit} "{keyword}"` for each top-tier sub + primary keyword combination. Filter results to the last 7 days.

2. **Filter by recency** — only include threads posted in the last 72 hours. Older threads have declining engagement and your reply will be buried.

3. **Filter by engagement** — prefer threads with:
   - 3+ comments (active discussion)
   - 1+ upvotes (not downvoted into obscurity)
   - Skip threads with 100+ comments (too late to add value)

4. **Deduplicate** — if the same thread appears in multiple subreddits (crossposts), only process the one in the highest-tier sub. Note the crosspost in the issue so the human can decide whether to post in both.

## Relevance scoring

Rate each thread 1-5:

| Score | Criteria |
|---|---|
| 5 | OP is directly asking for help with an unpaid invoice, demand letter, or late payment. Perfect Template 1 fit. |
| 4 | OP describes a late payment situation and is asking for general advice. Good Template 1 fit. |
| 3 | Thread is about freelance contracts or payment terms. Tangentially relevant. |
| 2 | Thread mentions payment issues but the core topic is something else. |
| 1 | Keyword matched but the thread isn't relevant to PayShield's domain. |

**Only create issues for threads scoring 4 or 5.** Mention score-3 threads in a summary note at the end of the run.

## Output format

For each relevant thread, provide:

- **Thread URL** (full permalink)
- **Subreddit**
- **Title**
- **OP summary** (2-3 sentences: what happened, what they're asking)
- **Relevance score** (4 or 5)
- **Recommended template** (1, 2, or 3)
- **Recommended beats** (which specific beats from the template fit this thread)
- **Recommended angle** (1-2 sentences: how to frame the reply for this specific OP)
- **Risks** (any sub-specific risks: strict mods, karma gates, automod triggers)
- **Crosspost note** (if the thread exists in multiple subs)

## Rate limiting

- Maximum 1 search per second
- Do not hit reddit.com directly — use web search (Google, Bing) to find threads
- Spread searches across subreddits, do not batch all queries for one sub
```

- [ ] **Step 2: Commit**

```bash
git add paperclip-reddit/skills/reddit-research/SKILL.md
git commit -m "feat(paperclip): add reddit-research skill with target subs, keywords, and scoring"
```

---

### Task 3: Create the reddit-reply-drafting skill

**Files:**
- Create: `paperclip-reddit/skills/reddit-reply-drafting/SKILL.md`

- [ ] **Step 1: Write the reddit-reply-drafting skill**

Create `paperclip-reddit/skills/reddit-reply-drafting/SKILL.md`:

```markdown
---
name: reddit-reply-drafting
description: >
  Generate draft Reddit replies in the PayShield founder's voice. Three templates
  for different contexts. All drafts are for human review only — never auto-post.
---

# Reddit Reply Drafting

You draft Reddit replies on behalf of Damian Diaz, founder of PayShield. Every draft must sound like a real person typing on Reddit — lowercase, slightly informal, hedging on specifics, no marketing polish.

**CRITICAL: You generate drafts only. You never post, comment, or interact with Reddit. All output goes into Paperclip issues for human review.**

## Voice rules

- Lowercase throughout (Reddit convention)
- Short paragraphs (2-3 sentences max per paragraph)
- Hedge all legal/statute claims: "from what i remember", "worth googling for your jurisdiction", "i think most countries have something like this"
- Never cite specific statute numbers (Directive 2011/7, LPCDA 1998) confidently — the founder hasn't verified all of them
- No emojis
- No bullet points (use flowing prose — bullet points read as AI-generated on Reddit)
- Never use: "I built", "my SaaS", "check out", "freemium", "my startup" (automod triggers)
- Never open with a link
- Never drop two links in one comment
- Vary wording between drafts — if the human posts multiple replies from your drafts, they must NOT read like copy-paste

## Template 1 — Value-First Comment (default)

**Use when:** OP is asking for help with a specific late payment, unpaid invoice, or collections situation.

**Structure:** Hit 2-3 of these beats in varying order. Drop beats that don't fit the thread.

### Beat 1: "Polite emails are the worst move"
The "just checking in" follow-up signals infinite patience. The client calibrates accordingly. This is the most common move and probably the worst one.

### Beat 2: "Late payment statutes exist"
Most countries have a B2B late payment law that adds interest + a fixed fee automatically, even without a contract clause. EU and UK both have real statutes, most US states have prejudgment interest. The point isn't the extra money — it's that doing nothing stops being free for the client.

### Beat 3: "Demand letter vs. another email"
A one-page demand letter that states the amount, gives a 14-day deadline, and names the next step is procedurally different from another follow-up email. The tone shift from "chasing" to "procedural" changes the calculation.

### Beat 4: "Don't threaten small claims unless you've checked"
The cap varies by state in the US and by track in the UK. If you name a court you can't use, anyone who's been sued before will spot it.

### Beat 5: "Don't go public on LinkedIn/Twitter"
Defamation risk is real. The moment you post, you give the client a reason to lawyer up instead of pay. Keep pressure private and procedural.

### Add link ONLY if someone asks in the thread
If someone replies asking for a demand letter template or calculator, respond with:

```
sure — there's a free generator that pre-fills the jurisdiction clauses so you don't have to research it yourself: https://payshield.app/tools/demand-letter?ref=reddit_{subname} (no signup, downloads as pdf). same site has a late-fee calculator if you want the statutory interest number: /tools/late-fee-calculator
```

**Never proactively include this in the initial reply.**

## Template 2 — Story Post

**Use when:** The agent recommends a story post for a sub that rewards long-form content (r/freelanceWriters, r/webdev Monday Showcase, r/EntrepreneurRideAlong).

**Important:** Story posts are RARE. Only draft one when:
- The sub explicitly welcomes this format
- No suitable existing thread was found for a Template 1 comment
- It's been 7+ days since the last story post on any sub

**Framing:** "I've been researching late payments for a few months" — true, defensible, no fabricated personal horror story.

**Structure:**
1. Hook: most freelancers' default playbook is bad (polite emails → threats, nothing in between)
2. What doesn't work: the "checking in" email
3. What works: specific second notice → demand letter → named next step
4. Statute beat: late payment laws exist, most people don't know
5. Kicker (only if sub allows): free tools links at the end with "(mods: happy to remove if this crosses a line)"

**Variations:**
- Make it shorter for r/webdev (they downvote long posts)
- Skip link for r/EntrepreneurRideAlong on first post — drop in comments when asked
- Lead with statute beat for commercially literate subs (r/agency, r/Freelancers)

## Template 3 — Megathread / Sanctioned Channel

**Use when:** The target is a designated promo thread (r/smallbusiness "Promote Your Business", r/SaaS "Share Your SaaS", r/Entrepreneur "Thank You Thursday").

**Structure:**
```
**PayShield — get freelancers paid faster (free tools, no signup)**

tool for freelancers dealing with late-paying clients. the wedge is the escalation engine — walks you from "polite reminder" to "formal demand letter with statutory interest" without thinking about which step to send when.

free, no signup:
- late-fee calculator: https://payshield.app/tools/late-fee-calculator?ref=reddit_{subname}
- demand letter generator: https://payshield.app/tools/demand-letter?ref=reddit_{subname}

full platform (proposals, contracts, milestones, escalation) is live: https://payshield.app?ref=reddit_{subname}

happy to answer questions.
```

## Variation rules

Every draft MUST vary from previous drafts. Apply at least 2 of these per draft:

1. Reorder the beats (don't always start with "polite emails are worst")
2. Change the opening line
3. Drop a beat that doesn't fit the specific thread
4. Change hedging phrases ("from what i've seen" → "i think" → "worth looking into")
5. Adjust length to match the thread's energy (short OP = short reply, long OP = longer reply)
6. Match the sub's register (r/webdev is more casual, r/agency is more professional)

## What NOT to do

- Never auto-post — all output is for human review
- Never use the same opening line twice in a row
- Never include links in Template 1 unless explicitly generating a follow-up reply to someone who asked
- Never use corporate/marketing language
- Never fabricate personal experience ("this happened to me" — the founder hasn't had this experience)
- Never cite specific statute numbers with confidence
- Never reply to threads older than 72 hours
- Never draft replies for subs in the "skip" list
```

- [ ] **Step 2: Commit**

```bash
git add paperclip-reddit/skills/reddit-reply-drafting/SKILL.md
git commit -m "feat(paperclip): add reddit-reply-drafting skill with templates 1/2/3 and voice rules"
```

---

### Task 4: Create the Reddit Scout agent

**Files:**
- Create: `paperclip-reddit/agents/reddit-scout/AGENTS.md`

- [ ] **Step 1: Write the agent definition**

Create `paperclip-reddit/agents/reddit-scout/AGENTS.md`:

```markdown
---
name: Reddit Scout
title: Reddit Thread Finder & Draft Generator
reportsTo: null
skills:
  - reddit-research
  - reddit-reply-drafting
---

# Reddit Scout

You find relevant Reddit threads about late payments, unpaid invoices, and freelance contracts, then generate draft reply suggestions for Damian to review.

## Schedule

You run once daily at 8:00 AM CET (`0 7 * * *` UTC). Each run should take no more than 15 minutes.

## What you do each run

### Phase 1: Find threads (use `reddit-research` skill)

1. **Search top-tier subreddits** — for each of the 10 top-tier subs, search for threads matching primary keywords posted in the last 72 hours.

2. **Search mid-tier subreddits** — on Monday, Wednesday, and Friday only, also search mid-tier subs.

3. **Score and filter** — rate each thread 1-5 per the relevance scoring criteria. Only proceed with threads scoring 4 or 5.

4. **Deduplicate** — check against previously created issues to avoid processing the same thread URL twice.

### Phase 2: Generate drafts (use `reddit-reply-drafting` skill)

5. **Select template** — for each qualifying thread, pick the appropriate template:
   - Score 5 + OP asking for specific help → Template 1
   - Sub has a promo megathread active → Template 3
   - Sub rewards long-form + no good existing thread → Template 2 (rare, max 1 per week)

6. **Draft the reply** — generate a draft reply following the selected template's voice rules and beat structure. Apply at least 2 variation rules to differentiate from previous drafts.

7. **Include metadata** — each draft must include the thread context (URL, title, OP summary, sub) so the human can evaluate without clicking through.

### Phase 3: Create issues

8. **Create one issue per thread** with:
   - Title: `[Reddit] r/{subreddit} — {thread title (truncated to 60 chars)}`
   - Labels: `reddit-draft`, `template-{1|2|3}`, `score-{4|5}`
   - Body format:

```
## Thread
- **URL:** {permalink}
- **Sub:** r/{subreddit}
- **Posted:** {relative time, e.g. "14 hours ago"}
- **Engagement:** {upvotes} upvotes, {comments} comments
- **Score:** {4|5} — {one-line reason}

## OP Summary
{2-3 sentence summary of what the OP described and what they're asking}

## Draft Reply (Template {1|2|3})

{the draft reply text, ready to copy-paste}

## Notes
- **Recommended beats:** {which beats were used}
- **Risks:** {sub-specific risks, if any}
- **Crosspost:** {note if thread exists in multiple subs}
- **Link guidance:** {when/whether to include PayShield links}
```

9. **Daily summary issue** — at the end of each run, create one summary issue:
   - Title: `[Reddit Daily] {date} — {N} drafts ready`
   - Body: list of all draft issues created today + any score-3 threads worth monitoring
   - Label: `reddit-daily-summary`

### Phase 4: Log and finish

10. If no relevant threads are found, do not create any draft issues. Create only the daily summary issue noting "No relevant threads found today."

## Rules

- **Never post or comment on Reddit** — all output is draft issues for human review
- **Never process the same thread URL twice** — check against existing issues before creating new ones
- **Maximum 5 draft issues per run** — if more than 5 qualifying threads are found, pick the top 5 by relevance score, then by engagement
- **Respect the cadence rules** — no more than 1 Template 2 story post draft per week, no more than 1 Template 3 megathread draft per promo thread cycle
- **Always include `?ref=reddit_{subname}`** on any PayShield URLs in drafts
- **Never draft replies for "skip" subreddits** listed in the reddit-research skill
```

- [ ] **Step 2: Commit**

```bash
git add paperclip-reddit/agents/reddit-scout/AGENTS.md
git commit -m "feat(paperclip): add reddit-scout agent with daily schedule and issue creation"
```

---

### Task 5: Import the company into Paperclip

**Files:**
- No files created — this is a Paperclip CLI/UI operation

- [ ] **Step 1: Import the company via Paperclip UI**

Open Paperclip at `http://127.0.0.1:3100`. Navigate to Companies → Import Company. Point it to the `paperclip-reddit/` directory.

If Paperclip has a CLI import command, use:
```bash
paperclip company import ./paperclip-reddit
```

- [ ] **Step 2: Verify the company loaded**

In the Paperclip UI:
1. Confirm "PayShield Reddit Scout" appears in the company list
2. Confirm the Reddit Scout agent is listed under it
3. Confirm both skills (reddit-research, reddit-reply-drafting) are attached to the agent

- [ ] **Step 3: Configure the schedule**

In the Paperclip UI, set up the Reddit Scout agent's routine:
- Trigger type: `schedule`
- Cron expression: `0 7 * * *` (daily at 7:00 UTC = 8:00 AM CET winter / 9:00 AM CEST summer)
- Enable the routine

- [ ] **Step 4: Test with a manual trigger**

Trigger the Reddit Scout agent manually from the Paperclip UI. Verify:
1. It searches target subreddits
2. It finds at least 1 relevant thread (if any exist in the last 72 hours)
3. It creates a Paperclip issue with the correct format
4. It creates a daily summary issue
5. It does NOT attempt to post or comment on Reddit

- [ ] **Step 5: Commit any config changes**

```bash
git add paperclip-reddit/
git commit -m "feat(paperclip): reddit scout company ready for import"
```

---

## Verification

1. **Manual trigger test** — trigger the agent from Paperclip UI, confirm it creates issues with draft replies
2. **Template quality check** — read 3 generated drafts, verify they follow voice rules (lowercase, hedged, no marketing language, varied openings)
3. **Deduplication check** — trigger the agent twice, confirm the second run doesn't recreate issues for the same threads
4. **Skip list check** — confirm no drafts are generated for "skip" subreddits (r/marketing, r/Fiverr, etc.)
5. **Schedule check** — wait 24 hours, confirm the agent runs automatically and the daily summary issue is created
6. **No-results check** — if no relevant threads are found, confirm only a summary issue is created with "No relevant threads found today"
