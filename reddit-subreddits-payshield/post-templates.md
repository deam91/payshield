# PayShield Reddit Post Templates

> Three reusable formats. **Always verify each sub's rules manually before
> posting** - the underlying research is partly `[uncertain]` (see
> `results/*.json`).

---

## Template 1 - Value-First Comment (lowest risk)

**Use on:** r/freelance, r/freelanceWriters, r/Freelancers, r/agency,
r/wedding_photography, r/editors, r/videography, r/Copywriting, r/webdev,
r/Entrepreneur

**When:** Reply to existing threads where someone says "client won't pay",
"invoice 60 days overdue", "should I send to collections", "demand letter",
"small claims".

**Rule:** No link unless someone asks OR the link adds genuine value the comment
can't substitute for. Most replies should be link-free.

### Format

> This is a _template_ - vary the wording each time you use it so the founder's
> comment history doesn't read like a copy-paste pattern. Hit the same beats,
> change the order, drop a beat if it doesn't fit the thread. Hedge ("i think",
> "from what i remember", "worth googling") - these are what make the comment
> read human and they're also true, since the founder doesn't actually remember
> statute numbers.

```
this comes up a lot and the frustrating part is most of what people try first
(polite "checking in" emails) is basically the worst move you can make - it signals
you'll wait forever and the client calibrates accordingly.

couple of things that tend to actually shift the dynamic, from what i've been able to
piece together:

most countries have some kind of late-payment law for B2B invoices that automatically
adds interest plus a fixed fee on top of the principal once you're past the due date,
even with no clause in your contract. i don't remember the exact details but the EU
and UK both have a real statute and i think most US states have something similar
(prejudgment interest or whatever it's called) - worth googling for wherever you
actually are. the point isn't the few hundred bucks extra, it's that suddenly the
amount owed is bigger than what they're trying to "settle" for, so doing nothing
stops being free for them.

the other one is the difference between another follow-up email and an actual demand
letter. they sound similar but they're not. one is chasing, the other is procedural.
a one-page letter that states the amount, gives a hard deadline (14 days seems
standard), and names the next step changes the calculation on the other side. the
tone shift from "hey just checking in" to something that reads procedural is what
tends to actually move people. you can find templates online.

and don't threaten small claims unless you've checked you can actually file there -
the cap varies by state in the US and by track in the UK. if you name a court you
can't use, anyone who's been sued before will spot it instantly.
```

### Variation prompts (vary at least one per use)

- Reorder the two main beats (statute / demand letter)
- Drop the small-claims caveat if the OP isn't in the US/UK
- Open with the "polite emails are the worst move" beat instead of "this comes
  up a lot"
- Trim to just the statute beat if the thread is short / the OP only asked one
  question

### Add link ONLY if asked

```
> hey could you share that demand letter template?

Sure - I built a free generator that pre-fills the jurisdiction-specific clauses
so you don't have to think about it: https://payshield.app/tools/demand-letter
(no signup, downloads as PDF). Same site has a late-fee calculator if you want
the statutory interest number first: /tools/late-fee-calculator
```

### Don't

- Open with a link
- Use "I built", "my SaaS", "check out", "freemium" - common automod triggers
- Drop two links in one comment (looks like spam)
- Reply within minutes of the OP - wait for the thread to have organic comments

---

## Template 2 - Story Post (medium risk, highest payoff)

**Use on:** r/freelance, r/freelanceWriters, r/webdev, r/EntrepreneurRideAlong,
r/agency

**When:** The post is a research/observation piece, not a personal horror story.
The founder has no real late-payment war story of their own, so every instance
of this template is framed as "I've been digging into this problem for a few
months" - which is true, defensible, and doesn't invite the "wait, what happened
to _you_ exactly?" follow-up questions that a fake personal story does.

**Karma/age:** Most of these subs need 30+ day account + non-zero karma. Use a
real account with prior comments, not a fresh throwaway.

### Format

> This is a _template_. Vary the wording each time. Hit the same beats, change
> the order, drop beats that don't fit the sub. Keep the hedging ("from what
> i've been seeing", "seems to be", "worth googling") - it's honest and it's the
> main thing that makes the post read human instead of AI-polished.

```
Title: I've been looking into why freelancers keep losing money to late-paying
       clients. The pattern is depressingly consistent.

Body:

i've been digging into this for a few months (i'm building something in the space,
more on that at the end) and the thing that keeps jumping out is how bad the
default playbook is. most freelancers go straight from "polite follow-up email"
to "should i sue them" and skip the entire middle section, which is where pretty
much all the wins actually happen.

short version of what i've been seeing, from people who've actually gotten paid
vs people who've written the invoice off:

what doesn't work is the friendly "just checking in" email. it's the most common
move and probably the worst one - it signals you'll wait forever and the client
calibrates accordingly. people who only ever send polite nudges seem to wait 90+
days on average and a lot of them end up just writing the money off.

what tends to actually work, in roughly this order:

a proper second notice that restates the amount, the original due date, and any
late-fee clause from the contract in plain language. not threatening, just
specific. the format shift alone seems to convert a meaningful chunk of cases
without any further escalation - my guess from the stories is maybe a third.

if that gets ignored, a real demand letter - and i mean an actual one-page
letter, not another email with a sterner subject line. they sound similar but
they're not the same thing at all. the demand letter references whatever late
payment statute applies where you are (the EU and UK both have real statutes on
this, and most US states have some form of prejudgment interest - worth googling
for your specific location), states the running total including interest, and
gives a hard deadline (14 days seems to be the standard) before naming the next
step. the tone shift from "chasing" to "procedural" is what seems to change the
calculation on the other side. once ignoring the invoice actually costs them
something, people tend to suddenly find the budget.

one caveat on the "next step" part - don't threaten small claims unless you've
actually checked you can file there. the cap is below 10k in most US states and
the UK has different tracks depending on the amount. anyone who's been sued
before will spot a hollow court threat instantly, and then the whole letter
loses its weight.

and please don't go public on LinkedIn or twitter, even though it's tempting.
defamation risk is real and the moment you post you give the client a reason to
lawyer up instead of pay. keep the pressure private and procedural. you want
them to believe you'll file, not to actually humiliate them.

the thing nobody seems to know is that this whole middle section exists. which
is weird because it's where the non-bad outcomes all live.

anyway - i'm building a tool around this (5-stage escalation engine,
jurisdiction-aware demand letters, client risk scoring) and while the full
thing is in pre-launch, the two free pieces are already up if anyone wants them:
a late-fee calculator and a demand letter generator. no signup, both download
as PDF.

- https://payshield.app/tools/late-fee-calculator
- https://payshield.app/tools/demand-letter

(Mods: happy to remove the links if this crosses a line, the post stands
without them.)
```

### Variations

- **Make it shorter** for r/webdev (they downvote long posts) - cut to the "what
  doesn't work / what tends to work" section only, drop the LinkedIn warning and
  the closing observation
- **Skip the link entirely** for r/EntrepreneurRideAlong if it's your first post
  there - drop the tools in a comment when someone asks
- **Lead with the "doesn't work" beat** - opening with "most freelancers'
  default move is the worst possible one" hooks harder than the research framing
  for comment-heavy subs
- **Lead with the statute beat** - opening with "there's a late payment statute
  in most countries that freelancers don't know about" works better in r/agency
  / r/Freelancers where the audience skews more commercially literate

### Don't

- Title it "I built a tool" (instant skip)
- Use the word "SaaS" or "startup" anywhere in the body
- Open with the tools - they're the kicker, not the lede
- Post on Friday/Saturday - Tue/Wed 9am ET local sub-timezone is the sweet spot

---

## Template 3 - Megathread / Sanctioned Channel Drop (lowest risk, lowest reach)

**Use on:**

- r/smallbusiness "Promote Your Business" thread (verify day)
- r/SaaS "Share Your SaaS" megathread
- r/Entrepreneur "Thank You Thursday"
- r/indiehackers self-promo threads
- r/sidehustle weekly threads
- r/editors **Developer product megathread** (need to find URL - sanctioned for
  tool drops)
- r/videography mod-approved post (Rule 2 reportedly invites this; modmail
  first)

### Format

```
**PayShield - get freelancers paid faster (free tools available now)**

What it is: A tool for freelancers and small agencies dealing with late-paying
clients. The wedge is the 5-stage escalation engine - it walks you from "polite
reminder" to "formal demand letter with statutory interest" without you having
to think about which step to send when.

Free, no signup, available right now:

🧮 **Late-fee calculator** - https://payshield.app/tools/late-fee-calculator
   Statutory interest under EU Directive 2011/7, UK LPCDA 1998, or US 1.5%/mo.
   Simple or daily-compounding. Spits out a number you can paste straight into
   an email.

📄 **Demand letter generator** - https://payshield.app/tools/demand-letter
   5 jurisdiction-aware templates. Pre-fills clauses, references the statute,
   downloads as a PDF on letterhead.

The full platform (proposals, milestones, contracts, the escalation engine) is
in pre-launch - waitlist is open if you want first access:
https://payshield.app/#waitlist

Who it's for: Solo freelance devs, designers, writers, photographers, editors,
VAs - anyone billing direct clients (not platform escrow) who's dealt with a
late-paying client at least once. Built because the actual playbook for getting
paid late is genuinely not common knowledge and most of the guidance online is
either "send another polite email" or "lawyer up", with nothing in between.

Happy to answer questions in this thread.
```

### Variations

- **r/SaaS / r/indiehackers** - reframe as builder content: lead with the build
  journey, not the user benefit. "Built two free tools as the wedge before the
  platform launches. Here's why and what I'm tracking."
- **r/editors Developer product thread** - strip the waitlist line, lead with
  the late-fee calculator (editors have very specific late-payment patterns)

### Don't

- Post outside the designated thread (instant removal in most subs)
- Include screenshots that count as "advertising" in stricter subs
- Use bold/header formatting in subs that strip markdown - verify first

---

## Where to start this week

| Order | Sub                   | Format                             | Why                                               |
| ----- | --------------------- | ---------------------------------- | ------------------------------------------------- |
| 1     | r/freelance           | Value-first comment                | Lowest risk, highest wedge density                |
| 2     | r/freelanceWriters    | Story post                         | Text-friendly, chronic non-payment audience       |
| 3     | r/wedding_photography | Value-first comment                | Deposit/final-balance disputes are native content |
| 4     | r/smallbusiness       | Promo thread entry                 | Sanctioned channel, large audience                |
| 5     | r/editors             | Modmail → Developer product thread | Sanctioned tool-drop channel exists               |
| 6     | r/videography         | Modmail first                      | Rule 2 invites mod contact for product owners     |
| 7     | r/webdev              | Story post (Mon Showcase)          | Largest dev audience, rewards build stories       |

**Cadence:** No more than 1 post per day across all subs. Comment seeding can be
daily. Wait 48h between any two top-level promotional posts on the same account.

**Tracking:** Tag every URL with `?ref=reddit_{subname}` so PostHog attributes
the traffic. Watch `demand_letter_generated` and `late_fee_calculated` events.

**Kill switches:**

- If a post is removed: do NOT repost. DM mods asking what to fix.
- If you get a temp ban anywhere: stop posting on that account for 30 days,
  comment-only.
- If `demand_letter_generated` events spike but waitlist signups don't: the
  problem is the post-tool conversion, not the traffic - fix the CTA before
  posting more.
