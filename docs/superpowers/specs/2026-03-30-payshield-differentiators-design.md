# PayShield — 3 Core Differentiators Design Spec

> Date: 2026-03-30
> Status: Approved
> Scope: Extended escalation engine, demand letter templates, client payment scores

---

## Constraints

- **No payment processing** — PayShield tracks and enforces. It does not move money between freelancers and their clients. Stripe is used only for user subscription billing.
- **No legal services** — Demand letters are templates with variable substitution. PayShield is a tool, not a law firm. Every generated letter includes a disclaimer.
- **No collections referral** — Out of scope.

---

## 1. Extended Escalation Engine (Stages 4-5)

### Current State

3 stages implemented (friendly, firm, final), all email-only, auto-scheduled from due date. Free tier gets Stage 1 only, Pro gets all 3.

### What Changes

#### Stage 4 — Late Fee Warning (day 21 after due date, configurable)

- Email warns client that a late fee will be applied if not paid within X days
- Auto-calculates late fee based on user's profile settings
- Late fee settings stored on the user's profile:
  - `late_fee_type`: `flat` or `percentage`
  - `late_fee_value`: dollar amount or percentage
  - `late_fee_grace_days`: days after warning before fee is applied
- When grace period expires without payment:
  - Late fee is added to the invoice amount as a new line item
  - User is notified via push/email
- Late fee email includes: original amount, late fee amount, new total, payment deadline

#### Stage 5 — Demand Letter Template (day 30 after due date, configurable)

- System generates a pre-filled demand letter from a template
- User is notified: "Your invoice is 30 days overdue. A demand letter has been drafted for you."
- User reviews/edits the letter in-app, then sends it themselves
- Delivery methods: download as PDF, copy to clipboard, or send via PayShield email
- Letter is logged on the invoice timeline alongside reminder stages
- Footer disclaimer on every letter: *"This letter was prepared using a template tool. It does not constitute legal advice."*

### Manual Override

Any stage can be triggered early from the invoice detail page. "Skip to Late Fee Warning" / "Skip to Demand Letter" buttons visible on overdue invoices. The pipeline is a guide, not a cage.

### Day Offsets (Defaults, All Configurable)

| Stage | Name | Day Offset | Description |
|-------|------|-----------|-------------|
| 1 | Friendly Reminder | +1 day | Warm nudge |
| 2 | Firm Follow-up | +7 days | Professional follow-up |
| 3 | Final Notice | +14 days | Urgency, references consequences |
| 4 | Late Fee Warning | +21 days | Warns of imminent late fee |
| 5 | Demand Letter | +30 days | Pre-filled template drafted |

### Tier Gating

- **Free:** Stage 1 only (friendly reminder) — unchanged
- **Pro:** All 5 stages

### Data Model Changes

**Profile additions:**
- `late_fee_type` (`flat` | `percentage`, default `percentage`)
- `late_fee_value` (`number`, default `5` — meaning 5%)
- `late_fee_grace_days` (`number`, default `7`)

**Invoice additions:**
- `late_fee_amount` (`number`, default `0`)
- `late_fee_applied_at` (`timestamp`, nullable)

**STAGE_CONFIG extension:**
```
4: { name: "late_fee_warning", dayOffset: 21, subject: "Late fee notice: Invoice {number}", tone: "warning" }
5: { name: "demand_letter", dayOffset: 30, subject: "Demand for payment: Invoice {number}", tone: "demand" }
```

**ReminderStage type extension:**
```
type ReminderStage = "reminder_friendly" | "reminder_firm" | "reminder_final" | "late_fee_warning" | "demand_letter";
```

**Tier limits change:**
```
free: { maxReminderStage: 1 }
pro: { maxReminderStage: 5 }
```

---

## 2. Demand Letter Templates

### Template Library

5 pre-written templates with variable substitution:

| Template | Tone | Use Case |
|----------|------|----------|
| **Standard** | Professional, neutral | Default for most situations |
| **Firm** | Stronger language, references consequences | Client has been unresponsive |
| **Final Notice** | Maximum urgency | Last attempt before external action |
| **Contractor/Freelance** | References contract terms, deliverables completed | When work was delivered and accepted |
| **International** | Neutral, no jurisdiction-specific language | Cross-border disputes |

### Template Variables

All templates support these auto-filled variables:

- `{client_name}` — Client's full name
- `{client_company}` — Client's company name
- `{amount}` — Invoice amount (formatted with currency)
- `{currency}` — Currency code
- `{invoice_number}` — Invoice number
- `{due_date}` — Original due date
- `{days_overdue}` — Number of days past due
- `{freelancer_name}` — User's display name
- `{freelancer_business}` — User's business name
- `{service_description}` — Derived from invoice line items
- `{late_fee_amount}` — Late fee amount if applied
- `{total_with_fees}` — Total including late fees
- `{date}` — Current date

### User Flow

1. User navigates to overdue invoice → sees "Generate Demand Letter" button
   - Button appears automatically at Stage 5, or available anytime via manual override on any overdue invoice
2. User picks a template from the 5 options (with preview)
3. Template auto-fills all variables
4. User reviews and edits in a rich text editor
5. User chooses delivery method:
   - **Download as PDF** — for sending via their own email or printing
   - **Copy to clipboard** — paste into any channel
   - **Send via PayShield email** — sent from `noreply@payshield.app` with user's name as sender display name
6. Letter is logged on the invoice timeline
7. Every letter includes footer disclaimer

### Data Model

**New table: `demand_letters`**

| Column | Type | Description |
|--------|------|-------------|
| `id` | uuid | Primary key |
| `invoice_id` | uuid | FK to invoices |
| `user_id` | uuid | FK to auth.users |
| `template_used` | text | Template name (standard, firm, final_notice, contractor, international) |
| `content_html` | text | Final edited content |
| `sent_via` | text | `pdf` / `clipboard` / `email` |
| `sent_at` | timestamp | When user sent/downloaded |
| `created_at` | timestamp | When draft was created |

### Tier Gating

- **Free:** Full access to all templates (demand letters are free for all users)
- **Pro (future):** AI customization — "Customize with AI" button in the editor, user describes the situation, LLM rewrites the template. Premium add-on, not in MVP.

---

## 3. Client Payment Scores

### Phase 1 — Personal Scores (MVP)

Auto-calculated payment reliability score for each client based on the user's own invoice history.

#### Score Calculation Inputs

- Average days to pay (sent date → paid date)
- Percentage of invoices paid on time vs late vs still unpaid
- Number of reminder stages reached before payment
- Whether a demand letter was needed
- Total invoices with this client (confidence indicator — fewer invoices = lower confidence)

#### Score Labels

| Label | Color | Criteria |
|-------|-------|----------|
| **Excellent** | Green | 90%+ on-time, avg ≤ 3 days late |
| **Good** | Blue | 70-89% on-time, avg ≤ 7 days late |
| **Fair** | Yellow | 50-69% on-time, or avg 8-14 days late |
| **Poor** | Red | < 50% on-time, or avg > 14 days late, or any unpaid invoices |
| **No Data** | Gray | Fewer than 2 completed invoices |

#### Where Scores Appear

- **Client list** — color-coded badge, sortable/filterable by score
- **Client detail page** — badge + expandable breakdown ("4 invoices, avg 8 days to pay, 75% on time")
- **New invoice form** — when selecting a client, subtle nudge: "This client typically pays 12 days late"
- **New project form** — same nudge when selecting a client
- **Dashboard overdue list** — badge next to client name

#### Data Model

Primary approach: **computed on-the-fly** from existing `invoices` table (`client_id`, `status`, `due_date`, `paid_date`, `created_at`) and `reminder_stages` table.

Optional cache table for performance (if client lists grow large):

**`client_payment_scores` (materialized cache)**

| Column | Type | Description |
|--------|------|-------------|
| `client_id` | uuid | FK to clients |
| `user_id` | uuid | FK to auth.users |
| `score_label` | text | excellent/good/fair/poor/no_data |
| `avg_days_to_pay` | number | Average business days from sent to paid |
| `on_time_rate` | number | Percentage (0-100) |
| `total_invoices` | integer | Number of completed invoices |
| `demand_letter_count` | integer | Times demand letter was needed |
| `last_calculated_at` | timestamp | For cache invalidation |

Cache recalculated when an invoice status changes (paid, cancelled) or a demand letter is sent.

### Phase 2 — Community Scores (Future)

- **Opt-in:** Users choose to contribute anonymized payment data to a shared database
- **Lookup:** Search by company name/email before accepting a new client
- **Privacy:** No freelancer names attached, only aggregate stats ("12 freelancers reported, avg 23 days to pay, 30% non-payment")
- **Minimum threshold:** Scores visible only when 3+ freelancers have reported on the same client
- **Abuse protection:** Rate limiting, outlier flagging, dispute mechanism

#### Tier Gating

- **Free:** Personal scores (Phase 1)
- **Pro (future):** Community lookup access (Phase 2)

---

## Build Order

1. **Escalation engine stages 4-5** — extends existing `STAGE_CONFIG` and `reminder_stages` system. Add late fee settings to profile, late fee fields to invoice, two new stage entries. Backbone of the product.
2. **Demand letter templates** — new template library, editor UI, PDF generation, email sending, `demand_letters` table. Plugs into Stage 5 of the escalation engine.
3. **Client payment scores (Phase 1)** — computed scores from existing data, UI badges across client-facing pages. No new data collection needed, purely analytical.

---

## What's NOT In Scope

- Payment processing between freelancers and clients
- Legal advice or attorney-client relationships
- Collections agency referral
- Community payment scores (Phase 2 — separate spec when user base is ready)
- AI demand letter customization (future Pro feature — separate spec)
- Mobile app (separate initiative)
- Recurring invoices, proposals, client portal, accounting features (table-stakes features deferred)
