# PayShield - Freelancer Business Platform Design Spec

## Context

PayShield is a web-first freelancer business platform that replaces
AND.CO/Fiverr Workspace (shut down March 1, 2026, 400K+ displaced). It provides
invoicing with automated payment reminders, contracts, time tracking, tasks, and
expenses - everything freelancers need to run their business.

Ranked #1 in market intelligence (score 87/100). 3-6 month window to capture
displaced AND.CO users.

**Target:** Freelancers and contractors (76.4M US). 85% experience late
payments.

**Positioning:** "Everything Fiverr Workspace did, with smarter payment
reminders built in."

**Future features (post legal review):** AI demand letters, client payment
scores, collections referral, late fee auto-calculation - planned for V2 after
attorney review and proper legal framework.

---

## Liability & Disclaimers

**PayShield is a tool provider only.**

### Platform-Wide Disclaimer (ToS, onboarding, app footer)

> PayShield is a productivity and business management tool. PayShield is NOT a
> law firm, financial advisor, or debt collection agency. All content generated
> by the platform - including but not limited to invoices, contracts, and
> reminder emails - is provided as-is for informational and convenience purposes
> only.
>
> **Users are solely responsible for:**
>
> - Reviewing, editing, and approving all content before sending
> - Ensuring compliance with applicable laws in their jurisdiction
> - Any consequences arising from the use of generated content
> - The accuracy of information they provide to the platform
> - Their own business decisions based on platform data
>
> **PayShield disclaims all liability for:**
>
> - Outcomes of sending invoices, reminders, or any communications
> - Damage to client relationships resulting from reminder communications
> - Legal enforceability of generated contracts
> - Any financial losses, damages, or harm arising from use of the platform
> - How users or their clients use, interpret, or act upon any content generated
>   on the platform
> - Any harm users or clients may cause to others or themselves using
>   platform-generated content
> - Non-payment by clients despite reminders
> - Disputes between users and clients regarding quality, completeness, or
>   delivery of work
> - Financial losses from uncollected invoices
>
> By using PayShield, you acknowledge and agree to these terms and hold
> PayShield harmless from any claims, damages, or losses arising from your use
> of the platform.

### Per-Feature Disclaimers

**Reminders (shown before enabling auto-reminders):**

> "You are sending these reminders under your own name and authority. PayShield
> automates delivery on your behalf but is not responsible for the content or
> consequences of these messages."

**Contracts (shown on generation screen):**

> "PayShield provides contract templates as a convenience tool only. These
> templates are NOT legal advice and may not be suitable for your specific
> situation, jurisdiction, or legal requirements. PayShield is not a law firm
> and does not provide legal services. You are solely responsible for reviewing,
> modifying, and validating any contract before use. We strongly recommend
> having all contracts reviewed by a licensed attorney. PayShield assumes no
> liability for the enforceability, legality, or outcomes of any contract
> generated on this platform, nor for any damages arising from the use of these
> templates."

**Non-Payment Outcomes (shown in ToS + reminder screens):**

> "PayShield facilitates payment reminders on your behalf. PayShield does not
> guarantee payment recovery. Non-payment is a matter between you and your
> client. PayShield is not responsible for uncollected invoices or any financial
> losses resulting from client non-payment."

**Work Disputes (shown in ToS + invoice screens):**

> "PayShield does not verify, monitor, or guarantee the quality, completeness,
> or delivery of work performed by users. If a client disputes an invoice based
> on incomplete, unsatisfactory, or undelivered work, that dispute is solely
> between the user and their client. PayShield is not a mediator, arbitrator, or
> adjudicator of work disputes. PayShield assumes no liability for disputes
> arising from the quality or completion of work."

### Mandatory Acceptance

- ToS checkbox during onboarding - cannot proceed without acceptance
- Recorded with timestamp in `profiles.tos_accepted_at`

---

## Tech Stack

| Layer         | Technology                                  | Why                                 |
| ------------- | ------------------------------------------- | ----------------------------------- |
| Frontend      | Next.js 16 (App Router)                     | React, SSR, API routes, web-first   |
| UI            | shadcn/ui + Tailwind CSS                    | Professional components, fast dev   |
| Backend       | Supabase (Postgres + Auth + Edge Functions) | SQL, real-time, pg_cron             |
| State         | React Query (TanStack Query)                | Server state, caching               |
| Payments      | Stripe Connect                              | Payment links in invoices           |
| Billing       | Stripe Billing                              | Web subscriptions                   |
| Email         | SendGrid                                    | Transactional emails, open tracking |
| PDF           | @react-pdf/renderer or jsPDF                | Invoices, contracts                 |
| File Storage  | Supabase Storage                            | Receipts, PDFs, logos               |
| Auth          | Supabase Auth                               | Email/password + Google + GitHub    |
| Notifications | Email (SendGrid) + Browser notifications    | Web-first                           |

---

## Architecture

```
src/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   ├── signup/page.tsx
│   │   └── onboarding/page.tsx
│   ├── (dashboard)/
│   │   ├── layout.tsx                    # Sidebar + topbar
│   │   ├── page.tsx                      # Dashboard home
│   │   ├── invoices/
│   │   │   ├── page.tsx
│   │   │   ├── new/page.tsx
│   │   │   └── [id]/page.tsx
│   │   ├── clients/
│   │   │   ├── page.tsx
│   │   │   └── [id]/page.tsx
│   │   ├── contracts/
│   │   │   ├── page.tsx
│   │   │   ├── new/page.tsx
│   │   │   └── [id]/page.tsx
│   │   ├── time/page.tsx
│   │   ├── tasks/page.tsx
│   │   ├── expenses/
│   │   │   ├── page.tsx
│   │   │   └── new/page.tsx
│   │   └── settings/page.tsx
│   └── api/
│       ├── webhooks/
│       │   ├── sendgrid/route.ts
│       │   └── stripe/route.ts
│       ├── reminders/process/route.ts
│       └── invoice/payment-link/route.ts
├── components/
│   ├── ui/                               # shadcn/ui
│   ├── invoices/
│   ├── reminders/
│   ├── contracts/
│   ├── time/
│   ├── tasks/
│   ├── expenses/
│   ├── disclaimers/                      # Reusable disclaimer components
│   └── layout/
├── lib/
│   ├── supabase/
│   │   ├── client.ts
│   │   ├── middleware.ts
│   │   └── types.ts
│   ├── stripe.ts
│   ├── sendgrid.ts
│   └── utils.ts
└── types/index.ts
```

---

## Database Schema

```sql
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id),
  display_name TEXT,
  business_name TEXT,
  logo_url TEXT,
  email TEXT,
  default_payment_terms_days INTEGER DEFAULT 30,
  stripe_account_id TEXT,
  stripe_customer_id TEXT,
  signing_provider TEXT, -- null | docusign | dropbox_sign
  signing_access_token TEXT, -- OAuth token for connected signing service
  signing_refresh_token TEXT,
  subscription_tier TEXT DEFAULT 'free',
  tos_accepted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  company TEXT,
  phone TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  invoice_number TEXT NOT NULL,
  status TEXT DEFAULT 'draft', -- draft|sent|viewed|overdue|paid|cancelled
  amount DECIMAL NOT NULL,
  currency TEXT DEFAULT 'USD',
  due_date DATE NOT NULL,
  paid_date DATE,
  line_items JSONB NOT NULL,
  notes TEXT,
  stripe_payment_link TEXT,
  view_count INTEGER DEFAULT 0,
  first_viewed_at TIMESTAMPTZ,
  last_viewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE reminder_stages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID REFERENCES invoices(id) ON DELETE CASCADE,
  stage TEXT NOT NULL, -- reminder_friendly|reminder_firm|reminder_final
  stage_number SMALLINT NOT NULL, -- 1-3
  scheduled_for TIMESTAMPTZ NOT NULL,
  sent_at TIMESTAMPTZ,
  channel TEXT NOT NULL DEFAULT 'email',
  message_content TEXT,
  is_paused BOOLEAN DEFAULT false,
  is_skipped BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE contracts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  template_used TEXT,
  content_md TEXT NOT NULL,
  pdf_url TEXT,
  status TEXT DEFAULT 'draft', -- draft|sent|signing_pending|signed_by_client|signed_by_both|active|completed
  sent_at TIMESTAMPTZ,
  signing_provider TEXT, -- null | docusign | dropbox_sign | external
  signing_envelope_id TEXT, -- DocuSign/Dropbox Sign envelope/signature request ID
  signing_url TEXT, -- URL for client to sign
  client_signed_at TIMESTAMPTZ,
  user_signed_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  description TEXT,
  hourly_rate DECIMAL,
  status TEXT DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE time_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  description TEXT,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ,
  duration_minutes INTEGER,
  is_running BOOLEAN DEFAULT false,
  is_billable BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'todo',
  priority TEXT DEFAULT 'medium',
  due_date DATE,
  estimated_hours DECIMAL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  amount DECIMAL NOT NULL,
  currency TEXT DEFAULT 'USD',
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  date DATE NOT NULL,
  receipt_url TEXT,
  is_billable BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

### API Routes

| Route                                 | Purpose                                  |
| ------------------------------------- | ---------------------------------------- |
| `POST /api/reminders/process`         | Cron-triggered: send due reminder stages |
| `POST /api/invoice/payment-link`      | Create Stripe payment link               |
| `POST /api/webhooks/sendgrid`         | Email open tracking                      |
| `POST /api/webhooks/stripe`           | Payment + subscription events            |
| `POST /api/webhooks/docusign`         | DocuSign signing completion webhook      |
| `POST /api/webhooks/dropbox-sign`     | Dropbox Sign completion webhook          |
| `GET /api/auth/docusign/callback`     | DocuSign OAuth callback                  |
| `GET /api/auth/dropbox-sign/callback` | Dropbox Sign OAuth callback              |

---

## Feature Specifications

### 1. Auth & Onboarding

- Supabase Auth: email/password + Google + GitHub OAuth
- **Mandatory ToS acceptance** - checkbox + timestamp
- Flow: Welcome → Accept ToS → Business Name + Logo → Create First Invoice
- Stripe Connect deferred to Settings

### 2. Dashboard

- Cards: Outstanding total, Overdue total, Paid this month, Hours this week
- Overdue invoices with reminder status
- Recent activity feed (sent, viewed, paid)
- Quick actions: New Invoice, Start Timer, Log Expense
- Payment received: celebration animation + share prompt

### 3. Clients

- CRUD: name, email, company, phone, notes
- Client list view
- Client detail: all invoices, contracts, projects, time logged

### 4. Invoices

- Create: client, line items (description, qty, rate), tax %, notes, due date
- Auto invoice number (configurable prefix)
- Business branding from profile (logo, name)
- Include tracked time entries as line items (hours × rate)
- Include billable expenses as line items
- Stripe payment link (prompts Stripe Connect setup if not configured)
- Send via SendGrid branded email template
- PDF download
- Status: draft → sent → viewed → paid/overdue
- View tracking via SendGrid webhooks (count, timestamps)
- Browser notification: "Client viewed your invoice"

### 5. Automated Payment Reminders (3-Stage)

When invoice goes overdue, auto-schedules 3 reminder stages:

| Stage                 | Day Offset | Tone                 | Channel |
| --------------------- | ---------- | -------------------- | ------- |
| 1 - Friendly Reminder | +1 day     | Warm, helpful        | Email   |
| 2 - Firm Follow-up    | +7 days    | Direct, professional | Email   |
| 3 - Final Reminder    | +14 days   | Firm, clear          | Email   |

- All messages are standard payment reminders - no legal language, no threats
- User can pause, skip, customize timing per stage
- User can edit message content before it sends
- All stages cancel automatically if invoice is marked paid
- Email notification to freelancer at each stage
- **Disclaimer shown when enabling reminders**
- Backend: pg_cron hourly → Supabase Edge Function processes due stages

### 6. Contracts (Generate, Track & External Signing)

- **Templates:** Freelance Service Agreement, Project-Based Contract, Retainer
  Agreement, NDA, Subcontractor Agreement
- **Generate:** Select template → fill variables (client, scope, rate, timeline,
  payment terms) → preview markdown → PDF
- **Signing (two paths):**
  - **If connected (Pro):** User connects their own DocuSign or Dropbox Sign
    account via OAuth in Settings. "Send for Signing" button uploads PDF to
    user's signing account → generates signing URL → sends to client. Webhook
    notifies PayShield when signed → status auto-updates. PayShield never owns
    the signing - it happens on the user's own DocuSign/Dropbox Sign account
    under their plan and liability.
  - **If not connected:** After PDF export, show links to free signing services:
    DocuSign Free (3 sends/mo), Smallpdf eSign, Adobe Acrobat Sign (free tier).
    User uploads PDF there, handles signing externally, and manually updates
    contract status in PayShield.
- **Track status:** draft → sent → signed_by_client → signed_by_both → active →
  completed (auto-updated via webhook if connected, manual otherwise)
- **Link to project** for reference
- **PayShield does NOT sign, host, or store signed documents.** Signing happens
  entirely on the third-party platform (DocuSign/Dropbox Sign). PayShield only
  generates the PDF and tracks status.
- **Full disclaimer on generation screen**
- **Disclaimer for connected signing:** "Signing is handled by your
  DocuSign/Dropbox Sign account. PayShield does not provide, host, or manage
  electronic signatures. The signing process, audit trail, and legal compliance
  are the responsibility of your signing service provider and the parties
  involved."
- Free: 1 contract/month (export PDF + free signing links only). Pro:
  unlimited + DocuSign/Dropbox Sign integration.

### 7. Time Tracking

- Browser-based timer with project selector
- Running timer persists across navigation (localStorage + server sync)
- Manual entry: project, description, start/end or duration, billable toggle
- Weekly view by project and day
- Convert time entries to invoice line items (hours × project rate)
- Free: 3 projects. Pro: unlimited.

### 8. Tasks

- Per-project task list: title, status (todo/in_progress/done), priority
  (low/medium/high), due date, estimated hours
- Quick status toggle
- Start timer directly from a task
- Drag to reorder
- Simple list - no Gantt, dependencies, or sprints
- Free: basic. Pro: full with due dates + priority.

### 9. Expenses

- Log: amount, category
  (software/travel/equipment/office/marketing/meals/other), description, date,
  receipt photo upload
- Receipt stored in Supabase Storage
- Billable toggle (link to client/project)
- Convert billable expenses to invoice line items
- Monthly summary by category with chart
- CSV export for accountant
- Free: 10/month. Pro: unlimited.

---

## Design Language

- **Layout:** Sidebar nav (collapsible) + content area. Dashboard-style.
- **Background:** `#FAFBFC` light / `#0F1419` dark
- **Primary:** `#4C6FFF` electric blue
- **Secondary:** `#64748B` slate
- **Success:** `#22C55E` / **Warning:** `#F59E0B` / **Urgent:** `#EF4444`
- **Font:** Inter via next/font
- **Components:** shadcn/ui - Card, Table, Dialog, Sheet, Badge, Button, Input,
  Select, Tabs
- **Tone:** Confident, professional. "You're in control."

---

## Monetization

| Feature       | Free               | Pro ($12.99/mo)          |
| ------------- | ------------------ | ------------------------ |
| Invoices      | 3/month            | Unlimited                |
| Reminders     | Stage 1 only       | All 3 stages             |
| Contracts     | 1/month            | Unlimited                |
| Time tracking | 3 projects         | Unlimited                |
| Tasks         | Basic              | Full                     |
| Expenses      | 10/month           | Unlimited                |
| View tracking | Basic (viewed Y/N) | Full (count, timestamps) |
| Branding      | PayShield footer   | Custom logo              |
| Data export   | CSV                | CSV + PDF reports        |

**Paywall trigger:** First overdue invoice at stage 2 → "Unlock all reminders -
$12.99/mo"

**Stripe Billing Products:**

- `payshield_pro_monthly` ($12.99/mo)
- `payshield_pro_annual` ($99.99/yr)

**Note:** Agency tier ($29.99/mo with team features) planned for V2.

---

## Notifications (Web)

| Event                  | Channel                     |
| ---------------------- | --------------------------- |
| Reminder sent          | Email to freelancer         |
| Client viewed invoice  | Browser notification        |
| Payment received       | Email + browser celebration |
| Invoice overdue        | Email                       |
| Timer running 8+ hours | Browser notification        |
| Task due today         | Email digest                |

---

## Security & Privacy

- Supabase RLS: `user_id = auth.uid()` on all tables
- Stripe Connect handles PCI compliance
- Receipt photos in user-scoped Supabase Storage
- GDPR/CCPA: full data deletion available
- Full CSV/PDF data export from day one
- CAN-SPAM: SendGrid compliance for transactional emails

---

## Future Features (V2 - Requires Legal Review)

These features are planned but require attorney review before implementation:

- **AI Demand Letters** - AI-generated formal demand letters with legal language
- **Client Payment Scores** - Community-sourced client payment reliability
  database
- **Collections Referral** - One-tap referral to licensed collections agencies
- **Late Fee Auto-Calculation** - Jurisdiction-aware automatic late fee
  application
- **SMS Reminders** - Twilio integration for SMS reminder stages (TCPA
  compliance needed)
- **Agency Tier** - Team features, white-label, advanced analytics

---

## Verification Plan

1. **Unit tests:** Reminder scheduling, invoice status transitions, time
   duration calc, expense categorization
2. **Component tests:** Invoice form, reminder timeline, timer, contract
   generator, expense form, ToS acceptance, disclaimer display
3. **Integration tests:** Auth + ToS, CRUD all entities, reminder cron
   processing, SendGrid webhook, Stripe payment link + billing, PDF generation
4. **E2E tests (Playwright):** Create invoice → send → reminder fires → mark
   paid. Contract generate → export. Time → invoice. Expense → invoice.
5. **Browser testing:** Chrome, Safari, Firefox, mobile Safari, mobile Chrome
