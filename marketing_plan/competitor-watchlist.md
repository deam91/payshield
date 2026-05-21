# PayShield Competitive Watchlist

**Last updated:** 2026-04-08 **Scope:** Adjacent/emerging tools spotted during
the last30days research pass. Paystorm has its own dedicated gap analysis - see
`competitor-paystorm.md`. This file covers everything else worth monitoring.

---

## Watchlist summary

| # | Name                            | Signal                                                | Threat level             | Watch cadence       |
| - | ------------------------------- | ----------------------------------------------------- | ------------------------ | ------------------- |
| 1 | InvoiceFlow MCP                 | r/mcp launch 2026-04-07                               | Low                      | Weekly              |
| 2 | Ghost Client                    | @swayam1989 Contra submission 2026-03-27              | Low                      | Monthly             |
| 3 | Unnamed Swiss freelancer OS     | r/buildinpublic 2026-04-05                            | Medium                   | Weekly              |
| 4 | **Unnamed r/smeSingapore tool** | r/smeSingapore `1sdsv0t` late-invoice tool 2026-04-08 | Unknown (needs research) | Once, then classify |
| 5 | Paystorm                        | See `competitor-paystorm.md`                          | Low (different ICP)      | Weekly              |
| 6 | Upflow / Chaser                 | Established AR incumbents                             | Low (mid-market)         | Quarterly           |
| 7 | Bonsai / HoneyBook / Moxie      | Established freelance OS                              | Medium (same ICP)        | Monthly             |

**Bottom line:** No one in this list is a direct threat to the PayShield wedge
(EU statutory math + escalation engine for solo freelancers) today. The Swiss
builder is the one to watch because the ICP overlap is highest. Everything else
is either mid-market, too new, or too narrow.

---

## 1. InvoiceFlow MCP

**What it is:** An MCP-ecosystem tool announced in r/mcp on 2026-04-07. Pitched
as "AI invoice automation that predicts late payments and auto-reminds clients."

**Signal source:**

- Reddit: r/mcp post 2026-04-07 (0 points, 0 comments at time of capture - very
  low traction)

**Threat read:**

- **Low.** MCP-first distribution means the ICP is developers configuring
  Claude/Cursor integrations, not solo EU freelancers who want a web app. The
  overlap with PayShield's ICP is close to zero.
- Late-payment prediction is the only on-topic feature. No EU statutory math, no
  demand letter, no escalation engine, no small-claims integration.
- "MCP" as a distribution channel is a weak moat - the freelancers who'd benefit
  from late-payment tooling aren't running local MCP servers.

**What to copy:** Nothing yet. The prediction angle is already covered by the
"Client Risk Score" heuristic play we speced in `competitor-paystorm.md` //A.

**What to monitor:**

- Does the author pivot to a web product? (Would become a mid-priority overlap.)
- Does the post gain traction? (Would signal MCP-ecosystem demand for AR
  tooling.)
- Does the tool add EU legal logic? (Direct wedge collision - escalate.)

**Action:** No action this week. Re-check the Reddit post + search "InvoiceFlow"
weekly during the 8-week launch.

---

## 2. Ghost Client

**What it is:** An AI mobile app that helps freelancers identify risky clients.
Submitted to the @mobbin / Contra design challenge on 2026-03-27 by @swayam1989.

**Signal source:**

- X: @swayam1989 post 2026-03-27 (1 like)
- Contra submission (mobbin challenge)

**Threat read:**

- **Low.** This is a design-challenge submission, not a shipped product.
  Mobile-first + "client risk scoring" = interesting angle but there's no
  indication it's past the mockup stage.
- If it did ship, the overlap with PayShield would be narrow: Ghost Client =
  preventative risk scoring, PayShield = post-default escalation. Different
  sides of the same client lifecycle.

**What to copy:**

- The **"Ghost Client"** framing - naming risky-client detection as a
  first-class feature with a standalone brand name. This is a better marketing
  hook than PayShield's internal "Client Risk Score" label. Consider renaming
  the planned heuristic feature to "Ghost Alert" or similar for the Pro tier.
- The mobile-first framing is worth testing in landing page copy ("check a
  client from your phone before you start the project") even if PayShield stays
  web-first.

**What to monitor:**

- Does @swayam1989 ship anything public?
- Does any fork of the concept appear on Product Hunt?

**Action:** Borrow the naming convention for the planned client-risk feature.
Add "Ghost Alert" or similar to the Pro-tier roadmap in
`project_phase1_plan.md`. Re-check @swayam1989's feed monthly.

---

## 3. Unnamed Swiss freelancer OS

**What it is:** A solo founder in Switzerland is building what they describe as
"the tool I wished existed as a freelancer." Posted a 4-month progress update in
r/buildinpublic on 2026-04-05.

**Signal source:**

- Reddit: r/buildinpublic 2026-04-05 (1 point, 1 comment)

**Threat read:**

- **Medium - highest in this watchlist.** The ICP overlap is explicit: solo
  freelancer building for solo freelancers, EU geography (Switzerland is non-EU
  but EFTA, uses EUR-adjacent pricing expectations, and Swiss freelancers suffer
  the same late-payment pain as EU autónomos).
- 4 months of build-in-public is a real runway. By the time PayShield launches
  (~4 weeks from now), this person will have 5 months of compounding audience
  momentum on r/buildinpublic.
- Unknown: whether their scope includes late-payment math, demand letters, or
  escalation. If it does, this is the nearest direct competitor with a similar
  asymmetric positioning (founder voice, build-in-public distribution).

**What to copy:**

- The 4-month build-in-public cadence is already on the PayShield plan (Week 3-8
  arc). Confirmation this works in the freelancer niche.
- Study their post framing and hook structure before Week 3 launch of the
  PayShield arc.

**What to monitor:**

- Read the actual r/buildinpublic post in full. Get the builder's X handle.
  Follow quietly.
- Check r/buildinpublic weekly for new updates.
- Track whether they launch on Product Hunt or Show HN in the next 4 weeks
  (would force PayShield to adjust the Week 6–8 launch window).
- **Critical signal:** if they ship a demand-letter generator or EU statutory
  calculator, escalate immediately. That's the only scenario where they become a
  direct collision.

**Action:**

- **This week:** Read the r/buildinpublic post in full, save their X handle to
  this file, subscribe to their feed. Do not engage publicly until after
  PayShield's own Week 3 arc begins - avoid signaling to them that we exist.
- **Week 3:** Review their post cadence. If they're posting every day and
  getting 100+ impressions/day, compare hooks and refine the PayShield arc.
- **Week 6 (Show HN):** Verify they haven't already posted a Show HN in the same
  week.

---

## 4. Unnamed r/smeSingapore tool (NEW - 2026-04-08)

**What it is:** Unknown. A tool for late invoice payments, posted in
r/smeSingapore thread `1sdsv0t`. Surfaced during the 2026-04-08 `/last30days`
re-run pass while researching Week 1 comment-seeding targets.

**Signal source:**

- Reddit: r/smeSingapore post `1sdsv0t` 2026-04-08
  (`https://www.reddit.com/r/smeSingapore/comments/1sdsv0t/`)

**Threat read:**

- **Unknown - needs 15 min of research before classifying.** Singapore is a
  viable English-language APAC market with solid B2B payment discipline norms
  and their own late-payment conventions. If it's a local play with
  Singapore-specific statutory framing, threat is low (wrong geography). If it's
  a broader freelancer tool pretending to be local, threat could be medium.

**What to do before next weekly review:**

- Read the thread. Identify the tool, the founder, whether they have a landing
  page, and whether they frame around statutory math, demand letters, or just
  reminders.
- If the tool matches any of: (a) EU statutory math, (b) demand letter
  generator, (c) escalation engine → escalate to a dedicated row in this file
  with a full gap analysis.
- Otherwise: log one line of context and move on.

**Action:** Spend 15 min on this in the next competitor-watch Monday
(2026-04-13).

---

## 5. Paystorm

Covered fully in `competitor-paystorm.md`. Not duplicating here. Key reminder:
they are **not** a freelancer tool (mid-market AR for accounting firms,
$29–$199/mo, requires QuickBooks/Xero). They only become a direct threat if they
add a Bonsai-style freelancer tier or drop the QB/Xero dependency.

**Cross-reference:** Any Paystorm-related update goes into
`competitor-paystorm.md` under the "Competitive watch" section, not here.

---

## 5. Upflow / Chaser / Satago / Gaviti

**What they are:** Established AR automation tools for mid-market. Upflow
(France, €€€) and Chaser (UK, £) are the two worth knowing about; Satago is UK
SME-focused; Gaviti is US enterprise.

**Threat read:**

- **Low.** None of them target solo freelancers. All are seat-priced,
  integration-heavy, and require an accounting system (Xero/QB/NetSuite). Their
  cheapest tier starts well above €50/mo.
- Their content marketing, however, owns a lot of the "late payment" SEO real
  estate in English. This is a content-strategy consideration, not a product
  threat. PayShield's EU-statute content cluster (planned in
  `competitor-paystorm.md` //C) needs to out-specialize them on
  jurisdiction-specific long-tail queries where their generic content can't
  rank.

**Action:** Benchmark their pricing pages and comparison content once before
Week 5 (IndieHackers + r/webdev launch). Not a weekly check.

---

## 6. Bonsai / HoneyBook / Moxie

**What they are:** Established all-in-one freelancer OSes. Bonsai is the closest
ICP overlap (solo freelancers, $25–$79/mo, contracts + invoicing + tasks).
HoneyBook is creative-vertical focused. Moxie is newer, smaller, similar scope.

**Threat read:**

- **Medium on ICP, low on wedge.** Bonsai specifically is what PayShield gets
  compared to head-to-head. However, **none of them run EU statutory math**,
  generate jurisdiction-aware demand letters, or have a 5-stage escalation
  engine. They're invoice + reminder tools, not escalation tools.
- This is why the PayShield pitch is "Bonsai for the freelancer who actually
  gets stiffed" - the wedge is the gap Bonsai doesn't fill.

**What to copy:**

- Bonsai's onboarding flow (especially their proposal → contract → invoice
  handoff). They've been iterating for 8+ years; the UX is benchmark-worthy.
- Their pricing page structure (plan comparison matrix) for the PayShield
  pricing page.

**What to monitor:**

- Does Bonsai add EU statutory calculations or demand letter generation? (Direct
  wedge collision.)
- Does HoneyBook expand internationally with EU-specific features? (Same.)
- Pricing changes on the entry tier.

**Action:** Already covered in `launch-marketing-plan.md` //4. Revisit Bonsai's
product page once every 4 weeks during the 8-week launch. No weekly monitoring
needed.

---

## Monitoring checklist (weekly - every Monday morning)

Copy this into the weekly launch-plan review:

- [ ] Check r/mcp for new InvoiceFlow MCP posts
- [ ] Check r/buildinpublic for Swiss builder's latest update + their X handle
- [ ] Scan paystorm.ai pricing + features page for changes
- [ ] Check @paystorm_ai on X for product announcements
- [ ] Google SERP check: `"late payment" freelance tool 2026` - are any new
      tools ranking?
- [ ] Product Hunt "launching soon" + new launches in freelance/invoicing
      categories
- [ ] Hacker News "new" feed filter on invoice/freelance/AR keywords

If any two of these return a signal in the same week, spend 30 minutes on
targeted research. If a direct wedge collision is detected (EU statutory math,
demand letters, small-claims integration), escalate to an immediate strategy
review.

---

## The strategic read

None of these competitors threaten the PayShield wedge today. The wedge - EU
statutory math + demand letter generator + 5-stage escalation engine +
small-claims path - is defensible against every tool on this list because each
of them is one of:

1. **Wrong ICP** (Paystorm, Upflow, Chaser, Gaviti - mid-market AR)
2. **Wrong scope** (InvoiceFlow MCP - developer tool; Ghost Client -
   pre-engagement risk only)
3. **Wrong jurisdiction focus** (Bonsai, HoneyBook - US-first, no EU legal
   logic)
4. **Wrong stage** (Swiss builder - still in build-in-public, not shipped)

The only scenario that forces a plan change is one specific move: **any of them
shipping a jurisdiction-aware demand letter generator as a free tool**. That's
the uncopiable hook and losing it first is the single biggest launch risk. Ship
Week 6 Show HN on schedule even if it's rough - the demand letter generator's
"first mover" position in SEO + HN search is the moat.
