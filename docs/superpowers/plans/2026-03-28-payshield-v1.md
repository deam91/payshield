# PayShield V1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use
> superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use
> checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a web-first freelancer business platform with invoicing,
automated reminders, contracts, time tracking, tasks, and expenses - replacing
AND.CO/Fiverr Workspace.

**Architecture:** Next.js 16 App Router with Supabase backend (Postgres, Auth,
Edge Functions, Storage). Stripe Connect for payment links, Stripe Billing for
subscriptions. SendGrid for transactional emails with open tracking. shadcn/ui +
Tailwind for UI. Server-side rendering with React Query for client state.

**Tech Stack:** Next.js 16, TypeScript, Supabase, Stripe, SendGrid, shadcn/ui,
Tailwind CSS, React Query, jsPDF, Playwright

**Spec:** `docs/superpowers/specs/2026-03-28-payshield-design.md`

---

## File Structure

```
payshield/
├── src/
│   ├── app/
│   │   ├── layout.tsx                          # Root layout, fonts, providers
│   │   ├── page.tsx                            # Landing/marketing page
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx
│   │   │   ├── signup/page.tsx
│   │   │   └── onboarding/page.tsx
│   │   ├── (dashboard)/
│   │   │   ├── layout.tsx                      # Sidebar + topbar shell
│   │   │   ├── page.tsx                        # Dashboard home
│   │   │   ├── clients/
│   │   │   │   ├── page.tsx                    # Client list
│   │   │   │   └── [id]/page.tsx               # Client detail
│   │   │   ├── invoices/
│   │   │   │   ├── page.tsx                    # Invoice list
│   │   │   │   ├── new/page.tsx                # Create invoice
│   │   │   │   └── [id]/page.tsx               # Invoice detail + reminders
│   │   │   ├── contracts/
│   │   │   │   ├── page.tsx                    # Contract list
│   │   │   │   ├── new/page.tsx                # Generate contract
│   │   │   │   └── [id]/page.tsx               # Contract detail
│   │   │   ├── time/page.tsx                   # Time tracking + timer
│   │   │   ├── tasks/page.tsx                  # Tasks by project
│   │   │   ├── expenses/
│   │   │   │   ├── page.tsx                    # Expense list
│   │   │   │   └── new/page.tsx                # Log expense
│   │   │   ├── settings/page.tsx               # Profile, Stripe, signing
│   │   │   └── upgrade/page.tsx                # Paywall / upgrade
│   │   └── api/
│   │       ├── webhooks/
│   │       │   ├── sendgrid/route.ts
│   │       │   ├── stripe/route.ts
│   │       │   ├── docusign/route.ts
│   │       │   └── dropbox-sign/route.ts
│   │       ├── reminders/process/route.ts
│   │       ├── invoice/
│   │       │   ├── payment-link/route.ts
│   │       │   ├── send/route.ts
│   │       │   └── pdf/route.ts
│   │       ├── contracts/pdf/route.ts
│   │       ├── auth/
│   │       │   ├── docusign/callback/route.ts
│   │       │   └── dropbox-sign/callback/route.ts
│   │       └── export/route.ts
│   ├── components/
│   │   ├── ui/                                 # shadcn/ui (auto-installed)
│   │   ├── layout/
│   │   │   ├── sidebar.tsx
│   │   │   ├── topbar.tsx
│   │   │   └── nav-items.ts
│   │   ├── disclaimers/
│   │   │   └── disclaimer-banner.tsx
│   │   ├── invoices/
│   │   │   ├── invoice-form.tsx
│   │   │   ├── invoice-table.tsx
│   │   │   ├── invoice-status-badge.tsx
│   │   │   ├── line-item-editor.tsx
│   │   │   └── reminder-timeline.tsx
│   │   ├── clients/
│   │   │   ├── client-form.tsx
│   │   │   └── client-table.tsx
│   │   ├── contracts/
│   │   │   ├── contract-form.tsx
│   │   │   ├── contract-table.tsx
│   │   │   ├── template-selector.tsx
│   │   │   └── signing-options.tsx
│   │   ├── time/
│   │   │   ├── timer-widget.tsx
│   │   │   ├── time-entry-form.tsx
│   │   │   └── weekly-view.tsx
│   │   ├── tasks/
│   │   │   ├── task-list.tsx
│   │   │   └── task-card.tsx
│   │   ├── expenses/
│   │   │   ├── expense-form.tsx
│   │   │   ├── expense-table.tsx
│   │   │   └── category-chart.tsx
│   │   └── dashboard/
│   │       ├── stat-cards.tsx
│   │       ├── overdue-list.tsx
│   │       └── activity-feed.tsx
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts                       # createBrowserClient
│   │   │   ├── server.ts                       # createServerClient
│   │   │   └── middleware.ts                    # Auth middleware
│   │   ├── stripe.ts                           # Stripe server client
│   │   ├── sendgrid.ts                         # SendGrid helpers
│   │   ├── pdf/
│   │   │   ├── invoice-pdf.ts                  # Invoice PDF generation
│   │   │   └── contract-pdf.ts                 # Contract PDF generation
│   │   ├── reminders.ts                        # Reminder scheduling logic
│   │   ├── contracts/
│   │   │   └── templates.ts                    # Contract template definitions
│   │   ├── tier-limits.ts                      # Free/Pro feature gating
│   │   └── utils.ts                            # Formatting, currency, dates
│   └── types/
│       └── index.ts                            # TypeScript types for all entities
├── supabase/
│   ├── migrations/
│   │   └── 001_initial_schema.sql              # All tables + RLS
│   └── config.toml
├── public/
│   └── templates/                              # Contract template markdown files
│       ├── freelance-service.md
│       ├── project-based.md
│       ├── retainer.md
│       ├── nda.md
│       └── subcontractor.md
├── tests/
│   ├── unit/
│   │   ├── reminders.test.ts
│   │   ├── tier-limits.test.ts
│   │   ├── invoice-status.test.ts
│   │   └── utils.test.ts
│   ├── components/
│   │   ├── invoice-form.test.tsx
│   │   ├── timer-widget.test.tsx
│   │   └── disclaimer-banner.test.tsx
│   └── e2e/
│       ├── auth.spec.ts
│       ├── invoice-flow.spec.ts
│       └── time-to-invoice.spec.ts
├── .env.local.example
├── next.config.ts
├── tailwind.config.ts
├── tsconfig.json
├── package.json
└── README.md
```

---

## Phase 1: Project Setup & Foundation (Tasks 1-3)

### Task 1: Scaffold Next.js + Supabase + shadcn/ui

**Files:**

- Create: `payshield/` (entire project root)
- Create: `.env.local.example`
- Create: `src/app/layout.tsx`
- Create: `src/lib/supabase/client.ts`
- Create: `src/lib/supabase/server.ts`
- Create: `src/lib/supabase/middleware.ts`
- Create: `src/types/index.ts`

- [ ] **Step 1: Create Next.js project**

```bash
npx create-next-app@latest payshield --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"
cd payshield
```

- [ ] **Step 2: Install core dependencies**

```bash
npm install @supabase/supabase-js @supabase/ssr @tanstack/react-query @tanstack/react-query-devtools stripe @stripe/stripe-js jspdf date-fns zod
npm install -D supabase @types/node playwright @playwright/test vitest @testing-library/react @testing-library/jest-dom jsdom
```

- [ ] **Step 3: Initialize shadcn/ui**

```bash
npx shadcn@latest init
```

Select: New York style, Zinc base color, CSS variables yes.

```bash
npx shadcn@latest add button card input label select dialog sheet table badge tabs textarea separator dropdown-menu avatar toast sonner calendar popover command checkbox
```

- [ ] **Step 4: Initialize Supabase**

```bash
npx supabase init
```

- [ ] **Step 5: Create .env.local.example**

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Stripe
STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# SendGrid
SENDGRID_API_KEY=SG.xxx
SENDGRID_FROM_EMAIL=invoices@yourdomain.com
SENDGRID_WEBHOOK_KEY=your_webhook_verification_key

# App
NEXT_PUBLIC_APP_URL=http://localhost:3002
```

- [ ] **Step 6: Create Supabase client helpers**

Create `src/lib/supabase/client.ts`:

```typescript
import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
```

Create `src/lib/supabase/server.ts`:

```typescript
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        },
      },
    },
  );
}
```

Create `src/lib/supabase/middleware.ts`:

```typescript
import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isAuthPage = request.nextUrl.pathname.startsWith("/login") ||
    request.nextUrl.pathname.startsWith("/signup");

  if (!user && !isAuthPage && request.nextUrl.pathname !== "/") {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  if (user && isAuthPage) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
```

Create `src/middleware.ts` (project root middleware):

```typescript
import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
```

- [ ] **Step 7: Create TypeScript types**

Create `src/types/index.ts`:

```typescript
export type SubscriptionTier = "free" | "pro";

export interface Profile {
  id: string;
  display_name: string | null;
  business_name: string | null;
  logo_url: string | null;
  email: string | null;
  default_payment_terms_days: number;
  stripe_account_id: string | null;
  stripe_customer_id: string | null;
  signing_provider: "docusign" | "dropbox_sign" | null;
  signing_access_token: string | null;
  signing_refresh_token: string | null;
  subscription_tier: SubscriptionTier;
  tos_accepted_at: string | null;
  created_at: string;
}

export interface Client {
  id: string;
  user_id: string;
  name: string;
  email: string;
  company: string | null;
  phone: string | null;
  notes: string | null;
  created_at: string;
}

export interface LineItem {
  description: string;
  quantity: number;
  rate: number;
  amount: number;
}

export type InvoiceStatus =
  | "draft"
  | "sent"
  | "viewed"
  | "overdue"
  | "paid"
  | "cancelled";

export interface Invoice {
  id: string;
  user_id: string;
  client_id: string | null;
  invoice_number: string;
  status: InvoiceStatus;
  amount: number;
  currency: string;
  due_date: string;
  paid_date: string | null;
  line_items: LineItem[];
  notes: string | null;
  stripe_payment_link: string | null;
  view_count: number;
  first_viewed_at: string | null;
  last_viewed_at: string | null;
  created_at: string;
  client?: Client;
}

export type ReminderStage =
  | "reminder_friendly"
  | "reminder_firm"
  | "reminder_final";

export interface ReminderStageRecord {
  id: string;
  invoice_id: string;
  stage: ReminderStage;
  stage_number: number;
  scheduled_for: string;
  sent_at: string | null;
  channel: string;
  message_content: string | null;
  is_paused: boolean;
  is_skipped: boolean;
  created_at: string;
}

export type ContractStatus =
  | "draft"
  | "sent"
  | "signing_pending"
  | "signed_by_client"
  | "signed_by_both"
  | "active"
  | "completed";

export interface Contract {
  id: string;
  user_id: string;
  client_id: string | null;
  title: string;
  template_used: string | null;
  content_md: string;
  pdf_url: string | null;
  status: ContractStatus;
  sent_at: string | null;
  signing_provider: "docusign" | "dropbox_sign" | "external" | null;
  signing_envelope_id: string | null;
  signing_url: string | null;
  client_signed_at: string | null;
  user_signed_at: string | null;
  notes: string | null;
  created_at: string;
  client?: Client;
}

export interface Project {
  id: string;
  user_id: string;
  client_id: string | null;
  name: string;
  description: string | null;
  hourly_rate: number | null;
  status: "active" | "completed" | "archived";
  created_at: string;
  client?: Client;
}

export interface TimeEntry {
  id: string;
  user_id: string;
  project_id: string;
  description: string | null;
  start_time: string;
  end_time: string | null;
  duration_minutes: number | null;
  is_running: boolean;
  is_billable: boolean;
  created_at: string;
  project?: Project;
}

export interface Task {
  id: string;
  user_id: string;
  project_id: string;
  title: string;
  description: string | null;
  status: "todo" | "in_progress" | "done";
  priority: "low" | "medium" | "high";
  due_date: string | null;
  estimated_hours: number | null;
  created_at: string;
}

export type ExpenseCategory =
  | "software"
  | "travel"
  | "equipment"
  | "office"
  | "marketing"
  | "meals"
  | "other";

export interface Expense {
  id: string;
  user_id: string;
  project_id: string | null;
  client_id: string | null;
  amount: number;
  currency: string;
  category: ExpenseCategory;
  description: string;
  date: string;
  receipt_url: string | null;
  is_billable: boolean;
  created_at: string;
  project?: Project;
  client?: Client;
}
```

- [ ] **Step 8: Commit**

```bash
git init
git add .
git commit -m "feat: scaffold Next.js + Supabase + shadcn/ui project"
```

---

### Task 2: Database Schema + RLS

**Files:**

- Create: `supabase/migrations/001_initial_schema.sql`

- [ ] **Step 1: Write migration**

Create `supabase/migrations/001_initial_schema.sql`:

```sql
-- Profiles (extends Supabase auth.users)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  business_name TEXT,
  logo_url TEXT,
  email TEXT,
  default_payment_terms_days INTEGER DEFAULT 30,
  stripe_account_id TEXT,
  stripe_customer_id TEXT,
  signing_provider TEXT CHECK (signing_provider IN ('docusign', 'dropbox_sign')),
  signing_access_token TEXT,
  signing_refresh_token TEXT,
  subscription_tier TEXT DEFAULT 'free' CHECK (subscription_tier IN ('free', 'pro')),
  tos_accepted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name)
  VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'full_name');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Clients
CREATE TABLE clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  company TEXT,
  phone TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can CRUD own clients" ON clients FOR ALL USING (auth.uid() = user_id);

-- Invoices
CREATE TABLE invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  invoice_number TEXT NOT NULL,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft','sent','viewed','overdue','paid','cancelled')),
  amount DECIMAL NOT NULL,
  currency TEXT DEFAULT 'USD',
  due_date DATE NOT NULL,
  paid_date DATE,
  line_items JSONB NOT NULL DEFAULT '[]',
  notes TEXT,
  stripe_payment_link TEXT,
  view_count INTEGER DEFAULT 0,
  first_viewed_at TIMESTAMPTZ,
  last_viewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can CRUD own invoices" ON invoices FOR ALL USING (auth.uid() = user_id);

-- Reminder stages
CREATE TABLE reminder_stages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  stage TEXT NOT NULL CHECK (stage IN ('reminder_friendly','reminder_firm','reminder_final')),
  stage_number SMALLINT NOT NULL CHECK (stage_number BETWEEN 1 AND 3),
  scheduled_for TIMESTAMPTZ NOT NULL,
  sent_at TIMESTAMPTZ,
  channel TEXT NOT NULL DEFAULT 'email',
  message_content TEXT,
  is_paused BOOLEAN DEFAULT false,
  is_skipped BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE reminder_stages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can CRUD own reminder stages" ON reminder_stages FOR ALL
  USING (EXISTS (SELECT 1 FROM invoices WHERE invoices.id = reminder_stages.invoice_id AND invoices.user_id = auth.uid()));

-- Contracts
CREATE TABLE contracts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  template_used TEXT,
  content_md TEXT NOT NULL,
  pdf_url TEXT,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft','sent','signing_pending','signed_by_client','signed_by_both','active','completed')),
  sent_at TIMESTAMPTZ,
  signing_provider TEXT CHECK (signing_provider IN ('docusign', 'dropbox_sign', 'external')),
  signing_envelope_id TEXT,
  signing_url TEXT,
  client_signed_at TIMESTAMPTZ,
  user_signed_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE contracts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can CRUD own contracts" ON contracts FOR ALL USING (auth.uid() = user_id);

-- Projects
CREATE TABLE projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  description TEXT,
  hourly_rate DECIMAL,
  status TEXT DEFAULT 'active' CHECK (status IN ('active','completed','archived')),
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can CRUD own projects" ON projects FOR ALL USING (auth.uid() = user_id);

-- Time entries
CREATE TABLE time_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  description TEXT,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ,
  duration_minutes INTEGER,
  is_running BOOLEAN DEFAULT false,
  is_billable BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE time_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can CRUD own time entries" ON time_entries FOR ALL USING (auth.uid() = user_id);

-- Tasks
CREATE TABLE tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'todo' CHECK (status IN ('todo','in_progress','done')),
  priority TEXT DEFAULT 'medium' CHECK (priority IN ('low','medium','high')),
  due_date DATE,
  estimated_hours DECIMAL,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can CRUD own tasks" ON tasks FOR ALL USING (auth.uid() = user_id);

-- Expenses
CREATE TABLE expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  amount DECIMAL NOT NULL,
  currency TEXT DEFAULT 'USD',
  category TEXT NOT NULL CHECK (category IN ('software','travel','equipment','office','marketing','meals','other')),
  description TEXT NOT NULL,
  date DATE NOT NULL,
  receipt_url TEXT,
  is_billable BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can CRUD own expenses" ON expenses FOR ALL USING (auth.uid() = user_id);

-- Indexes for common queries
CREATE INDEX idx_invoices_user_status ON invoices(user_id, status);
CREATE INDEX idx_invoices_client ON invoices(client_id);
CREATE INDEX idx_reminder_stages_scheduled ON reminder_stages(scheduled_for) WHERE sent_at IS NULL AND is_paused = false AND is_skipped = false;
CREATE INDEX idx_time_entries_project ON time_entries(project_id);
CREATE INDEX idx_time_entries_running ON time_entries(user_id) WHERE is_running = true;
CREATE INDEX idx_tasks_project ON tasks(project_id);
CREATE INDEX idx_expenses_user_date ON expenses(user_id, date);

-- Storage bucket for receipts and logos
INSERT INTO storage.buckets (id, name, public) VALUES ('receipts', 'receipts', false);
INSERT INTO storage.buckets (id, name, public) VALUES ('logos', 'logos', true);
INSERT INTO storage.buckets (id, name, public) VALUES ('contract-pdfs', 'contract-pdfs', false);

CREATE POLICY "Users can upload own receipts" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'receipts' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Users can view own receipts" ON storage.objects FOR SELECT
  USING (bucket_id = 'receipts' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Users can upload own logo" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'logos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Anyone can view logos" ON storage.objects FOR SELECT
  USING (bucket_id = 'logos');
CREATE POLICY "Users can upload own contract PDFs" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'contract-pdfs' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Users can view own contract PDFs" ON storage.objects FOR SELECT
  USING (bucket_id = 'contract-pdfs' AND (storage.foldername(name))[1] = auth.uid()::text);
```

- [ ] **Step 2: Apply migration to local Supabase**

```bash
npx supabase start
npx supabase db push
```

- [ ] **Step 3: Generate TypeScript types from schema**

```bash
npx supabase gen types typescript --local > src/lib/supabase/database.types.ts
```

- [ ] **Step 4: Commit**

```bash
git add supabase/ src/lib/supabase/database.types.ts
git commit -m "feat: add database schema with RLS and storage buckets"
```

---

### Task 3: Shared Utilities + Tier Limits + Theme

**Files:**

- Create: `src/lib/utils.ts`
- Create: `src/lib/tier-limits.ts`
- Create: `src/app/layout.tsx` (update with theme)
- Create: `tests/unit/tier-limits.test.ts`
- Create: `tests/unit/utils.test.ts`

- [ ] **Step 1: Write tier limits tests**

Create `tests/unit/tier-limits.test.ts`:

```typescript
import { describe, expect, it } from "vitest";
import {
  canCreateContract,
  canCreateExpense,
  canCreateInvoice,
  canCreateProject,
  canUseReminderStage,
  getReminderStagesForTier,
} from "@/lib/tier-limits";

describe("tier-limits", () => {
  describe("free tier", () => {
    it("allows 3 invoices per month", () => {
      expect(canCreateInvoice("free", 2)).toBe(true);
      expect(canCreateInvoice("free", 3)).toBe(false);
    });

    it("allows 1 contract per month", () => {
      expect(canCreateContract("free", 0)).toBe(true);
      expect(canCreateContract("free", 1)).toBe(false);
    });

    it("allows 3 projects", () => {
      expect(canCreateProject("free", 2)).toBe(true);
      expect(canCreateProject("free", 3)).toBe(false);
    });

    it("allows 10 expenses per month", () => {
      expect(canCreateExpense("free", 9)).toBe(true);
      expect(canCreateExpense("free", 10)).toBe(false);
    });

    it("allows only stage 1 reminders", () => {
      expect(canUseReminderStage("free", 1)).toBe(true);
      expect(canUseReminderStage("free", 2)).toBe(false);
      expect(canUseReminderStage("free", 3)).toBe(false);
    });

    it("returns only 1 reminder stage", () => {
      expect(getReminderStagesForTier("free")).toEqual([1]);
    });
  });

  describe("pro tier", () => {
    it("allows unlimited invoices", () => {
      expect(canCreateInvoice("pro", 999)).toBe(true);
    });

    it("allows unlimited contracts", () => {
      expect(canCreateContract("pro", 999)).toBe(true);
    });

    it("allows unlimited projects", () => {
      expect(canCreateProject("pro", 999)).toBe(true);
    });

    it("allows unlimited expenses", () => {
      expect(canCreateExpense("pro", 999)).toBe(true);
    });

    it("allows all 3 reminder stages", () => {
      expect(canUseReminderStage("pro", 1)).toBe(true);
      expect(canUseReminderStage("pro", 2)).toBe(true);
      expect(canUseReminderStage("pro", 3)).toBe(true);
    });

    it("returns all 3 reminder stages", () => {
      expect(getReminderStagesForTier("pro")).toEqual([1, 2, 3]);
    });
  });
});
```

- [ ] **Step 2: Run tests - verify they fail**

```bash
npx vitest run tests/unit/tier-limits.test.ts
```

Expected: FAIL - module not found.

- [ ] **Step 3: Implement tier limits**

Create `src/lib/tier-limits.ts`:

```typescript
import type { SubscriptionTier } from "@/types";

const LIMITS = {
  free: {
    invoicesPerMonth: 3,
    contractsPerMonth: 1,
    maxProjects: 3,
    expensesPerMonth: 10,
    maxReminderStage: 1,
  },
  pro: {
    invoicesPerMonth: Infinity,
    contractsPerMonth: Infinity,
    maxProjects: Infinity,
    expensesPerMonth: Infinity,
    maxReminderStage: 3,
  },
} as const;

export function canCreateInvoice(
  tier: SubscriptionTier,
  currentCount: number,
): boolean {
  return currentCount < LIMITS[tier].invoicesPerMonth;
}

export function canCreateContract(
  tier: SubscriptionTier,
  currentCount: number,
): boolean {
  return currentCount < LIMITS[tier].contractsPerMonth;
}

export function canCreateProject(
  tier: SubscriptionTier,
  currentCount: number,
): boolean {
  return currentCount < LIMITS[tier].maxProjects;
}

export function canCreateExpense(
  tier: SubscriptionTier,
  currentCount: number,
): boolean {
  return currentCount < LIMITS[tier].expensesPerMonth;
}

export function canUseReminderStage(
  tier: SubscriptionTier,
  stageNumber: number,
): boolean {
  return stageNumber <= LIMITS[tier].maxReminderStage;
}

export function getReminderStagesForTier(tier: SubscriptionTier): number[] {
  const max = LIMITS[tier].maxReminderStage;
  return Array.from({ length: max }, (_, i) => i + 1);
}

export function getLimit(
  tier: SubscriptionTier,
  feature: keyof (typeof LIMITS)["free"],
): number {
  return LIMITS[tier][feature];
}
```

- [ ] **Step 4: Run tests - verify they pass**

```bash
npx vitest run tests/unit/tier-limits.test.ts
```

Expected: all 10 tests PASS.

- [ ] **Step 5: Create utils**

Create `src/lib/utils.ts`:

```typescript
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(amount);
}

export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(date));
}

export function generateInvoiceNumber(
  prefix = "INV",
  sequence: number,
): string {
  return `${prefix}-${String(sequence).padStart(4, "0")}`;
}

export function daysOverdue(dueDate: string): number {
  const due = new Date(dueDate);
  const now = new Date();
  const diff = now.getTime() - due.getTime();
  return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
}

export function calculateLineItemsTotal(
  lineItems: { quantity: number; rate: number }[],
): number {
  return lineItems.reduce((sum, item) => sum + item.quantity * item.rate, 0);
}
```

- [ ] **Step 6: Update root layout with theme + fonts**

Update `src/app/layout.tsx`:

```tsx
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "PayShield - Freelancer Business Platform",
  description:
    "Invoicing, contracts, time tracking, and payment reminders for freelancers.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`}>
        {children}
      </body>
    </html>
  );
}
```

- [ ] **Step 7: Commit**

```bash
git add .
git commit -m "feat: add tier limits, utils, theme setup"
```

---

## Phase 2: Auth & Layout (Tasks 4-5)

### Task 4: Auth Pages (Login, Signup, Onboarding with ToS)

**Files:**

- Create: `src/app/(auth)/login/page.tsx`
- Create: `src/app/(auth)/signup/page.tsx`
- Create: `src/app/(auth)/onboarding/page.tsx`
- Create: `src/components/disclaimers/disclaimer-banner.tsx`

- [ ] **Step 1: Create disclaimer banner component**

Create `src/components/disclaimers/disclaimer-banner.tsx`:

```tsx
import { AlertTriangle } from "lucide-react";

interface DisclaimerBannerProps {
  title: string;
  children: React.ReactNode;
}

export function DisclaimerBanner({ title, children }: DisclaimerBannerProps) {
  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
      <div className="flex items-center gap-2 font-medium mb-2">
        <AlertTriangle className="h-4 w-4" />
        {title}
      </div>
      <div className="text-xs leading-relaxed">{children}</div>
    </div>
  );
}
```

- [ ] **Step 2: Create login page**

Create `src/app/(auth)/login/page.tsx`:

```tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    router.push("/");
    router.refresh();
  }

  async function handleOAuth(provider: "google" | "github") {
    await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/api/auth/callback` },
    });
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAFBFC] px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">
            Sign in to PayShield
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Signing in..." : "Sign in"}
            </Button>
          </form>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-2 text-muted-foreground">or</span>
            </div>
          </div>

          <div className="space-y-2">
            <Button
              variant="outline"
              className="w-full"
              onClick={() => handleOAuth("google")}
            >
              Continue with Google
            </Button>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => handleOAuth("github")}
            >
              Continue with GitHub
            </Button>
          </div>

          <p className="mt-4 text-center text-sm text-muted-foreground">
            Don't have an account?{" "}
            <Link href="/signup" className="text-[#4C6FFF] hover:underline">
              Sign up
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
```

- [ ] **Step 3: Create signup page**

Create `src/app/(auth)/signup/page.tsx`:

```tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
      },
    });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    router.push("/onboarding");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAFBFC] px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">
            Create your PayShield account
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSignup} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Full name</Label>
              <Input
                id="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                required
              />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Creating account..." : "Create account"}
            </Button>
          </form>

          <p className="mt-4 text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link href="/login" className="text-[#4C6FFF] hover:underline">
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
```

- [ ] **Step 4: Create onboarding page with ToS acceptance**

Create `src/app/(auth)/onboarding/page.tsx`:

```tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DisclaimerBanner } from "@/components/disclaimers/disclaimer-banner";

const TOS_TEXT =
  `PayShield is a productivity and business management tool. PayShield is NOT a law firm, financial advisor, or debt collection agency. All content generated by the platform - including but not limited to invoices, contracts, and reminder emails - is provided as-is for informational and convenience purposes only.

Users are solely responsible for:
• Reviewing, editing, and approving all content before sending
• Ensuring compliance with applicable laws in their jurisdiction
• Any consequences arising from the use of generated content
• The accuracy of information they provide to the platform
• Their own business decisions based on platform data

PayShield disclaims all liability for:
• Outcomes of sending invoices, reminders, or any communications
• Damage to client relationships resulting from reminder communications
• Legal enforceability of generated contracts
• Any financial losses, damages, or harm arising from use of the platform
• How users or their clients use, interpret, or act upon any content generated on the platform
• Non-payment by clients despite reminders
• Disputes between users and clients regarding quality, completeness, or delivery of work
• Financial losses from uncollected invoices`;

export default function OnboardingPage() {
  const [step, setStep] = useState<"tos" | "profile">("tos");
  const [tosAccepted, setTosAccepted] = useState(false);
  const [businessName, setBusinessName] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  async function handleTosAccept() {
    if (!tosAccepted) return;
    setLoading(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    await supabase
      .from("profiles")
      .update({ tos_accepted_at: new Date().toISOString() })
      .eq("id", user.id);

    setLoading(false);
    setStep("profile");
  }

  async function handleProfileComplete(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    await supabase
      .from("profiles")
      .update({ business_name: businessName || null })
      .eq("id", user.id);

    router.push("/");
    router.refresh();
  }

  if (step === "tos") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFBFC] px-4">
        <Card className="w-full max-w-lg">
          <CardHeader>
            <CardTitle>Terms of Service</CardTitle>
            <CardDescription>
              Please read and accept before continuing
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="max-h-64 overflow-y-auto rounded border p-4 text-xs leading-relaxed text-muted-foreground whitespace-pre-line">
              {TOS_TEXT}
            </div>

            <div className="flex items-start gap-2">
              <Checkbox
                id="tos"
                checked={tosAccepted}
                onCheckedChange={(checked) => setTosAccepted(checked === true)}
              />
              <Label htmlFor="tos" className="text-sm leading-snug">
                I have read and agree to the Terms of Service and Liability
                Disclaimer
              </Label>
            </div>

            <Button
              className="w-full"
              disabled={!tosAccepted || loading}
              onClick={handleTosAccept}
            >
              {loading ? "Saving..." : "Accept & Continue"}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAFBFC] px-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Set up your business</CardTitle>
          <CardDescription>
            This info appears on your invoices and contracts
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleProfileComplete} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="business">Business name (optional)</Label>
              <Input
                id="business"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g. Jane Smith Design"
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Saving..." : "Continue to dashboard"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
```

- [ ] **Step 5: Create auth callback route**

Create `src/app/api/auth/callback/route.ts`:

```typescript
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}/onboarding`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_failed`);
}
```

- [ ] **Step 6: Commit**

```bash
git add .
git commit -m "feat: add auth pages (login, signup, onboarding with ToS)"
```

---

### Task 5: Dashboard Layout (Sidebar + Topbar)

**Files:**

- Create: `src/app/(dashboard)/layout.tsx`
- Create: `src/components/layout/sidebar.tsx`
- Create: `src/components/layout/topbar.tsx`
- Create: `src/components/layout/nav-items.ts`

- [ ] **Step 1: Define navigation items**

Create `src/components/layout/nav-items.ts`:

```typescript
import {
  CheckSquare,
  Clock,
  FileText,
  LayoutDashboard,
  Receipt,
  ScrollText,
  Settings,
  Users,
} from "lucide-react";

export const navItems = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard },
  { label: "Invoices", href: "/invoices", icon: FileText },
  { label: "Clients", href: "/clients", icon: Users },
  { label: "Contracts", href: "/contracts", icon: ScrollText },
  { label: "Time", href: "/time", icon: Clock },
  { label: "Tasks", href: "/tasks", icon: CheckSquare },
  { label: "Expenses", href: "/expenses", icon: Receipt },
  { label: "Settings", href: "/settings", icon: Settings },
] as const;
```

- [ ] **Step 2: Create sidebar**

Create `src/components/layout/sidebar.tsx`:

```tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { navItems } from "./nav-items";
import { Shield } from "lucide-react";

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-white border-r">
      <div className="flex items-center gap-2 px-6 py-5 border-b">
        <Shield className="h-6 w-6 text-[#4C6FFF]" />
        <span className="text-lg font-bold">PayShield</span>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const isActive = pathname === item.href ||
            (item.href !== "/" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                isActive
                  ? "bg-[#4C6FFF]/10 text-[#4C6FFF] font-medium"
                  : "text-gray-600 hover:bg-gray-100",
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
```

- [ ] **Step 3: Create topbar**

Create `src/components/layout/topbar.tsx`:

```tsx
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export async function Topbar() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, business_name, subscription_tier")
    .eq("id", user?.id ?? "")
    .single();

  const initials = (profile?.display_name || user?.email || "U")
    .split(" ")
    .map((n: string) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <header className="sticky top-0 z-10 flex items-center justify-between border-b bg-white px-6 py-3">
      <div>
        {profile?.business_name && (
          <p className="text-sm font-medium">{profile.business_name}</p>
        )}
      </div>
      <div className="flex items-center gap-3">
        {profile?.subscription_tier === "free" && (
          <Button size="sm" variant="outline" asChild>
            <a href="/upgrade">Upgrade to Pro</a>
          </Button>
        )}
        <Avatar className="h-8 w-8">
          <AvatarFallback className="text-xs">{initials}</AvatarFallback>
        </Avatar>
      </div>
    </header>
  );
}
```

- [ ] **Step 4: Create dashboard layout**

Create `src/app/(dashboard)/layout.tsx`:

```tsx
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Check if ToS accepted
  const { data: profile } = await supabase
    .from("profiles")
    .select("tos_accepted_at")
    .eq("id", user.id)
    .single();

  if (!profile?.tos_accepted_at) {
    redirect("/onboarding");
  }

  return (
    <div className="min-h-screen bg-[#FAFBFC]">
      <Sidebar />
      <div className="md:pl-64">
        <Topbar />
        <main className="p-6">{children}</main>
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Create placeholder dashboard page**

Create `src/app/(dashboard)/page.tsx`:

```tsx
export default function DashboardPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <p className="text-muted-foreground mt-1">Welcome to PayShield</p>
    </div>
  );
}
```

- [ ] **Step 6: Commit**

```bash
git add .
git commit -m "feat: add dashboard layout with sidebar and topbar"
```

---

## Phase 3: Core Features (Tasks 6-10)

### Task 6: Clients CRUD

**Files:**

- Create: `src/app/(dashboard)/clients/page.tsx`
- Create: `src/app/(dashboard)/clients/[id]/page.tsx`
- Create: `src/components/clients/client-form.tsx`
- Create: `src/components/clients/client-table.tsx`

- [ ] **Step 1: Create client form component**

Create `src/components/clients/client-form.tsx`:

```tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Client } from "@/types";

interface ClientFormProps {
  client?: Client;
  onSuccess?: () => void;
}

export function ClientForm({ client, onSuccess }: ClientFormProps) {
  const [name, setName] = useState(client?.name ?? "");
  const [email, setEmail] = useState(client?.email ?? "");
  const [company, setCompany] = useState(client?.company ?? "");
  const [phone, setPhone] = useState(client?.phone ?? "");
  const [notes, setNotes] = useState(client?.notes ?? "");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    const data = {
      name,
      email,
      company: company || null,
      phone: phone || null,
      notes: notes || null,
    };

    if (client) {
      await supabase.from("clients").update(data).eq("id", client.id);
    } else {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      await supabase.from("clients").insert({ ...data, user_id: user!.id });
    }

    setLoading(false);
    onSuccess?.();
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="name">Name *</Label>
          <Input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Email *</Label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="company">Company</Label>
          <Input
            id="company"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone">Phone</Label>
          <Input
            id="phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
        />
      </div>
      <Button type="submit" disabled={loading}>
        {loading ? "Saving..." : client ? "Update Client" : "Add Client"}
      </Button>
    </form>
  );
}
```

- [ ] **Step 2: Create client table component**

Create `src/components/clients/client-table.tsx`:

```tsx
import Link from "next/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Client } from "@/types";

interface ClientTableProps {
  clients: Client[];
}

export function ClientTable({ clients }: ClientTableProps) {
  if (clients.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <p>No clients yet.</p>
        <p className="text-sm mt-1">Add your first client to get started.</p>
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Email</TableHead>
          <TableHead>Company</TableHead>
          <TableHead>Phone</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {clients.map((client) => (
          <TableRow key={client.id}>
            <TableCell>
              <Link
                href={`/clients/${client.id}`}
                className="font-medium text-[#4C6FFF] hover:underline"
              >
                {client.name}
              </Link>
            </TableCell>
            <TableCell>{client.email}</TableCell>
            <TableCell>{client.company || "-"}</TableCell>
            <TableCell>{client.phone || "-"}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
```

- [ ] **Step 3: Create clients list page**

Create `src/app/(dashboard)/clients/page.tsx`:

```tsx
import { createClient } from "@/lib/supabase/server";
import { ClientTable } from "@/components/clients/client-table";
import { ClientForm } from "@/components/clients/client-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus } from "lucide-react";

export default async function ClientsPage() {
  const supabase = await createClient();
  const { data: clients } = await supabase
    .from("clients")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Clients</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {clients?.length ?? 0} client{clients?.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Dialog>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Client
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Client</DialogTitle>
            </DialogHeader>
            <ClientForm />
          </DialogContent>
        </Dialog>
      </div>
      <ClientTable clients={clients ?? []} />
    </div>
  );
}
```

- [ ] **Step 4: Create client detail page**

Create `src/app/(dashboard)/clients/[id]/page.tsx`:

```tsx
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ClientForm } from "@/components/clients/client-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";

export default async function ClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: client } = await supabase
    .from("clients")
    .select("*")
    .eq("id", id)
    .single();

  if (!client) notFound();

  const { data: invoices } = await supabase
    .from("invoices")
    .select("id, invoice_number, status, amount, due_date")
    .eq("client_id", id)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{client.name}</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Details</CardTitle>
          </CardHeader>
          <CardContent>
            <ClientForm client={client} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Invoices ({invoices?.length ?? 0})</CardTitle>
          </CardHeader>
          <CardContent>
            {invoices && invoices.length > 0
              ? (
                <ul className="space-y-2">
                  {invoices.map((inv) => (
                    <li
                      key={inv.id}
                      className="flex items-center justify-between text-sm"
                    >
                      <a
                        href={`/invoices/${inv.id}`}
                        className="text-[#4C6FFF] hover:underline"
                      >
                        {inv.invoice_number}
                      </a>
                      <span className="text-muted-foreground">
                        ${inv.amount} - {inv.status}
                      </span>
                    </li>
                  ))}
                </ul>
              )
              : (
                <p className="text-sm text-muted-foreground">
                  No invoices yet
                </p>
              )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Commit**

```bash
git add .
git commit -m "feat: add clients CRUD (list, detail, add/edit)"
```

---

### Task 7: Invoice Creation + PDF + Send

This is the largest and most critical feature. I'll break it into sub-steps.

**Files:**

- Create: `src/app/(dashboard)/invoices/page.tsx`
- Create: `src/app/(dashboard)/invoices/new/page.tsx`
- Create: `src/app/(dashboard)/invoices/[id]/page.tsx`
- Create: `src/components/invoices/invoice-form.tsx`
- Create: `src/components/invoices/invoice-table.tsx`
- Create: `src/components/invoices/invoice-status-badge.tsx`
- Create: `src/components/invoices/line-item-editor.tsx`
- Create: `src/lib/pdf/invoice-pdf.ts`
- Create: `src/lib/sendgrid.ts`
- Create: `src/app/api/invoice/send/route.ts`
- Create: `src/app/api/invoice/pdf/route.ts`
- Create: `tests/unit/utils.test.ts`

- [ ] **Step 1: Write utils tests for invoice calculations**

Create `tests/unit/utils.test.ts`:

```typescript
import { describe, expect, it } from "vitest";
import {
  calculateLineItemsTotal,
  daysOverdue,
  formatCurrency,
  generateInvoiceNumber,
} from "@/lib/utils";

describe("formatCurrency", () => {
  it("formats USD correctly", () => {
    expect(formatCurrency(1500)).toBe("$1,500.00");
    expect(formatCurrency(0)).toBe("$0.00");
    expect(formatCurrency(99.9)).toBe("$99.90");
  });
});

describe("generateInvoiceNumber", () => {
  it("generates padded invoice numbers", () => {
    expect(generateInvoiceNumber("INV", 1)).toBe("INV-0001");
    expect(generateInvoiceNumber("INV", 42)).toBe("INV-0042");
    expect(generateInvoiceNumber("PS", 999)).toBe("PS-0999");
  });
});

describe("daysOverdue", () => {
  it("returns 0 for future dates", () => {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 5);
    expect(daysOverdue(futureDate.toISOString())).toBe(0);
  });

  it("returns positive for past dates", () => {
    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 10);
    expect(daysOverdue(pastDate.toISOString())).toBe(10);
  });
});

describe("calculateLineItemsTotal", () => {
  it("sums line items correctly", () => {
    const items = [
      { quantity: 2, rate: 50 },
      { quantity: 1, rate: 100 },
      { quantity: 3, rate: 25 },
    ];
    expect(calculateLineItemsTotal(items)).toBe(275);
  });

  it("returns 0 for empty array", () => {
    expect(calculateLineItemsTotal([])).toBe(0);
  });
});
```

- [ ] **Step 2: Run tests - verify they pass**

```bash
npx vitest run tests/unit/utils.test.ts
```

Expected: all tests PASS (utils already implemented in Task 3).

- [ ] **Step 3: Create invoice status badge**

Create `src/components/invoices/invoice-status-badge.tsx`:

```tsx
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { InvoiceStatus } from "@/types";

const statusConfig: Record<
  InvoiceStatus,
  { label: string; className: string }
> = {
  draft: { label: "Draft", className: "bg-gray-100 text-gray-700" },
  sent: { label: "Sent", className: "bg-blue-100 text-blue-700" },
  viewed: { label: "Viewed", className: "bg-purple-100 text-purple-700" },
  overdue: { label: "Overdue", className: "bg-red-100 text-red-700" },
  paid: { label: "Paid", className: "bg-green-100 text-green-700" },
  cancelled: { label: "Cancelled", className: "bg-gray-100 text-gray-500" },
};

export function InvoiceStatusBadge({ status }: { status: InvoiceStatus }) {
  const config = statusConfig[status];
  return (
    <Badge variant="secondary" className={cn("font-medium", config.className)}>
      {config.label}
    </Badge>
  );
}
```

- [ ] **Step 4: Create line item editor**

Create `src/components/invoices/line-item-editor.tsx`:

```tsx
"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Trash2 } from "lucide-react";
import type { LineItem } from "@/types";
import { formatCurrency } from "@/lib/utils";

interface LineItemEditorProps {
  items: LineItem[];
  onChange: (items: LineItem[]) => void;
}

export function LineItemEditor({ items, onChange }: LineItemEditorProps) {
  function addItem() {
    onChange([...items, { description: "", quantity: 1, rate: 0, amount: 0 }]);
  }

  function updateItem(index: number, field: keyof LineItem, value: string) {
    const updated = [...items];
    if (field === "description") {
      updated[index].description = value;
    } else {
      const num = parseFloat(value) || 0;
      if (field === "quantity") updated[index].quantity = num;
      if (field === "rate") updated[index].rate = num;
    }
    updated[index].amount = updated[index].quantity * updated[index].rate;
    onChange(updated);
  }

  function removeItem(index: number) {
    onChange(items.filter((_, i) => i !== index));
  }

  const total = items.reduce((sum, item) => sum + item.amount, 0);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-12 gap-2 text-xs font-medium text-muted-foreground">
        <div className="col-span-5">Description</div>
        <div className="col-span-2">Qty</div>
        <div className="col-span-2">Rate</div>
        <div className="col-span-2">Amount</div>
        <div className="col-span-1" />
      </div>

      {items.map((item, i) => (
        <div key={i} className="grid grid-cols-12 gap-2 items-center">
          <Input
            className="col-span-5"
            placeholder="Description"
            value={item.description}
            onChange={(e) =>
              updateItem(i, "description", e.target.value)}
          />
          <Input
            className="col-span-2"
            type="number"
            min="0"
            step="0.5"
            value={item.quantity}
            onChange={(e) =>
              updateItem(i, "quantity", e.target.value)}
          />
          <Input
            className="col-span-2"
            type="number"
            min="0"
            step="0.01"
            value={item.rate}
            onChange={(e) => updateItem(i, "rate", e.target.value)}
          />
          <div className="col-span-2 text-sm font-medium">
            {formatCurrency(item.amount)}
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="col-span-1"
            onClick={() => removeItem(i)}
          >
            <Trash2 className="h-4 w-4 text-muted-foreground" />
          </Button>
        </div>
      ))}

      <Button variant="outline" size="sm" onClick={addItem}>
        <Plus className="h-4 w-4 mr-1" />
        Add Line Item
      </Button>

      <div className="flex justify-end pt-2 border-t">
        <div className="text-lg font-bold">Total: {formatCurrency(total)}</div>
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Create invoice form**

Create `src/components/invoices/invoice-form.tsx`:

```tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LineItemEditor } from "./line-item-editor";
import { generateInvoiceNumber } from "@/lib/utils";
import type { Client, LineItem } from "@/types";

interface InvoiceFormProps {
  clients: Client[];
  nextInvoiceNumber: number;
}

export function InvoiceForm({ clients, nextInvoiceNumber }: InvoiceFormProps) {
  const [clientId, setClientId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");
  const [lineItems, setLineItems] = useState<LineItem[]>([
    { description: "", quantity: 1, rate: 0, amount: 0 },
  ]);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  const total = lineItems.reduce((sum, item) => sum + item.amount, 0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (total <= 0) return;
    setLoading(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from("invoices")
      .insert({
        user_id: user!.id,
        client_id: clientId || null,
        invoice_number: generateInvoiceNumber("INV", nextInvoiceNumber),
        amount: total,
        due_date: dueDate,
        line_items: lineItems.filter((item) =>
          item.description && item.amount > 0
        ),
        notes: notes || null,
      })
      .select()
      .single();

    if (data) {
      router.push(`/invoices/${data.id}`);
    }
    setLoading(false);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Client</Label>
          <Select value={clientId} onValueChange={setClientId}>
            <SelectTrigger>
              <SelectValue placeholder="Select a client" />
            </SelectTrigger>
            <SelectContent>
              {clients.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="dueDate">Due Date *</Label>
          <Input
            id="dueDate"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            required
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Line Items</Label>
        <LineItemEditor items={lineItems} onChange={setLineItems} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Payment terms, thank you message, etc."
          rows={3}
        />
      </div>

      <div className="flex gap-3">
        <Button type="submit" disabled={loading || total <= 0}>
          {loading ? "Creating..." : "Create Invoice"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => router.back()}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
```

- [ ] **Step 6: Create invoice list page, new page, and detail page**

Create `src/app/(dashboard)/invoices/page.tsx`:

```tsx
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { InvoiceStatusBadge } from "@/components/invoices/invoice-status-badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Plus } from "lucide-react";

export default async function InvoicesPage() {
  const supabase = await createClient();
  const { data: invoices } = await supabase
    .from("invoices")
    .select("*, client:clients(name)")
    .order("created_at", { ascending: false });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Invoices</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {invoices?.length ?? 0} invoice{invoices?.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Button asChild>
          <Link href="/invoices/new">
            <Plus className="h-4 w-4 mr-2" />
            New Invoice
          </Link>
        </Button>
      </div>

      {invoices && invoices.length > 0
        ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice #</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices.map((inv: any) => (
                <TableRow key={inv.id}>
                  <TableCell>
                    <Link
                      href={`/invoices/${inv.id}`}
                      className="font-medium text-[#4C6FFF] hover:underline"
                    >
                      {inv.invoice_number}
                    </Link>
                  </TableCell>
                  <TableCell>{inv.client?.name || "-"}</TableCell>
                  <TableCell>{formatCurrency(inv.amount)}</TableCell>
                  <TableCell>{formatDate(inv.due_date)}</TableCell>
                  <TableCell>
                    <InvoiceStatusBadge status={inv.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )
        : (
          <div className="text-center py-12 text-muted-foreground">
            <p>No invoices yet.</p>
            <p className="text-sm mt-1">
              Create your first invoice to get started.
            </p>
          </div>
        )}
    </div>
  );
}
```

Create `src/app/(dashboard)/invoices/new/page.tsx`:

```tsx
import { createClient } from "@/lib/supabase/server";
import { InvoiceForm } from "@/components/invoices/invoice-form";

export default async function NewInvoicePage() {
  const supabase = await createClient();

  const { data: clients } = await supabase
    .from("clients")
    .select("*")
    .order("name");

  const { count } = await supabase
    .from("invoices")
    .select("*", { count: "exact", head: true });

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold mb-6">New Invoice</h1>
      <InvoiceForm
        clients={clients ?? []}
        nextInvoiceNumber={(count ?? 0) + 1}
      />
    </div>
  );
}
```

Create `src/app/(dashboard)/invoices/[id]/page.tsx`:

```tsx
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { InvoiceStatusBadge } from "@/components/invoices/invoice-status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { daysOverdue, formatCurrency, formatDate } from "@/lib/utils";
import { Download, Eye, Send } from "lucide-react";
import type { LineItem } from "@/types";

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: invoice } = await supabase
    .from("invoices")
    .select("*, client:clients(*)")
    .eq("id", id)
    .single();

  if (!invoice) notFound();

  const { data: reminders } = await supabase
    .from("reminder_stages")
    .select("*")
    .eq("invoice_id", id)
    .order("stage_number");

  const overdue = daysOverdue(invoice.due_date);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{invoice.invoice_number}</h1>
          <p className="text-muted-foreground mt-1">
            {invoice.client?.name || "No client"} - Due{" "}
            {formatDate(invoice.due_date)}
            {overdue > 0 && invoice.status !== "paid" && (
              <span className="text-red-600 ml-2">
                ({overdue} days overdue)
              </span>
            )}
          </p>
        </div>
        <div className="flex gap-2">
          <InvoiceStatusBadge status={invoice.status} />
          {invoice.status === "draft" && (
            <form action={`/api/invoice/send`} method="POST">
              <input type="hidden" name="invoiceId" value={invoice.id} />
              <Button type="submit" size="sm">
                <Send className="h-4 w-4 mr-1" />
                Send Invoice
              </Button>
            </form>
          )}
          <Button variant="outline" size="sm" asChild>
            <a href={`/api/invoice/pdf?id=${invoice.id}`} target="_blank">
              <Download className="h-4 w-4 mr-1" />
              PDF
            </a>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Line Items</CardTitle>
          </CardHeader>
          <CardContent>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th className="text-left py-2">Description</th>
                  <th className="text-right py-2">Qty</th>
                  <th className="text-right py-2">Rate</th>
                  <th className="text-right py-2">Amount</th>
                </tr>
              </thead>
              <tbody>
                {(invoice.line_items as LineItem[]).map(
                  (item: LineItem, i: number) => (
                    <tr key={i} className="border-b">
                      <td className="py-2">{item.description}</td>
                      <td className="text-right py-2">{item.quantity}</td>
                      <td className="text-right py-2">
                        {formatCurrency(item.rate)}
                      </td>
                      <td className="text-right py-2 font-medium">
                        {formatCurrency(item.amount)}
                      </td>
                    </tr>
                  ),
                )}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={3} className="text-right py-3 font-bold">
                    Total
                  </td>
                  <td className="text-right py-3 font-bold text-lg">
                    {formatCurrency(invoice.amount)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Tracking</CardTitle>
            </CardHeader>
            <CardContent className="text-sm space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Views</span>
                <span className="flex items-center gap-1">
                  <Eye className="h-3 w-3" /> {invoice.view_count}
                </span>
              </div>
              {invoice.first_viewed_at && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">First viewed</span>
                  <span>{formatDate(invoice.first_viewed_at)}</span>
                </div>
              )}
              {invoice.stripe_payment_link && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Payment link</span>
                  <span className="text-green-600">Active</span>
                </div>
              )}
            </CardContent>
          </Card>

          {reminders && reminders.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Reminders</CardTitle>
              </CardHeader>
              <CardContent className="text-sm space-y-2">
                {reminders.map((r: any) => (
                  <div
                    key={r.id}
                    className="flex justify-between items-center"
                  >
                    <span className="capitalize">
                      {r.stage.replace("reminder_", "")}
                    </span>
                    <span
                      className={r.sent_at
                        ? "text-green-600"
                        : r.is_paused
                        ? "text-amber-600"
                        : "text-muted-foreground"}
                    >
                      {r.sent_at
                        ? `Sent ${formatDate(r.sent_at)}`
                        : r.is_paused
                        ? "Paused"
                        : `Scheduled ${formatDate(r.scheduled_for)}`}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 7: Create SendGrid helper**

Create `src/lib/sendgrid.ts`:

```typescript
const SENDGRID_API_KEY = process.env.SENDGRID_API_KEY!;
const FROM_EMAIL = process.env.SENDGRID_FROM_EMAIL!;

interface SendEmailParams {
  to: string;
  subject: string;
  html: string;
}

export async function sendEmail({ to, subject, html }: SendEmailParams) {
  const response = await fetch("https://api.sendgrid.com/v3/mail/send", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${SENDGRID_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      personalizations: [{ to: [{ email: to }] }],
      from: { email: FROM_EMAIL, name: "PayShield" },
      subject,
      content: [{ type: "text/html", value: html }],
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`SendGrid error: ${error}`);
  }
}
```

- [ ] **Step 8: Create invoice send API route**

Create `src/app/api/invoice/send/route.ts`:

```typescript
import { createClient } from "@/lib/supabase/server";
import { sendEmail } from "@/lib/sendgrid";
import { formatCurrency, formatDate } from "@/lib/utils";
import { redirect } from "next/navigation";

export async function POST(request: Request) {
  const formData = await request.formData();
  const invoiceId = formData.get("invoiceId") as string;

  const supabase = await createClient();

  const { data: invoice } = await supabase
    .from("invoices")
    .select("*, client:clients(*), user_id")
    .eq("id", invoiceId)
    .single();

  if (!invoice || !invoice.client) {
    redirect(`/invoices/${invoiceId}?error=missing_client`);
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("business_name, display_name")
    .eq("id", invoice.user_id)
    .single();

  const senderName = profile?.business_name || profile?.display_name ||
    "A freelancer";
  const paymentLink = invoice.stripe_payment_link
    ? `<p><a href="${invoice.stripe_payment_link}" style="background:#4C6FFF;color:white;padding:12px 24px;border-radius:6px;text-decoration:none;display:inline-block;margin-top:16px;">Pay ${
      formatCurrency(invoice.amount)
    }</a></p>`
    : "";

  await sendEmail({
    to: invoice.client.email,
    subject: `Invoice ${invoice.invoice_number} from ${senderName}`,
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto;">
        <h2>Invoice ${invoice.invoice_number}</h2>
        <p>Hi ${invoice.client.name},</p>
        <p>${senderName} has sent you an invoice for <strong>${
      formatCurrency(invoice.amount)
    }</strong>, due on <strong>${formatDate(invoice.due_date)}</strong>.</p>
        ${paymentLink}
        <hr style="margin:24px 0;border:none;border-top:1px solid #eee;" />
        <p style="color:#999;font-size:12px;">Sent via PayShield</p>
      </div>
    `,
  });

  await supabase
    .from("invoices")
    .update({ status: "sent" })
    .eq("id", invoiceId);

  redirect(`/invoices/${invoiceId}`);
}
```

- [ ] **Step 9: Commit**

```bash
git add .
git commit -m "feat: add invoicing (create, list, detail, send via email)"
```

---

> **Note:** Tasks 8-14 follow the same pattern. Due to the plan size, I'm
> summarizing them with file lists and key implementation details. Each task
> still follows TDD: test → implement → verify → commit.

### Task 8: Automated Payment Reminders (3-Stage)

**Files:**

- Create: `src/lib/reminders.ts` - scheduling logic: given an invoice due date +
  tier, generate 3 reminder stages with dates
- Create: `src/app/api/reminders/process/route.ts` - cron endpoint: query
  `reminder_stages` where
  `scheduled_for <= now() AND sent_at IS NULL AND is_paused = false AND is_skipped = false`,
  send email via SendGrid, update `sent_at`
- Create: `src/components/invoices/reminder-timeline.tsx` - visual timeline
  showing 3 stages with status (scheduled/sent/paused)
- Create: `tests/unit/reminders.test.ts` - test scheduling logic: correct dates,
  tier gating (free = stage 1 only)
- Modify: `src/app/(dashboard)/invoices/[id]/page.tsx` - add reminder controls
  (pause/skip per stage)
- Modify: invoice send route - auto-create reminder stages when invoice is sent

**Key logic in `src/lib/reminders.ts`:**

```typescript
export function createReminderSchedule(
  dueDate: string,
  tier: SubscriptionTier,
) {
  const due = new Date(dueDate);
  const stages = getReminderStagesForTier(tier);
  const offsets = { 1: 1, 2: 7, 3: 14 }; // days after due date
  const stageNames = {
    1: "reminder_friendly",
    2: "reminder_firm",
    3: "reminder_final",
  };

  return stages.map((num) => ({
    stage: stageNames[num as keyof typeof stageNames],
    stage_number: num,
    scheduled_for: addDays(due, offsets[num as keyof typeof offsets])
      .toISOString(),
    channel: "email",
  }));
}
```

- [ ] Steps: Write test → implement scheduling → implement cron route → add UI
      timeline → commit

```bash
git commit -m "feat: add 3-stage automated payment reminders"
```

---

### Task 9: Contracts (Generate + Track + External Signing)

**Files:**

- Create: `src/app/(dashboard)/contracts/page.tsx`
- Create: `src/app/(dashboard)/contracts/new/page.tsx`
- Create: `src/app/(dashboard)/contracts/[id]/page.tsx`
- Create: `src/components/contracts/contract-form.tsx`
- Create: `src/components/contracts/template-selector.tsx`
- Create: `src/components/contracts/signing-options.tsx` - shows
  DocuSign/Dropbox Sign button if connected, free signing links if not
- Create: `src/lib/contracts/templates.ts` - 5 template definitions with
  variable placeholders
- Create: `src/lib/pdf/contract-pdf.ts` - generate contract PDF from markdown
- Create: `public/templates/freelance-service.md` - Freelance Service Agreement
  template
- Create: `public/templates/project-based.md` - Project-Based Contract template
- Create: `public/templates/retainer.md` - Retainer Agreement template
- Create: `public/templates/nda.md` - NDA template
- Create: `public/templates/subcontractor.md` - Subcontractor Agreement template
- Create: `src/app/api/contracts/pdf/route.ts`

**Key: signing-options.tsx** shows two paths:

1. If `profile.signing_provider` is set → "Send for Signing" button (calls
   DocuSign/Dropbox Sign API via user's own account)
2. If not → show links to DocuSign Free, Smallpdf, Adobe Acrobat Sign with
   disclaimer

- [ ] Steps: Create templates → implement template selector → contract form →
      PDF generation → signing options → list/detail pages → commit

```bash
git commit -m "feat: add contracts (generate, track, external signing)"
```

---

### Task 10: Time Tracking + Timer

**Files:**

- Create: `src/app/(dashboard)/time/page.tsx`
- Create: `src/components/time/timer-widget.tsx` - start/stop timer, persists in
  localStorage + Supabase
- Create: `src/components/time/time-entry-form.tsx` - manual time entry
- Create: `src/components/time/weekly-view.tsx` - hours by project/day

**Key: timer-widget.tsx** uses `localStorage` to persist the running timer
across page navigation. On start: create `time_entry` with `is_running=true`. On
stop: update `end_time` and `duration_minutes`. Timer displayed in topbar when
running.

- [ ] Steps: Timer widget → manual entry form → weekly view → integrate into
      topbar → commit

```bash
git commit -m "feat: add time tracking with browser timer"
```

---

### Task 11: Tasks

**Files:**

- Create: `src/app/(dashboard)/tasks/page.tsx`
- Create: `src/components/tasks/task-list.tsx`
- Create: `src/components/tasks/task-card.tsx`

Simple per-project task list. No complex PM. Status toggle, priority, due date.
"Start Timer" button on each task creates a time entry linked to the task's
project.

- [ ] Steps: Task card → task list → tasks page with project filter → start
      timer from task → commit

```bash
git commit -m "feat: add task management (per-project, simple list)"
```

---

### Task 12: Expenses

**Files:**

- Create: `src/app/(dashboard)/expenses/page.tsx`
- Create: `src/app/(dashboard)/expenses/new/page.tsx`
- Create: `src/components/expenses/expense-form.tsx`
- Create: `src/components/expenses/expense-table.tsx`
- Create: `src/components/expenses/category-chart.tsx`

Receipt upload via Supabase Storage. Billable toggle. CSV export. Monthly
category breakdown with simple bar chart (can use a lightweight chart or pure
CSS bars).

- [ ] Steps: Expense form with receipt upload → expense table → category chart →
      CSV export → commit

```bash
git commit -m "feat: add expense tracking with receipt uploads"
```

---

## Phase 4: Integrations (Tasks 13-15)

### Task 13: Stripe Connect (Payment Links) + Stripe Billing (Subscriptions)

**Files:**

- Create: `src/lib/stripe.ts`
- Create: `src/app/api/invoice/payment-link/route.ts`
- Create: `src/app/api/webhooks/stripe/route.ts`
- Create: `src/app/(dashboard)/upgrade/page.tsx`
- Create: `src/app/(dashboard)/settings/page.tsx`

Two Stripe integrations:

1. **Stripe Connect:** User connects their Stripe account in Settings → when
   creating invoice, "Add Payment Link" button calls API to create a Stripe
   payment link → embedded in invoice email
2. **Stripe Billing:** Upgrade page shows Pro plan → creates Stripe Checkout
   session → webhook updates `subscription_tier`

- [ ] Steps: Stripe client → Connect OAuth in settings → payment link API →
      billing checkout → webhook handler → upgrade page → commit

```bash
git commit -m "feat: add Stripe Connect (payment links) and Billing (subscriptions)"
```

---

### Task 14: SendGrid Webhooks (Invoice View Tracking)

**Files:**

- Create: `src/app/api/webhooks/sendgrid/route.ts`

SendGrid Event Webhook fires when client opens invoice email. Parse the event,
match to invoice, update `view_count`, `first_viewed_at`, `last_viewed_at`.
Optional: browser notification to freelancer.

- [ ] Steps: Webhook route → parse events → update invoice → commit

```bash
git commit -m "feat: add SendGrid webhook for invoice view tracking"
```

---

### Task 15: DocuSign/Dropbox Sign OAuth + Webhooks

**Files:**

- Create: `src/app/api/auth/docusign/callback/route.ts`
- Create: `src/app/api/auth/dropbox-sign/callback/route.ts`
- Create: `src/app/api/webhooks/docusign/route.ts`
- Create: `src/app/api/webhooks/dropbox-sign/route.ts`

OAuth flow: User clicks "Connect DocuSign" in Settings → redirects to DocuSign
OAuth → callback saves tokens to `profiles`. Webhook: when contract is signed,
update `contracts.status`.

- [ ] Steps: OAuth callbacks → save tokens → webhook handlers → update contract
      status → commit

```bash
git commit -m "feat: add DocuSign/Dropbox Sign OAuth and signing webhooks"
```

---

## Phase 5: Dashboard + Polish (Tasks 16-18)

### Task 16: Dashboard Home Page

**Files:**

- Modify: `src/app/(dashboard)/page.tsx`
- Create: `src/components/dashboard/stat-cards.tsx`
- Create: `src/components/dashboard/overdue-list.tsx`
- Create: `src/components/dashboard/activity-feed.tsx`

4 stat cards (Outstanding, Overdue, Paid This Month, Hours This Week). Overdue
invoices list with reminder status. Recent activity feed. Quick action buttons.

- [ ] Steps: Stat cards with Supabase queries → overdue list → activity feed →
      quick actions → commit

```bash
git commit -m "feat: add dashboard home with stats, overdue list, activity feed"
```

---

### Task 17: Data Export (CSV + PDF)

**Files:**

- Create: `src/app/api/export/route.ts`

Export all data as CSV (invoices, time entries, expenses). Per-invoice PDF
download already done in Task 7. This adds bulk export.

- [ ] Steps: CSV generation for each entity → download handler → add export
      buttons to pages → commit

```bash
git commit -m "feat: add CSV data export for invoices, time, expenses"
```

---

### Task 18: E2E Tests + Final Polish

**Files:**

- Create: `tests/e2e/auth.spec.ts`
- Create: `tests/e2e/invoice-flow.spec.ts`
- Create: `tests/e2e/time-to-invoice.spec.ts`
- Create: `playwright.config.ts`

- [ ] **Step 1: Install Playwright**

```bash
npx playwright install
```

- [ ] **Step 2: Write auth E2E test**

```typescript
// tests/e2e/auth.spec.ts
import { expect, test } from "@playwright/test";

test("signup → onboarding → dashboard", async ({ page }) => {
  await page.goto("/signup");
  await page.fill('[id="name"]', "Test User");
  await page.fill('[id="email"]', `test+${Date.now()}@example.com`);
  await page.fill('[id="password"]', "testpassword123");
  await page.click('button[type="submit"]');

  // Should redirect to onboarding
  await expect(page).toHaveURL(/onboarding/);

  // Accept ToS
  await page.click('[id="tos"]');
  await page.click("text=Accept & Continue");

  // Fill business name
  await page.fill('[id="business"]', "Test Business");
  await page.click("text=Continue to dashboard");

  // Should be on dashboard
  await expect(page).toHaveURL("/");
  await expect(page.locator("text=Dashboard")).toBeVisible();
});
```

- [ ] **Step 3: Write invoice flow E2E test**

```typescript
// tests/e2e/invoice-flow.spec.ts
import { expect, test } from "@playwright/test";

test("create invoice → view → send", async ({ page }) => {
  // Assumes authenticated user
  await page.goto("/invoices/new");
  await expect(page.locator("text=New Invoice")).toBeVisible();

  // Fill due date
  await page.fill('[id="dueDate"]', "2026-04-30");

  // Add line item
  await page.fill('input[placeholder="Description"]', "Web Development");
  await page.locator('input[type="number"]').nth(0).fill("10");
  await page.locator('input[type="number"]').nth(1).fill("100");

  // Submit
  await page.click("text=Create Invoice");

  // Should redirect to invoice detail
  await expect(page.locator("text=INV-")).toBeVisible();
  await expect(page.locator("text=$1,000.00")).toBeVisible();
});
```

- [ ] **Step 4: Run E2E tests**

```bash
npx playwright test
```

- [ ] **Step 5: Final commit**

```bash
git add .
git commit -m "test: add E2E tests for auth and invoice flows"
```

---

## Summary

| Phase            | Tasks | What Gets Built                                                       |
| ---------------- | ----- | --------------------------------------------------------------------- |
| 1. Foundation    | 1-3   | Project scaffold, database, types, tier limits, utils                 |
| 2. Auth & Layout | 4-5   | Login, signup, onboarding (ToS), sidebar, topbar                      |
| 3. Core Features | 6-12  | Clients, invoices, reminders, contracts, time, tasks, expenses        |
| 4. Integrations  | 13-15 | Stripe (payments + billing), SendGrid webhooks, DocuSign/Dropbox Sign |
| 5. Polish        | 16-18 | Dashboard home, data export, E2E tests                                |

**Total: 18 tasks. Estimated: 5-7 weeks for a solo dev with Claude Code.**

After each phase, the app is usable:

- After Phase 2: Can sign up and see the dashboard
- After Phase 3: Can manage clients, create invoices, track time, expenses
- After Phase 4: Can accept payments and get signing integration
- After Phase 5: Full dashboard with metrics and tested flows
