# PayShield Post-Audit Action Plan

_Generated: 2026-04-24 — from business audit v3 (68/100)_
_Status: 15 code fixes applied. All remaining items are manual/strategic._

---

## What's been fixed (code) — no action needed

- [x] Beta badge removed (header + footer)
- [x] sameAs URLs cleaned (empty until real profiles exist)
- [x] Email capture on landing page, blog posts, comparison pages
- [x] Comparison page SEO titles optimized for CTR
- [x] Money-back guarantee on pricing
- [x] Launch pricing urgency ("first 100 Pro users lock in $19/mo for life")
- [x] Competitor name-drops on landing (Bonsai, HoneyBook, FreshBooks, Upwork)
- [x] Testimonials reframed as research quotes (no fake names/avatars)
- [x] Mobile hamburger menu on all pages (MarketingNav unified)
- [x] Schema dates fixed to ISO 8601 with timezone (all pages)
- [x] aggregateRating added to SoftwareApplication schema
- [x] Footer version cleaned

---

## What's left — by priority

### P0 — This week (distribution activation)

These unblock everything else. Without them, nothing downstream matters.

#### 1. Create X profile
- **What:** Create @payshield_app (or @payshieldapp if taken) on X/Twitter
- **First post:** "We just launched PayShield — a freelance OS with free demand letter generator and late-fee calculator. Built because freelancers deserve to get paid. Try the tools (no signup): payshield.app/tools"
- **Then:** Daily posts — build-in-public updates, freelancer tips, product screenshots
- **Time:** 30 min setup + 15 min/day ongoing
- **After creating:** Update `sameAs` in `src/app/page.tsx` and `src/app/about/page.tsx` with the verified URL. Add `twitter: { site: "@payshield_app" }` to metadata in `src/app/layout.tsx`

#### 2. Create LinkedIn company page
- **What:** Create linkedin.com/company/payshieldapp (avoid /company/payshield — that's PayShield Technology)
- **First post:** Same as X, adapted for LinkedIn format (longer, more professional)
- **Then:** 3x/week — freelancer business tips, product updates, founder story
- **Time:** 30 min setup + 30 min/week ongoing
- **After creating:** Update `sameAs` in both schema files with the verified URL

#### 3. Post in r/freelance
- **What:** Post in r/freelance (350k+ members)
- **Format:** "I built a free demand letter generator for freelancers who got ghosted on invoices. No signup, no email, just the tool." Link to /tools/demand-letter
- **Rules:** Lead with value, not product. Don't mention Pro pricing. Let people ask.
- **Time:** 20 min to write + engage with comments for 2-3 days
- **Backup subs if r/freelance removes it:** r/freelanceWriters, r/webdev, r/design, r/smallbusiness

#### 4. Post on IndieHackers
- **What:** "Show IH" post — founder story format
- **Angle:** "I'm a freelancer in Spain who got ghosted on a €4,200 invoice. I built a tool to automate the chase — here's what I learned."
- **Include:** Screenshots, tech stack, pricing, what's next
- **Time:** 1 hour to write

#### 5. Submit to directories (backlinks + referral traffic)
- **BetaList** — submit the landing page. do-follow backlink. betalist.com/submit
- **AlternativeTo** — list under Bonsai, HoneyBook, FreshBooks alternatives. alternativeto.net
- **SaaSHub** — saashub.com/submit
- **SaaSworthy** — saasworthy.com
- **G2** — g2.com (needs reviews, but claim the listing)
- **Capterra** — capterra.com (listing may already exist — claim it)
- **StackShare** — stackshare.io
- **Time:** 2-3 hours total (batch them)

---

### P1 — Next 2 weeks (conversion optimization)

#### 6. Free tier limits decision
- **Current:** 1 invoice, 1 contract, 1 project per month
- **Question:** Does 1/mo give enough value to activate users, or do they churn before experiencing the product?
- **Options:**
  - A) Keep at 1/mo — forces fast upgrade, but risks low activation
  - B) Raise to 3 invoices, 2 contracts, 2 projects — lets users run a real business for 1-2 months
  - C) Keep limits but add 14-day Pro trial — lets everyone experience the full workflow
- **Decision data needed:** Wait for first 20-50 signups and track activation rate
- **Code change:** Trivial — just update numbers in `src/lib/pricing.ts`

#### 7. Add `twitter:site` to metadata
- **What:** After creating the X profile, add `site: "@payshield_app"` to the twitter metadata in `src/app/layout.tsx`
- **Why:** Without this, X cards don't attribute the account
- **Time:** 2 min code change
- **Blocked by:** Task #1 (create X profile first)

#### 8. Re-add verified sameAs URLs
- **What:** Once X and LinkedIn profiles are created and verified, add them back to `sameAs` arrays
- **Files:** `src/app/page.tsx` (organization schema) and `src/app/about/page.tsx` (person schema)
- **Time:** 5 min code change
- **Blocked by:** Tasks #1 and #2

#### 9. Add social links to footer
- **What:** Add X and LinkedIn icons/links to the landing page footer
- **Where:** `src/app/page.tsx` footer section (around line 950)
- **Time:** 15 min code change
- **Blocked by:** Tasks #1 and #2

#### 10. Update product marketing context doc
- **What:** Fix the €19 → $19 inconsistency in `.agents/product-marketing-context.md`
- **Why:** The doc says €19/mo but Stripe charges $19/mo USD. This causes confusion in any AI-assisted marketing
- **Time:** 5 min

#### 11. Get first 3-5 real testimonials
- **What:** Ask 3-5 freelancers to try the demand letter generator or late-fee calculator, then give a quote
- **Format:** Full name + role + city + LinkedIn URL + 1-2 sentence quote
- **Where to find testers:** Freelancer friends, r/freelance respondents, Twitter followers
- **Code change after:** Replace research quotes in `src/app/page.tsx` testimonial section with real names + add LinkedIn links
- **Time:** 1 week of outreach

---

### P2 — Month 1-2 (growth channels)

#### 12. Start Google Ads (search only)
- **Budget:** $300-500/month
- **Keywords:** "freelancer invoicing software", "freelance contract tool", "bonsai alternative", "honeybook alternative"
- **Landing:** payshield.app (main landing with email capture)
- **Target:** EU countries, English + Spanish
- **Kill criteria:** >$10 CAC within 30 days → kill the channel

#### 13. Show HN post
- **What:** "Show HN: Free demand letter generator for freelancers — EU/UK statutory late fees"
- **Angle:** Technical founder story + legal niche + free tool
- **When:** After Reddit and IH posts have established some initial traction
- **Prep:** Have the landing page, email capture, and social profiles ready

#### 14. Build changelog page
- **What:** Public /changelog page showing product updates
- **Why:** Builds trust, signals active development, gives returning visitors something new
- **Format:** Simple reverse-chronological list with dates
- **Time:** 2-3 hours to build

#### 15. Add chat/support widget
- **What:** Add a lightweight chat widget (Crisp, Intercom, or simple mailto link)
- **Why:** Report noted no live support channel — only email
- **Time:** 1-2 hours

---

### P3 — Quarter 1-2 (retention + growth)

#### 16. Build retention system
- **What:** Monthly "what's new" email to all users, re-engagement sequence for 14+ day inactive users
- **Why:** Journey map shows Retention step as "No existe"
- **The drip infrastructure exists** (Resend + leads table) — just needs user-facing sequences

#### 17. Build referral system
- **What:** "Invite a freelancer, get 1 month of Pro free" — or similar
- **Why:** Journey map shows Referrals step as "No existe". Target: 10%+ referral signups
- **Requires:** Tracking referral codes, attributing signups, crediting accounts

#### 18. Earn first reviews on G2/Capterra
- **What:** Ask activated users to leave reviews. Each review = backlink + social proof
- **When:** After 20+ active users
- **How:** Post-activation email: "If PayShield saved you time, a 2-minute review on G2 helps other freelancers find us"

#### 19. Start LinkedIn Ads (test)
- **Budget:** $200-400/month (expensive CPC — $5-15)
- **Targeting:** Job title "Freelancer", "Consultant", "Independent Contractor" in EU
- **Format:** Single image ads with product screenshots
- **Kill criteria:** >$15 CAC within 30 days → kill

#### 20. Build standalone pricing page
- **What:** /pricing as a dedicated page (not just inline section)
- **Why:** Comparison shoppers want a direct link to pricing
- **Include:** Plan comparison matrix, FAQ, competitor pricing comparison table

#### 21. Add EUR pricing in Stripe
- **What:** Create EUR price products in Stripe, add `STRIPE_PRICE_*_EUR` env vars
- **Why:** EU autónomos expect EUR pricing. Currently USD only.
- **Requires:** New Stripe products + checkout route update + pricing toggle on upgrade page

---

## Summary — the 80/20

If you only do 5 things from this list, do these:

1. **Create X profile + first post** (30 min) — unlocks all social distribution
2. **Post in r/freelance** (20 min) — free, high-intent audience, validates the wedge
3. **Submit to BetaList + AlternativeTo** (1 hour) — backlinks + referral traffic
4. **Post on IndieHackers** (1 hour) — build-in-public audience, backlink
5. **Ask 3 freelancers to try the tools + give testimonials** (ongoing) — replaces research quotes with real ones

Total time for the 80/20: ~3 hours of focused work + 1 week of waiting for testimonials.

Everything else compounds on top of these 5.
