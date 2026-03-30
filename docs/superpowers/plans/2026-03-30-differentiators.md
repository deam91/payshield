# PayShield Differentiators Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the 3 core differentiators — 5-stage escalation engine, demand letter templates, and client payment scores — that make PayShield unique in the freelancer tools market.

**Architecture:** Extends the existing reminder/escalation system (3 stages → 5 stages) with late fee auto-calculation and demand letter generation. Client payment scores are computed on-the-fly from invoice history. All features follow existing Supabase + Next.js App Router + shadcn/ui patterns.

**Tech Stack:** Next.js 16, Supabase (Postgres + RLS + Storage), Resend (email), jsPDF (PDF generation), Vitest (testing), Tailwind CSS v4, shadcn/ui

---

## File Structure

### New Files
- `supabase/migrations/002_escalation_and_demand_letters.sql` — DB migration for new columns/tables
- `src/lib/demand-letters/templates.ts` — 5 pre-written demand letter templates with variable substitution
- `src/lib/demand-letters/pdf.ts` — PDF generation for demand letters
- `src/lib/late-fees.ts` — Late fee calculation logic
- `src/lib/payment-scores.ts` — Client payment score computation
- `src/lib/payment-scores-server.ts` — Server-side score fetcher helper
- `src/components/invoices/demand-letter-dialog.tsx` — Template picker + editor + send dialog
- `src/components/invoices/escalation-actions.tsx` — Manual override buttons for skip-to-stage
- `src/components/clients/payment-score-badge.tsx` — Color-coded score badge component
- `src/app/api/invoice/demand-letter/route.ts` — API route for creating/sending demand letters
- `src/app/api/invoice/apply-late-fee/route.ts` — API route for applying late fees
- `src/app/api/invoice/skip-to-stage/route.ts` — API route for manual stage override
- `tests/unit/late-fees.test.ts` — Late fee calculation tests
- `tests/unit/payment-scores.test.ts` — Payment score computation tests
- `tests/unit/demand-letter-templates.test.ts` — Template variable substitution tests
- `tests/unit/types-check.test.ts` — Type verification tests

### Modified Files
- `src/types/index.ts` — Add new types (DemandLetter, extended ReminderStage, Profile fields, Invoice fields)
- `src/lib/tier-limits.ts` — Change maxReminderStage from 3 to 5 for pro
- `src/lib/reminders.ts` — Add stages 4 and 5 to STAGE_CONFIG, add new email templates
- `src/components/settings/settings-content.tsx` — Add late fee configuration section
- `src/app/api/settings/profile/route.ts` — Accept late fee fields
- `src/app/api/reminders/process/route.ts` — Handle stage 4 (late fee warning) and stage 5 (demand letter notification)
- `src/app/(dashboard)/invoices/[id]/page.tsx` — Add escalation actions, demand letter button, late fee display
- `src/components/invoices/reminder-timeline.tsx` — Support stages 4-5 labels and styles
- `src/app/(dashboard)/clients/page.tsx` — Add payment score badges to client list
- `src/app/(dashboard)/clients/[id]/page.tsx` — Add payment score section
- `src/components/clients/client-table.tsx` — Add score column
- `src/app/(dashboard)/invoices/new/page.tsx` — Show client payment nudge
- `src/components/invoices/invoice-form.tsx` — Display payment score nudge
- `src/components/dashboard/overdue-list.tsx` — Add score badges
- `tests/unit/tier-limits.test.ts` — Update for 5 stages
- `tests/unit/reminders.test.ts` — Update for 5 stages

---

## Task 1: Database Migration

**Files:**
- Create: `supabase/migrations/002_escalation_and_demand_letters.sql`

- [ ] **Step 1: Write the migration SQL**

```sql
-- supabase/migrations/002_escalation_and_demand_letters.sql
-- Extends escalation to 5 stages, adds late fee support, demand letters table

-- ============================================================================
-- PROFILE: Late fee settings
-- ============================================================================
ALTER TABLE profiles
  ADD COLUMN late_fee_type TEXT DEFAULT 'percentage' CHECK (late_fee_type IN ('flat', 'percentage')),
  ADD COLUMN late_fee_value DECIMAL DEFAULT 5,
  ADD COLUMN late_fee_grace_days INTEGER DEFAULT 7;

-- ============================================================================
-- INVOICES: Late fee tracking
-- ============================================================================
ALTER TABLE invoices
  ADD COLUMN late_fee_amount DECIMAL DEFAULT 0,
  ADD COLUMN late_fee_applied_at TIMESTAMPTZ;

-- ============================================================================
-- REMINDER STAGES: Extend to 5 stages
-- ============================================================================
ALTER TABLE reminder_stages
  DROP CONSTRAINT reminder_stages_stage_check,
  ADD CONSTRAINT reminder_stages_stage_check
    CHECK (stage IN ('reminder_friendly','reminder_firm','reminder_final','late_fee_warning','demand_letter'));

ALTER TABLE reminder_stages
  DROP CONSTRAINT reminder_stages_stage_number_check,
  ADD CONSTRAINT reminder_stages_stage_number_check
    CHECK (stage_number BETWEEN 1 AND 5);

-- ============================================================================
-- DEMAND LETTERS
-- ============================================================================
CREATE TABLE demand_letters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  template_used TEXT NOT NULL,
  content_html TEXT NOT NULL,
  sent_via TEXT CHECK (sent_via IN ('pdf', 'clipboard', 'email')),
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- RLS for demand_letters
ALTER TABLE demand_letters ENABLE ROW LEVEL SECURITY;

CREATE POLICY "demand_letters_select_own" ON demand_letters
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "demand_letters_insert_own" ON demand_letters
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "demand_letters_update_own" ON demand_letters
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "demand_letters_delete_own" ON demand_letters
  FOR DELETE USING (auth.uid() = user_id);

-- Index for demand letters by invoice
CREATE INDEX idx_demand_letters_invoice ON demand_letters(invoice_id);
```

- [ ] **Step 2: Apply the migration to your local Supabase**

Run: `cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield && npx supabase db push`

If you're using the Supabase dashboard instead of local CLI, paste the SQL into the SQL Editor and run it.

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/002_escalation_and_demand_letters.sql
git commit -m "feat: add migration for 5-stage escalation, late fees, demand letters"
```

---

## Task 2: Extend Types

**Files:**
- Modify: `src/types/index.ts`
- Create: `tests/unit/types-check.test.ts`

- [ ] **Step 1: Write the failing test**

Create `tests/unit/types-check.test.ts`:

```typescript
import { describe, it, expect } from "vitest";
import type { ReminderStage, Profile, Invoice, DemandLetter } from "@/types";

describe("extended types", () => {
  it("ReminderStage includes new stages", () => {
    const stages: ReminderStage[] = [
      "reminder_friendly",
      "reminder_firm",
      "reminder_final",
      "late_fee_warning",
      "demand_letter",
    ];
    expect(stages).toHaveLength(5);
  });

  it("DemandLetter type has required fields", () => {
    const letter: DemandLetter = {
      id: "test",
      invoice_id: "inv-1",
      user_id: "user-1",
      template_used: "standard",
      content_html: "<p>Test</p>",
      sent_via: "email",
      sent_at: "2026-04-01T00:00:00Z",
      created_at: "2026-04-01T00:00:00Z",
    };
    expect(letter.template_used).toBe("standard");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield && npx vitest run tests/unit/types-check.test.ts`

Expected: FAIL — `DemandLetter` type doesn't exist, `ReminderStage` doesn't include new values.

- [ ] **Step 3: Update types**

In `src/types/index.ts`, make these changes:

Replace:
```typescript
export type ReminderStage = "reminder_friendly" | "reminder_firm" | "reminder_final";
```
With:
```typescript
export type ReminderStage = "reminder_friendly" | "reminder_firm" | "reminder_final" | "late_fee_warning" | "demand_letter";
```

Add to the `Profile` interface (after `tax_id: string | null;`):
```typescript
  late_fee_type: "flat" | "percentage";
  late_fee_value: number;
  late_fee_grace_days: number;
```

Add to the `Invoice` interface (after `discount_amount: number;`):
```typescript
  late_fee_amount: number;
  late_fee_applied_at: string | null;
```

Add at the end of the file:
```typescript
export type DemandLetterTemplate = "standard" | "firm" | "final_notice" | "contractor" | "international";

export interface DemandLetter {
  id: string;
  invoice_id: string;
  user_id: string;
  template_used: DemandLetterTemplate | string;
  content_html: string;
  sent_via: "pdf" | "clipboard" | "email" | null;
  sent_at: string | null;
  created_at: string;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield && npx vitest run tests/unit/types-check.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/types/index.ts tests/unit/types-check.test.ts
git commit -m "feat: extend types for 5-stage escalation, late fees, demand letters"
```

---

## Task 3: Extend Tier Limits (3 → 5 stages for Pro)

**Files:**
- Modify: `src/lib/tier-limits.ts`
- Modify: `tests/unit/tier-limits.test.ts`

- [ ] **Step 1: Update the existing tests**

In `tests/unit/tier-limits.test.ts`, replace the pro tier reminder tests:

```typescript
    it("allows all 5 reminder stages", () => {
      expect(canUseReminderStage("pro", 1)).toBe(true);
      expect(canUseReminderStage("pro", 2)).toBe(true);
      expect(canUseReminderStage("pro", 3)).toBe(true);
      expect(canUseReminderStage("pro", 4)).toBe(true);
      expect(canUseReminderStage("pro", 5)).toBe(true);
      expect(canUseReminderStage("pro", 6)).toBe(false);
    });
    it("returns all 5 reminder stages", () => { expect(getReminderStagesForTier("pro")).toEqual([1, 2, 3, 4, 5]); });
```

Add a free tier test:
```typescript
    it("blocks stages 2-5", () => {
      expect(canUseReminderStage("free", 2)).toBe(false);
      expect(canUseReminderStage("free", 4)).toBe(false);
      expect(canUseReminderStage("free", 5)).toBe(false);
    });
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield && npx vitest run tests/unit/tier-limits.test.ts`

Expected: FAIL — pro tier maxReminderStage is still 3.

- [ ] **Step 3: Update tier limits**

In `src/lib/tier-limits.ts`, replace:
```typescript
  pro: { invoicesPerMonth: Infinity, contractsPerMonth: Infinity, maxProjects: Infinity, expensesPerMonth: Infinity, maxReminderStage: 3 },
```
With:
```typescript
  pro: { invoicesPerMonth: Infinity, contractsPerMonth: Infinity, maxProjects: Infinity, expensesPerMonth: Infinity, maxReminderStage: 5 },
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield && npx vitest run tests/unit/tier-limits.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/tier-limits.ts tests/unit/tier-limits.test.ts
git commit -m "feat: extend pro tier to 5 reminder stages"
```

---

## Task 4: Extend STAGE_CONFIG and Reminder Schedule

**Files:**
- Modify: `src/lib/reminders.ts`
- Modify: `tests/unit/reminders.test.ts`

- [ ] **Step 1: Update the existing tests**

In `tests/unit/reminders.test.ts`, replace the pro tier test:
```typescript
  it("creates 5 stages for pro tier", () => {
    const stages = createReminderSchedule("2026-04-01", "pro");
    expect(stages).toHaveLength(5);
    expect(stages[0].stage).toBe("reminder_friendly");
    expect(stages[1].stage).toBe("reminder_firm");
    expect(stages[2].stage).toBe("reminder_final");
    expect(stages[3].stage).toBe("late_fee_warning");
    expect(stages[4].stage).toBe("demand_letter");
  });
```

Replace the day offsets test:
```typescript
  it("schedules correct day offsets", () => {
    const stages = createReminderSchedule("2026-04-01", "pro");
    const due = new Date("2026-04-01");

    const dayDiff = (scheduled: string) => {
      const d = new Date(scheduled);
      return Math.round((d.getTime() - due.getTime()) / (1000 * 60 * 60 * 24));
    };

    expect(dayDiff(stages[0].scheduled_for)).toBe(1);
    expect(dayDiff(stages[1].scheduled_for)).toBe(7);
    expect(dayDiff(stages[2].scheduled_for)).toBe(14);
    expect(dayDiff(stages[3].scheduled_for)).toBe(21);
    expect(dayDiff(stages[4].scheduled_for)).toBe(30);
  });
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield && npx vitest run tests/unit/reminders.test.ts`

Expected: FAIL — only 3 stages exist.

- [ ] **Step 3: Extend STAGE_CONFIG**

In `src/lib/reminders.ts`, replace the entire `STAGE_CONFIG` object:
```typescript
const STAGE_CONFIG = {
  1: {
    name: "reminder_friendly",
    dayOffset: 1,
    subject: "Friendly reminder: Invoice {number} is due",
    tone: "warm",
  },
  2: {
    name: "reminder_firm",
    dayOffset: 7,
    subject: "Follow-up: Invoice {number} is 7 days overdue",
    tone: "firm",
  },
  3: {
    name: "reminder_final",
    dayOffset: 14,
    subject: "Final reminder: Invoice {number} is 14 days overdue",
    tone: "final",
  },
  4: {
    name: "late_fee_warning",
    dayOffset: 21,
    subject: "Late fee notice: Invoice {number}",
    tone: "warning",
  },
  5: {
    name: "demand_letter",
    dayOffset: 30,
    subject: "Demand for payment: Invoice {number}",
    tone: "demand",
  },
} as const;
```

Add new tone messages in `getReminderEmailHtml`. Replace the `toneMessages` object:
```typescript
  const toneMessages: Record<string, string> = {
    warm: `Hi ${clientName}, just a friendly reminder that invoice ${invoiceNumber} for ${amount} was due on ${dueDate}. If you've already sent payment, please disregard this message.`,
    firm: `Hi ${clientName}, this is a follow-up regarding invoice ${invoiceNumber} for ${amount}, which was due on ${dueDate} and is now overdue. Please arrange payment at your earliest convenience.`,
    final: `Hi ${clientName}, this is a final reminder regarding invoice ${invoiceNumber} for ${amount}, which was due on ${dueDate}. Please arrange payment promptly to avoid any further action.`,
    warning: `Hi ${clientName}, invoice ${invoiceNumber} for ${amount} was due on ${dueDate} and remains unpaid. A late fee will be applied if payment is not received within the grace period. Please arrange payment immediately.`,
    demand: `Dear ${clientName}, this is to notify you that a formal demand letter has been drafted regarding unpaid invoice ${invoiceNumber} for ${amount}, due on ${dueDate}. Please review your PayShield dashboard for details.`,
  };
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield && npx vitest run tests/unit/reminders.test.ts`

Expected: PASS

- [ ] **Step 5: Run all tests to verify nothing broke**

Run: `cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield && npx vitest run`

Expected: ALL PASS

- [ ] **Step 6: Commit**

```bash
git add src/lib/reminders.ts tests/unit/reminders.test.ts
git commit -m "feat: extend STAGE_CONFIG to 5 stages with late fee warning and demand letter"
```

---

## Task 5: Late Fee Calculation Logic

**Files:**
- Create: `src/lib/late-fees.ts`
- Create: `tests/unit/late-fees.test.ts`

- [ ] **Step 1: Write the failing tests**

Create `tests/unit/late-fees.test.ts`:

```typescript
import { describe, it, expect } from "vitest";
import { calculateLateFee, shouldApplyLateFee } from "@/lib/late-fees";

describe("calculateLateFee", () => {
  it("calculates percentage-based late fee", () => {
    expect(calculateLateFee(1000, "percentage", 5)).toBe(50);
  });

  it("calculates flat late fee", () => {
    expect(calculateLateFee(1000, "flat", 25)).toBe(25);
  });

  it("returns 0 for zero value", () => {
    expect(calculateLateFee(1000, "percentage", 0)).toBe(0);
    expect(calculateLateFee(1000, "flat", 0)).toBe(0);
  });

  it("rounds percentage fee to 2 decimal places", () => {
    expect(calculateLateFee(333, "percentage", 7)).toBe(23.31);
  });
});

describe("shouldApplyLateFee", () => {
  it("returns true when grace period has expired", () => {
    const warningDate = new Date();
    warningDate.setDate(warningDate.getDate() - 10);
    expect(shouldApplyLateFee(warningDate.toISOString(), 7)).toBe(true);
  });

  it("returns false when grace period has not expired", () => {
    const warningDate = new Date();
    warningDate.setDate(warningDate.getDate() - 3);
    expect(shouldApplyLateFee(warningDate.toISOString(), 7)).toBe(false);
  });

  it("returns true on exact grace day boundary", () => {
    const warningDate = new Date();
    warningDate.setDate(warningDate.getDate() - 7);
    warningDate.setHours(0, 0, 0, 0);
    expect(shouldApplyLateFee(warningDate.toISOString(), 7)).toBe(true);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield && npx vitest run tests/unit/late-fees.test.ts`

Expected: FAIL — module `@/lib/late-fees` does not exist.

- [ ] **Step 3: Implement late fee logic**

Create `src/lib/late-fees.ts`:

```typescript
export function calculateLateFee(
  invoiceAmount: number,
  feeType: "flat" | "percentage",
  feeValue: number
): number {
  if (feeValue === 0) return 0;
  if (feeType === "flat") return feeValue;
  return Math.round(invoiceAmount * (feeValue / 100) * 100) / 100;
}

export function shouldApplyLateFee(
  warningSentAt: string,
  graceDays: number
): boolean {
  const warningDate = new Date(warningSentAt);
  const graceExpiry = new Date(warningDate);
  graceExpiry.setDate(graceExpiry.getDate() + graceDays);
  return new Date() >= graceExpiry;
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield && npx vitest run tests/unit/late-fees.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/late-fees.ts tests/unit/late-fees.test.ts
git commit -m "feat: add late fee calculation logic with percentage and flat fee support"
```

---

## Task 6: Late Fee Settings in Profile

**Files:**
- Modify: `src/components/settings/settings-content.tsx`
- Modify: `src/app/api/settings/profile/route.ts`

- [ ] **Step 1: Add late fee fields to settings API**

In `src/app/api/settings/profile/route.ts`, replace:
```typescript
    const { display_name, business_name } = await request.json();
```
With:
```typescript
    const body = await request.json();
```

Replace the update call:
```typescript
    const { error } = await supabase
      .from("profiles")
      .update({ display_name, business_name })
      .eq("id", user.id);
```
With:
```typescript
    const allowedFields = [
      "display_name", "business_name", "address_line1", "address_line2",
      "country", "phone", "tax_id",
      "late_fee_type", "late_fee_value", "late_fee_grace_days",
    ];
    const updateData: Record<string, unknown> = {};
    for (const field of allowedFields) {
      if (body[field] !== undefined) updateData[field] = body[field];
    }

    const { error } = await supabase
      .from("profiles")
      .update(updateData)
      .eq("id", user.id);
```

- [ ] **Step 2: Add late fee settings UI to settings page**

In `src/components/settings/settings-content.tsx`:

Add import:
```typescript
import { Receipt } from "lucide-react";
```

Add state after the `connectingStripe` line:
```typescript
  const [lateFeeType, setLateFeeType] = useState<"flat" | "percentage">(profile.late_fee_type ?? "percentage");
  const [lateFeeValue, setLateFeeValue] = useState(String(profile.late_fee_value ?? 5));
  const [lateFeeGraceDays, setLateFeeGraceDays] = useState(String(profile.late_fee_grace_days ?? 7));
```

Update `handleSaveProfile` — replace the fetch body:
```typescript
        body: JSON.stringify({
          display_name: displayName,
          business_name: businessName,
          address_line1: addressLine1,
          address_line2: addressLine2,
          country,
          phone,
          tax_id: taxId,
          late_fee_type: lateFeeType,
          late_fee_value: Number(lateFeeValue),
          late_fee_grace_days: Number(lateFeeGraceDays),
        }),
```

Add a new section after the Profile section `</section>` (before the Stripe Connect section):
```tsx
      {/* Late Fee Settings Section */}
      <section className="rounded-xl border bg-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <Receipt className="size-4 text-primary" />
          <h2 className="text-lg font-semibold">Late Fee Settings</h2>
        </div>
        <p className="mb-4 text-sm text-muted-foreground">
          Configure automatic late fees for overdue invoices. These apply when a
          late fee warning is sent and the grace period expires.
        </p>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="lateFeeType">Fee Type</Label>
              <select
                id="lateFeeType"
                value={lateFeeType}
                onChange={(e) => setLateFeeType(e.target.value as "flat" | "percentage")}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="flat">Flat Amount ($)</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="lateFeeValue">
                {lateFeeType === "percentage" ? "Percentage" : "Amount"}
              </Label>
              <Input
                id="lateFeeValue"
                type="number"
                min="0"
                step={lateFeeType === "percentage" ? "0.5" : "1"}
                value={lateFeeValue}
                onChange={(e) => setLateFeeValue(e.target.value)}
                placeholder={lateFeeType === "percentage" ? "5" : "25"}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="lateFeeGraceDays">Grace Period (days)</Label>
            <Input
              id="lateFeeGraceDays"
              type="number"
              min="1"
              max="30"
              value={lateFeeGraceDays}
              onChange={(e) => setLateFeeGraceDays(e.target.value)}
              placeholder="7"
            />
            <p className="text-xs text-muted-foreground">
              Days after late fee warning before the fee is applied
            </p>
          </div>
        </div>
      </section>
```

- [ ] **Step 3: Verify the settings page renders**

Run: `cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield && npm run dev`

Navigate to `http://localhost:3000/settings` and verify the Late Fee Settings section appears.

- [ ] **Step 4: Commit**

```bash
git add src/components/settings/settings-content.tsx src/app/api/settings/profile/route.ts
git commit -m "feat: add late fee configuration to settings page and API"
```

---

## Task 7: Late Fee Application API Route

**Files:**
- Create: `src/app/api/invoice/apply-late-fee/route.ts`

- [ ] **Step 1: Create the API route**

Create `src/app/api/invoice/apply-late-fee/route.ts`:

```typescript
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { calculateLateFee } from "@/lib/late-fees";
import type { Invoice, Profile } from "@/types";

export async function POST(request: Request) {
  try {
    const { invoiceId } = await request.json();
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const [invoiceRes, profileRes] = await Promise.all([
      supabase.from("invoices").select("*").eq("id", invoiceId).single(),
      supabase.from("profiles").select("*").eq("id", user.id).single(),
    ]);

    if (!invoiceRes.data) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });

    const invoice = invoiceRes.data as Invoice;
    const profile = profileRes.data as Profile;

    if (invoice.late_fee_applied_at) {
      return NextResponse.json({ error: "Late fee already applied" }, { status: 400 });
    }

    if (invoice.status === "paid" || invoice.status === "cancelled") {
      return NextResponse.json({ error: `Cannot apply late fee to ${invoice.status} invoice` }, { status: 400 });
    }

    const lateFee = calculateLateFee(invoice.amount, profile.late_fee_type, profile.late_fee_value);

    if (lateFee === 0) {
      return NextResponse.json({ error: "Late fee value is zero" }, { status: 400 });
    }

    const { error } = await supabase
      .from("invoices")
      .update({
        late_fee_amount: lateFee,
        late_fee_applied_at: new Date().toISOString(),
        amount: invoice.amount + lateFee,
      })
      .eq("id", invoiceId);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ success: true, late_fee: lateFee });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/api/invoice/apply-late-fee/route.ts
git commit -m "feat: add API route for applying late fees to invoices"
```

---

## Task 8: Manual Stage Override API Route

**Files:**
- Create: `src/app/api/invoice/skip-to-stage/route.ts`

- [ ] **Step 1: Create the API route**

Create `src/app/api/invoice/skip-to-stage/route.ts`:

```typescript
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { canUseReminderStage } from "@/lib/tier-limits";
import { STAGE_CONFIG } from "@/lib/reminders";
import type { Profile } from "@/types";

export async function POST(request: Request) {
  try {
    const { invoiceId, stageNumber } = await request.json();
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    if (stageNumber < 1 || stageNumber > 5) {
      return NextResponse.json({ error: "Invalid stage number" }, { status: 400 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("subscription_tier")
      .eq("id", user.id)
      .single();

    const tier = (profile as Profile | null)?.subscription_tier ?? "free";

    if (!canUseReminderStage(tier, stageNumber)) {
      return NextResponse.json({ error: "Upgrade to Pro to use this escalation stage" }, { status: 403 });
    }

    const { data: invoice } = await supabase
      .from("invoices")
      .select("id, status")
      .eq("id", invoiceId)
      .single();

    if (!invoice) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });

    if (invoice.status === "paid" || invoice.status === "cancelled") {
      return NextResponse.json({ error: `Cannot escalate ${invoice.status} invoice` }, { status: 400 });
    }

    // Skip all pending stages before the target stage
    await supabase
      .from("reminder_stages")
      .update({ is_skipped: true })
      .eq("invoice_id", invoiceId)
      .is("sent_at", null)
      .lt("stage_number", stageNumber);

    // Check if target stage already exists
    const { data: existingStage } = await supabase
      .from("reminder_stages")
      .select("id")
      .eq("invoice_id", invoiceId)
      .eq("stage_number", stageNumber)
      .single();

    const config = STAGE_CONFIG[stageNumber as keyof typeof STAGE_CONFIG];

    if (existingStage) {
      await supabase
        .from("reminder_stages")
        .update({ scheduled_for: new Date().toISOString(), is_paused: false, is_skipped: false })
        .eq("id", existingStage.id);
    } else {
      await supabase.from("reminder_stages").insert({
        invoice_id: invoiceId,
        stage: config.name,
        stage_number: stageNumber,
        scheduled_for: new Date().toISOString(),
        channel: "email",
        is_paused: false,
        is_skipped: false,
      });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/api/invoice/skip-to-stage/route.ts
git commit -m "feat: add API route for manual escalation stage override"
```

---

## Task 9: Demand Letter Templates

**Files:**
- Create: `src/lib/demand-letters/templates.ts`
- Create: `tests/unit/demand-letter-templates.test.ts`

- [ ] **Step 1: Write the failing tests**

Create `tests/unit/demand-letter-templates.test.ts`:

```typescript
import { describe, it, expect } from "vitest";
import { DEMAND_LETTER_TEMPLATES, fillTemplate, type TemplateVariables } from "@/lib/demand-letters/templates";

const vars: TemplateVariables = {
  client_name: "John Smith",
  client_company: "Acme Corp",
  amount: "$5,000.00",
  currency: "USD",
  invoice_number: "INV-0042",
  due_date: "Mar 1, 2026",
  days_overdue: "30",
  freelancer_name: "Jane Doe",
  freelancer_business: "Jane Doe Design",
  service_description: "Website redesign",
  late_fee_amount: "$250.00",
  total_with_fees: "$5,250.00",
  date: "Mar 31, 2026",
};

describe("DEMAND_LETTER_TEMPLATES", () => {
  it("has 5 templates", () => {
    expect(Object.keys(DEMAND_LETTER_TEMPLATES)).toHaveLength(5);
  });

  it("all templates have name, description, and body", () => {
    for (const tmpl of Object.values(DEMAND_LETTER_TEMPLATES)) {
      expect(tmpl.name).toBeTruthy();
      expect(tmpl.description).toBeTruthy();
      expect(tmpl.body).toBeTruthy();
    }
  });
});

describe("fillTemplate", () => {
  it("replaces all variables in the standard template", () => {
    const result = fillTemplate("standard", vars);
    expect(result).toContain("John Smith");
    expect(result).toContain("$5,000.00");
    expect(result).toContain("INV-0042");
    expect(result).toContain("Mar 1, 2026");
    expect(result).toContain("Jane Doe Design");
    expect(result).not.toContain("{client_name}");
    expect(result).not.toContain("{amount}");
  });

  it("includes disclaimer in every template", () => {
    for (const key of Object.keys(DEMAND_LETTER_TEMPLATES)) {
      const result = fillTemplate(key, vars);
      expect(result).toContain("does not constitute legal advice");
    }
  });

  it("handles empty optional variables", () => {
    const minVars: TemplateVariables = { ...vars, client_company: "", late_fee_amount: "", total_with_fees: "" };
    const result = fillTemplate("standard", minVars);
    expect(result).toContain("John Smith");
    expect(result).not.toContain("{client_company}");
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield && npx vitest run tests/unit/demand-letter-templates.test.ts`

Expected: FAIL — module does not exist.

- [ ] **Step 3: Implement templates**

Create directory and file `src/lib/demand-letters/templates.ts`:

```typescript
export interface TemplateVariables {
  client_name: string;
  client_company: string;
  amount: string;
  currency: string;
  invoice_number: string;
  due_date: string;
  days_overdue: string;
  freelancer_name: string;
  freelancer_business: string;
  service_description: string;
  late_fee_amount: string;
  total_with_fees: string;
  date: string;
}

interface DemandLetterTemplate {
  name: string;
  description: string;
  body: string;
}

const DISCLAIMER = '<p style="margin-top:32px;padding-top:16px;border-top:1px solid #e5e5e5;font-size:11px;color:#999;"><em>This letter was prepared using a template tool. It does not constitute legal advice.</em></p>';

export const DEMAND_LETTER_TEMPLATES: Record<string, DemandLetterTemplate> = {
  standard: {
    name: "Standard",
    description: "Professional, neutral tone. Suitable for most situations.",
    body: `<div style="font-family:serif;max-width:700px;margin:0 auto;line-height:1.8;"><p style="text-align:right;">{date}</p><p><strong>{client_name}</strong><br/>{client_company}</p><p>Re: Demand for Payment — Invoice {invoice_number}</p><p>Dear {client_name},</p><p>This letter serves as a formal demand for payment of invoice {invoice_number} in the amount of {amount}, which was due on {due_date} and is now {days_overdue} days overdue.</p><p>The services described as "{service_description}" were provided by {freelancer_business} and have been completed in full. Despite previous reminders, payment has not been received.</p><p>Please arrange payment of the full outstanding balance within 10 business days of the date of this letter. If a late fee has been applied, the total amount due is {total_with_fees}.</p><p>If payment has already been sent, please disregard this notice and accept our thanks.</p><p>Sincerely,<br/><strong>{freelancer_name}</strong><br/>{freelancer_business}</p>${DISCLAIMER}</div>`,
  },
  firm: {
    name: "Firm",
    description: "Stronger language, references potential consequences. For unresponsive clients.",
    body: `<div style="font-family:serif;max-width:700px;margin:0 auto;line-height:1.8;"><p style="text-align:right;">{date}</p><p><strong>{client_name}</strong><br/>{client_company}</p><p>Re: URGENT — Demand for Payment — Invoice {invoice_number}</p><p>Dear {client_name},</p><p>Despite multiple prior communications, invoice {invoice_number} for {amount} remains unpaid. This invoice was due on {due_date} — now {days_overdue} days ago.</p><p>The services ("{service_description}") were delivered in full by {freelancer_business}. Payment was due upon the agreed terms, which have not been honored.</p><p>I am formally requesting that payment of {total_with_fees} (including any applicable late fees) be made within 7 business days of this letter. Failure to do so may result in further action to recover the debt, which could include reporting to credit agencies or pursuing the matter through appropriate legal channels.</p><p>I trust this can be resolved promptly without the need for further escalation.</p><p>Sincerely,<br/><strong>{freelancer_name}</strong><br/>{freelancer_business}</p>${DISCLAIMER}</div>`,
  },
  final_notice: {
    name: "Final Notice",
    description: "Maximum urgency. Last attempt before external action.",
    body: `<div style="font-family:serif;max-width:700px;margin:0 auto;line-height:1.8;"><p style="text-align:right;">{date}</p><p><strong>{client_name}</strong><br/>{client_company}</p><p>Re: FINAL DEMAND FOR PAYMENT — Invoice {invoice_number}</p><p>Dear {client_name},</p><p>This constitutes a final demand for payment of invoice {invoice_number}, originally due on {due_date}, now {days_overdue} days overdue. The outstanding amount is {total_with_fees}.</p><p>{freelancer_business} provided the agreed services ("{service_description}") in good faith. All prior attempts to resolve this matter amicably have gone unanswered.</p><p>If full payment is not received within 5 business days of this letter, I will have no choice but to pursue all available remedies to recover the amount owed.</p><p>This is your final opportunity to resolve this matter directly.</p><p>Sincerely,<br/><strong>{freelancer_name}</strong><br/>{freelancer_business}</p>${DISCLAIMER}</div>`,
  },
  contractor: {
    name: "Contractor / Freelance",
    description: "References contract terms and completed deliverables. For project-based work.",
    body: `<div style="font-family:serif;max-width:700px;margin:0 auto;line-height:1.8;"><p style="text-align:right;">{date}</p><p><strong>{client_name}</strong><br/>{client_company}</p><p>Re: Demand for Payment — Invoice {invoice_number} — Completed Work</p><p>Dear {client_name},</p><p>I am writing regarding the outstanding balance of {amount} for invoice {invoice_number}, due on {due_date} and now {days_overdue} days past due.</p><p>As per our agreement, {freelancer_business} completed the following work: "{service_description}". This work was delivered and, to the best of my knowledge, accepted without objection. Under the terms of our agreement, payment was due upon completion.</p><p>I respectfully request that you remit payment of {total_with_fees} within 10 business days. If there is a dispute regarding the work delivered, I am open to discussing it — however, withholding payment for completed and accepted work is not an acceptable resolution.</p><p>Sincerely,<br/><strong>{freelancer_name}</strong><br/>{freelancer_business}</p>${DISCLAIMER}</div>`,
  },
  international: {
    name: "International",
    description: "Neutral, no jurisdiction-specific language. For cross-border disputes.",
    body: `<div style="font-family:serif;max-width:700px;margin:0 auto;line-height:1.8;"><p style="text-align:right;">{date}</p><p><strong>{client_name}</strong><br/>{client_company}</p><p>Re: Payment Request — Invoice {invoice_number}</p><p>Dear {client_name},</p><p>This letter is to formally request payment for invoice {invoice_number} in the amount of {amount} ({currency}), which was due on {due_date} and is now {days_overdue} days overdue.</p><p>The services provided by {freelancer_business}, described as "{service_description}", have been completed as agreed. Previous communications regarding this outstanding balance have not resulted in payment.</p><p>I kindly request that the total of {total_with_fees} be transferred within 14 business days of the date of this letter. Please contact me if you require updated payment details or if there is any matter you wish to discuss regarding this invoice.</p><p>Thank you for your prompt attention to this matter.</p><p>Sincerely,<br/><strong>{freelancer_name}</strong><br/>{freelancer_business}</p>${DISCLAIMER}</div>`,
  },
};

export function fillTemplate(templateKey: string, variables: TemplateVariables): string {
  const template = DEMAND_LETTER_TEMPLATES[templateKey];
  if (!template) throw new Error(`Unknown template: ${templateKey}`);

  let result = template.body;
  for (const [key, value] of Object.entries(variables)) {
    result = result.replaceAll(`{${key}}`, value);
  }
  return result;
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield && npx vitest run tests/unit/demand-letter-templates.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/demand-letters/templates.ts tests/unit/demand-letter-templates.test.ts
git commit -m "feat: add 5 demand letter templates with variable substitution"
```

---

## Task 10: Demand Letter PDF + API Route + Dialog UI

This is a larger task that combines the PDF generator, API route, and dialog UI. Implement them in sequence — each depends on the previous.

**Files:**
- Create: `src/lib/demand-letters/pdf.ts`
- Create: `src/app/api/invoice/demand-letter/route.ts`
- Create: `src/components/invoices/demand-letter-dialog.tsx`

- [ ] **Step 1: Create demand letter PDF generator**

Create `src/lib/demand-letters/pdf.ts`:

```typescript
import { jsPDF } from "jspdf";

export function generateDemandLetterPdf(contentHtml: string): ArrayBuffer {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const margin = 25;
  const maxWidth = doc.internal.pageSize.getWidth() - margin * 2;

  const plainText = contentHtml
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  let y = margin;
  doc.setFontSize(11);
  doc.setFont("times", "normal");

  const lines = doc.splitTextToSize(plainText, maxWidth);
  for (const line of lines) {
    if (y > doc.internal.pageSize.getHeight() - margin) {
      doc.addPage();
      y = margin;
    }
    doc.text(line, margin, y);
    y += 6;
  }

  return doc.output("arraybuffer");
}
```

- [ ] **Step 2: Create the API route**

Create `src/app/api/invoice/demand-letter/route.ts`:

```typescript
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { fillTemplate } from "@/lib/demand-letters/templates";
import { generateDemandLetterPdf } from "@/lib/demand-letters/pdf";
import { sendEmail } from "@/lib/resend";
import { formatCurrency, formatDate, daysOverdue } from "@/lib/utils";
import type { Invoice, Profile, Client } from "@/types";

export async function POST(request: Request) {
  try {
    const { invoiceId, templateKey, contentHtml, action } = await request.json();
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    if (action === "generate") {
      const [invoiceRes, profileRes] = await Promise.all([
        supabase.from("invoices").select("*, client:clients(*)").eq("id", invoiceId).single(),
        supabase.from("profiles").select("*").eq("id", user.id).single(),
      ]);

      if (!invoiceRes.data) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });

      const invoice = invoiceRes.data as Invoice;
      const profile = profileRes.data as Profile;
      const client = invoice.client as Client | undefined;
      const overdue = daysOverdue(invoice.due_date);

      const variables = {
        client_name: client?.name ?? "Client",
        client_company: client?.company ?? "",
        amount: formatCurrency(invoice.amount - (invoice.late_fee_amount ?? 0), invoice.currency),
        currency: invoice.currency,
        invoice_number: invoice.invoice_number,
        due_date: formatDate(invoice.due_date),
        days_overdue: String(overdue),
        freelancer_name: profile.display_name ?? "Freelancer",
        freelancer_business: profile.business_name ?? "",
        service_description: invoice.line_items.map((li) => li.description).filter(Boolean).join(", ") || "Professional services",
        late_fee_amount: invoice.late_fee_amount ? formatCurrency(invoice.late_fee_amount, invoice.currency) : "",
        total_with_fees: formatCurrency(invoice.amount, invoice.currency),
        date: formatDate(new Date().toISOString()),
      };

      const html = fillTemplate(templateKey, variables);

      const { data: letter, error: insertError } = await supabase
        .from("demand_letters")
        .insert({ invoice_id: invoiceId, user_id: user.id, template_used: templateKey, content_html: html })
        .select("id")
        .single();

      if (insertError) return NextResponse.json({ error: insertError.message }, { status: 500 });

      return NextResponse.json({ id: letter.id, content_html: html });
    }

    if (action === "send_email") {
      const [invoiceRes, profileRes] = await Promise.all([
        supabase.from("invoices").select("*, client:clients(*)").eq("id", invoiceId).single(),
        supabase.from("profiles").select("display_name").eq("id", user.id).single(),
      ]);

      const invoice = invoiceRes.data as Invoice;
      const client = invoice?.client as Client | undefined;

      if (!client?.email) return NextResponse.json({ error: "No client email" }, { status: 400 });

      const pdfBuffer = Buffer.from(generateDemandLetterPdf(contentHtml));

      await sendEmail({
        to: client.email,
        subject: `Demand for Payment — Invoice ${invoice.invoice_number}`,
        html: contentHtml,
        attachments: [{ filename: `demand-letter-${invoice.invoice_number}.pdf`, content: pdfBuffer }],
      });

      await supabase
        .from("demand_letters")
        .update({ content_html: contentHtml, sent_via: "email", sent_at: new Date().toISOString() })
        .eq("invoice_id", invoiceId)
        .eq("user_id", user.id)
        .is("sent_at", null);

      return NextResponse.json({ success: true });
    }

    if (action === "download_pdf") {
      const pdfBuffer = generateDemandLetterPdf(contentHtml);

      await supabase
        .from("demand_letters")
        .update({ content_html: contentHtml, sent_via: "pdf", sent_at: new Date().toISOString() })
        .eq("invoice_id", invoiceId)
        .eq("user_id", user.id)
        .is("sent_at", null);

      return new Response(pdfBuffer, {
        headers: { "Content-Type": "application/pdf", "Content-Disposition": 'attachment; filename="demand-letter.pdf"' },
      });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
```

- [ ] **Step 3: Create the demand letter dialog component**

Create `src/components/invoices/demand-letter-dialog.tsx`:

```typescript
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DEMAND_LETTER_TEMPLATES } from "@/lib/demand-letters/templates";
import { FileText, Download, Mail, Copy, Check } from "lucide-react";

interface DemandLetterDialogProps {
  invoiceId: string;
}

type Step = "pick" | "edit";

export function DemandLetterDialog({ invoiceId }: DemandLetterDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("pick");
  const [loading, setLoading] = useState(false);
  const [contentHtml, setContentHtml] = useState("");
  const [copied, setCopied] = useState(false);
  const [sent, setSent] = useState(false);

  async function handlePickTemplate(key: string) {
    setLoading(true);
    try {
      const res = await fetch("/api/invoice/demand-letter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId, templateKey: key, action: "generate" }),
      });
      const data = await res.json();
      if (data.content_html) {
        setContentHtml(data.content_html);
        setStep("edit");
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleSendEmail() {
    setLoading(true);
    try {
      await fetch("/api/invoice/demand-letter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId, contentHtml, action: "send_email" }),
      });
      setSent(true);
      setTimeout(() => { setOpen(false); router.refresh(); }, 1500);
    } finally {
      setLoading(false);
    }
  }

  async function handleDownloadPdf() {
    setLoading(true);
    try {
      const res = await fetch("/api/invoice/demand-letter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId, contentHtml, action: "download_pdf" }),
      });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "demand-letter.pdf";
      a.click();
      URL.revokeObjectURL(url);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    const text = contentHtml.replace(/<br\s*\/?>/gi, "\n").replace(/<\/p>/gi, "\n\n").replace(/<[^>]+>/g, "").replace(/\n{3,}/g, "\n\n").trim();
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleOpenChange(isOpen: boolean) {
    setOpen(isOpen);
    if (!isOpen) { setStep("pick"); setContentHtml(""); setSent(false); setCopied(false); }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <FileText className="size-3.5" data-icon="inline-start" />
          Demand Letter
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{step === "pick" ? "Choose a Template" : "Review & Send"}</DialogTitle>
        </DialogHeader>

        {step === "pick" && (
          <div className="space-y-3">
            {Object.entries(DEMAND_LETTER_TEMPLATES).map(([key, tmpl]) => (
              <button
                key={key}
                onClick={() => handlePickTemplate(key)}
                disabled={loading}
                className="w-full text-left rounded-lg border p-4 hover:bg-surface-low transition-colors disabled:opacity-50"
              >
                <div className="font-medium">{tmpl.name}</div>
                <div className="text-sm text-muted-foreground">{tmpl.description}</div>
              </button>
            ))}
          </div>
        )}

        {step === "edit" && (
          <div className="space-y-4">
            {sent ? (
              <div className="flex items-center justify-center gap-2 py-8 text-tertiary">
                <Check className="size-5" />
                <span className="font-medium">Demand letter sent</span>
              </div>
            ) : (
              <>
                <div
                  className="rounded-lg border bg-white p-6 text-[#1a1a1a] text-sm max-h-[400px] overflow-y-auto [&_p]:mb-3"
                  contentEditable
                  suppressContentEditableWarning
                  onBlur={(e) => setContentHtml(e.currentTarget.innerHTML)}
                  dangerouslySetInnerHTML={{ __html: contentHtml }}
                />
                <div className="flex flex-wrap gap-2">
                  <Button onClick={handleSendEmail} disabled={loading} className="bg-primary-container text-primary-foreground hover:bg-primary-container/90">
                    <Mail className="size-3.5" data-icon="inline-start" />
                    {loading ? "Sending..." : "Send via Email"}
                  </Button>
                  <Button variant="outline" onClick={handleDownloadPdf} disabled={loading}>
                    <Download className="size-3.5" data-icon="inline-start" />
                    Download PDF
                  </Button>
                  <Button variant="outline" onClick={handleCopy} disabled={loading}>
                    {copied ? <><Check className="size-3.5" data-icon="inline-start" />Copied</> : <><Copy className="size-3.5" data-icon="inline-start" />Copy Text</>}
                  </Button>
                </div>
              </>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
```

Note: The `contentEditable` div renders the user's own template-generated HTML. This content is produced server-side from our templates and only editable by the authenticated user — it is not untrusted external input.

- [ ] **Step 4: Commit**

```bash
git add src/lib/demand-letters/pdf.ts src/app/api/invoice/demand-letter/route.ts src/components/invoices/demand-letter-dialog.tsx
git commit -m "feat: add demand letter PDF generation, API route, and dialog UI"
```

---

## Task 11: Escalation Actions + Invoice Detail Integration

**Files:**
- Create: `src/components/invoices/escalation-actions.tsx`
- Modify: `src/app/(dashboard)/invoices/[id]/page.tsx`
- Modify: `src/components/invoices/reminder-timeline.tsx`

- [ ] **Step 1: Create escalation actions component**

Create `src/components/invoices/escalation-actions.tsx`:

```typescript
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { AlertTriangle, FileText, SkipForward } from "lucide-react";
import type { Invoice, ReminderStageRecord } from "@/types";

interface EscalationActionsProps {
  invoice: Invoice;
  reminders: ReminderStageRecord[];
  isPro: boolean;
}

export function EscalationActions({ invoice, reminders, isPro }: EscalationActionsProps) {
  const router = useRouter();
  const [loading, setLoading] = useState<number | null>(null);

  if (invoice.status === "paid" || invoice.status === "cancelled" || invoice.status === "draft") return null;

  const sentStages = new Set(reminders.filter((r) => r.sent_at).map((r) => r.stage_number));
  const highestSent = Math.max(0, ...sentStages);

  async function handleSkipTo(stageNumber: number) {
    setLoading(stageNumber);
    try {
      const res = await fetch("/api/invoice/skip-to-stage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId: invoice.id, stageNumber }),
      });
      if (res.ok) router.refresh();
    } finally {
      setLoading(null);
    }
  }

  const availableSkips = [
    { stage: 4, label: "Late Fee Warning", icon: AlertTriangle },
    { stage: 5, label: "Demand Letter", icon: FileText },
  ].filter((s) => s.stage > highestSent && isPro);

  if (availableSkips.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {availableSkips.map(({ stage, label }) => (
        <Button key={stage} variant="outline" size="sm" onClick={() => handleSkipTo(stage)} disabled={loading !== null}>
          <SkipForward className="size-3.5" data-icon="inline-start" />
          {loading === stage ? "Sending..." : `Skip to ${label}`}
        </Button>
      ))}
    </div>
  );
}
```

- [ ] **Step 2: Update reminder timeline labels**

In `src/components/invoices/reminder-timeline.tsx`, replace the `STAGE_LABELS` object:
```typescript
const STAGE_LABELS: Record<string, string> = {
  reminder_friendly: "Friendly Reminder",
  reminder_firm: "Firm Follow-up",
  reminder_final: "Final Notice",
  late_fee_warning: "Late Fee Warning",
  demand_letter: "Demand Letter",
};
```

- [ ] **Step 3: Update invoice detail page**

In `src/app/(dashboard)/invoices/[id]/page.tsx`:

Add imports:
```typescript
import { EscalationActions } from "@/components/invoices/escalation-actions";
import { DemandLetterDialog } from "@/components/invoices/demand-letter-dialog";
```

In the header button area, replace:
```tsx
        <div className="flex items-center gap-3">
          <InvoiceDownloadButton invoiceId={id} pdfUrl={invoice.pdf_url} />
          <InvoiceActions invoice={invoice} />
        </div>
```
With:
```tsx
        <div className="flex items-center gap-3">
          <InvoiceDownloadButton invoiceId={id} pdfUrl={invoice.pdf_url} />
          {(invoice.status === "overdue" || invoice.status === "sent" || invoice.status === "viewed") && (
            <DemandLetterDialog invoiceId={id} />
          )}
          <InvoiceActions invoice={invoice} />
        </div>
```

In the sidebar, after the Reminders section, add:
```tsx
          {/* Escalation Override */}
          {(invoice.status === "overdue" || invoice.status === "sent" || invoice.status === "viewed") && (
            <section className="bg-surface-low rounded-xl p-6">
              <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-4">
                Escalation
              </h3>
              <EscalationActions
                invoice={invoice}
                reminders={reminders}
                isPro={profile?.subscription_tier === "pro"}
              />
            </section>
          )}
```

In the payment summary, after the amount display, add:
```tsx
              {invoice.late_fee_amount > 0 && (
                <p className="text-sm text-amber-400">
                  Includes {formatCurrency(invoice.late_fee_amount, invoice.currency)} late fee
                </p>
              )}
```

- [ ] **Step 4: Verify by running the dev server**

Run: `cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield && npm run dev`

Navigate to an overdue invoice. Verify the Demand Letter button, Escalation section, and late fee display appear.

- [ ] **Step 5: Commit**

```bash
git add src/components/invoices/escalation-actions.tsx src/components/invoices/reminder-timeline.tsx src/app/\(dashboard\)/invoices/\[id\]/page.tsx
git commit -m "feat: add escalation actions and demand letter button to invoice detail"
```

---

## Task 12: Client Payment Scores Logic

**Files:**
- Create: `src/lib/payment-scores.ts`
- Create: `tests/unit/payment-scores.test.ts`

- [ ] **Step 1: Write the failing tests**

Create `tests/unit/payment-scores.test.ts`:

```typescript
import { describe, it, expect } from "vitest";
import { computePaymentScore, type PaymentScoreInput } from "@/lib/payment-scores";

describe("computePaymentScore", () => {
  it("returns no_data for fewer than 2 invoices", () => {
    expect(computePaymentScore([]).label).toBe("no_data");
    expect(computePaymentScore([
      { due_date: "2026-01-01", paid_date: "2026-01-01", status: "paid", max_reminder_stage: 1, had_demand_letter: false },
    ]).label).toBe("no_data");
  });

  it("returns excellent for consistently on-time payments", () => {
    const invoices: PaymentScoreInput[] = [
      { due_date: "2026-01-15", paid_date: "2026-01-15", status: "paid", max_reminder_stage: 0, had_demand_letter: false },
      { due_date: "2026-02-15", paid_date: "2026-02-16", status: "paid", max_reminder_stage: 1, had_demand_letter: false },
      { due_date: "2026-03-15", paid_date: "2026-03-15", status: "paid", max_reminder_stage: 0, had_demand_letter: false },
    ];
    expect(computePaymentScore(invoices).label).toBe("excellent");
  });

  it("returns poor when there are unpaid invoices", () => {
    const invoices: PaymentScoreInput[] = [
      { due_date: "2026-01-15", paid_date: "2026-01-15", status: "paid", max_reminder_stage: 0, had_demand_letter: false },
      { due_date: "2026-02-15", paid_date: null, status: "overdue", max_reminder_stage: 3, had_demand_letter: false },
    ];
    expect(computePaymentScore(invoices).label).toBe("poor");
  });

  it("includes stats in the result", () => {
    const invoices: PaymentScoreInput[] = [
      { due_date: "2026-01-15", paid_date: "2026-01-20", status: "paid", max_reminder_stage: 1, had_demand_letter: false },
      { due_date: "2026-02-15", paid_date: "2026-02-15", status: "paid", max_reminder_stage: 0, had_demand_letter: false },
    ];
    const result = computePaymentScore(invoices);
    expect(result.total_invoices).toBe(2);
    expect(result.on_time_rate).toBe(50);
    expect(result.avg_days_to_pay).toBeGreaterThanOrEqual(0);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield && npx vitest run tests/unit/payment-scores.test.ts`

Expected: FAIL

- [ ] **Step 3: Implement payment scores**

Create `src/lib/payment-scores.ts`:

```typescript
export interface PaymentScoreInput {
  due_date: string;
  paid_date: string | null;
  status: string;
  max_reminder_stage: number;
  had_demand_letter: boolean;
}

export type ScoreLabel = "excellent" | "good" | "fair" | "poor" | "no_data";

export interface PaymentScore {
  label: ScoreLabel;
  avg_days_to_pay: number;
  on_time_rate: number;
  total_invoices: number;
  demand_letter_count: number;
}

export function computePaymentScore(invoices: PaymentScoreInput[]): PaymentScore {
  if (invoices.length < 2) {
    return { label: "no_data", avg_days_to_pay: 0, on_time_rate: 0, total_invoices: invoices.length, demand_letter_count: 0 };
  }

  const hasUnpaid = invoices.some((inv) => ["overdue", "sent", "viewed"].includes(inv.status));
  const paidInvoices = invoices.filter((inv) => inv.status === "paid" && inv.paid_date);

  if (paidInvoices.length === 0 && hasUnpaid) {
    return { label: "poor", avg_days_to_pay: 0, on_time_rate: 0, total_invoices: invoices.length, demand_letter_count: invoices.filter((i) => i.had_demand_letter).length };
  }

  const daysLate = paidInvoices.map((inv) => {
    const diff = new Date(inv.paid_date!).getTime() - new Date(inv.due_date).getTime();
    return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
  });

  const avgDays = daysLate.length > 0 ? Math.round((daysLate.reduce((s, d) => s + d, 0) / daysLate.length) * 10) / 10 : 0;

  // On-time = paid within 3 days of due date
  const onTimeCount = paidInvoices.filter((inv) => {
    const diff = new Date(inv.paid_date!).getTime() - new Date(inv.due_date).getTime();
    return diff <= 3 * 24 * 60 * 60 * 1000;
  }).length;

  const onTimeRate = Math.round((onTimeCount / invoices.length) * 100);
  const demandLetterCount = invoices.filter((i) => i.had_demand_letter).length;

  let label: ScoreLabel;
  if (hasUnpaid) label = "poor";
  else if (onTimeRate >= 90 && avgDays <= 3) label = "excellent";
  else if (onTimeRate >= 70 && avgDays <= 7) label = "good";
  else if (onTimeRate >= 50 || avgDays <= 14) label = "fair";
  else label = "poor";

  return { label, avg_days_to_pay: avgDays, on_time_rate: onTimeRate, total_invoices: invoices.length, demand_letter_count: demandLetterCount };
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield && npx vitest run tests/unit/payment-scores.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/payment-scores.ts tests/unit/payment-scores.test.ts
git commit -m "feat: add client payment score computation logic"
```

---

## Task 13: Payment Score Badge + Server Helper + Client Pages Integration

**Files:**
- Create: `src/components/clients/payment-score-badge.tsx`
- Create: `src/lib/payment-scores-server.ts`
- Modify: `src/components/clients/client-table.tsx`
- Modify: `src/app/(dashboard)/clients/page.tsx`
- Modify: `src/app/(dashboard)/clients/[id]/page.tsx`

- [ ] **Step 1: Create the badge component**

Create `src/components/clients/payment-score-badge.tsx`:

```typescript
import { cn } from "@/lib/utils";
import type { ScoreLabel } from "@/lib/payment-scores";

const SCORE_CONFIG: Record<ScoreLabel, { label: string; className: string; description: string }> = {
  excellent: { label: "Excellent", className: "bg-emerald-500/20 text-emerald-400", description: "Pays on time consistently" },
  good: { label: "Good", className: "bg-blue-500/20 text-blue-400", description: "Usually pays on time" },
  fair: { label: "Fair", className: "bg-amber-500/20 text-amber-400", description: "Sometimes pays late" },
  poor: { label: "Poor", className: "bg-red-500/20 text-red-400", description: "Frequently late or unpaid" },
  no_data: { label: "No Data", className: "bg-muted text-muted-foreground", description: "Not enough invoice history" },
};

interface PaymentScoreBadgeProps {
  score: ScoreLabel;
  size?: "sm" | "md";
}

export function PaymentScoreBadge({ score, size = "sm" }: PaymentScoreBadgeProps) {
  const config = SCORE_CONFIG[score];
  return (
    <span
      className={cn("inline-flex items-center rounded-full font-medium", size === "sm" ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-xs", config.className)}
      title={config.description}
    >
      {config.label}
    </span>
  );
}

export { SCORE_CONFIG };
```

- [ ] **Step 2: Create the server-side score fetcher**

Create `src/lib/payment-scores-server.ts`:

```typescript
import type { SupabaseClient } from "@supabase/supabase-js";
import { computePaymentScore, type PaymentScore } from "./payment-scores";

export async function getClientPaymentScores(
  supabase: SupabaseClient,
  clientIds: string[]
): Promise<Map<string, PaymentScore>> {
  if (clientIds.length === 0) return new Map();

  const [invoicesRes, demandLettersRes] = await Promise.all([
    supabase
      .from("invoices")
      .select("id, client_id, due_date, paid_date, status")
      .in("client_id", clientIds)
      .neq("status", "draft")
      .neq("status", "cancelled"),
    supabase.from("demand_letters").select("invoice_id"),
  ]);

  const invoices = (invoicesRes.data ?? []) as { id: string; client_id: string; due_date: string; paid_date: string | null; status: string }[];
  const demandLetterIds = new Set((demandLettersRes.data ?? []).map((d: { invoice_id: string }) => d.invoice_id));

  const byClient = new Map<string, typeof invoices>();
  for (const inv of invoices) {
    if (!inv.client_id) continue;
    const existing = byClient.get(inv.client_id) ?? [];
    existing.push(inv);
    byClient.set(inv.client_id, existing);
  }

  const result = new Map<string, PaymentScore>();
  for (const clientId of clientIds) {
    const clientInvoices = byClient.get(clientId) ?? [];
    const inputs = clientInvoices.map((inv) => ({
      due_date: inv.due_date,
      paid_date: inv.paid_date,
      status: inv.status,
      max_reminder_stage: 0,
      had_demand_letter: demandLetterIds.has(inv.id),
    }));
    result.set(clientId, computePaymentScore(inputs));
  }

  return result;
}
```

- [ ] **Step 3: Update client table to show scores**

In `src/components/clients/client-table.tsx`, add import and update props to accept and display scores. Add a "Payment" column header and a `PaymentScoreBadge` cell in each row. The exact changes depend on the current table structure — add:

Import:
```typescript
import { PaymentScoreBadge } from "@/components/clients/payment-score-badge";
import type { ScoreLabel } from "@/lib/payment-scores";
```

Update props:
```typescript
interface ClientTableProps {
  clients: Client[];
  scores?: Map<string, { label: ScoreLabel }>;
}
```

Add `<TableHead>Payment</TableHead>` in the header and in each row:
```tsx
<TableCell>
  <PaymentScoreBadge score={scores?.get(client.id)?.label ?? "no_data"} />
</TableCell>
```

- [ ] **Step 4: Update clients list page**

In `src/app/(dashboard)/clients/page.tsx`, add:

```typescript
import { getClientPaymentScores } from "@/lib/payment-scores-server";
```

After fetching clients:
```typescript
const clientIds = clients.map((c) => c.id);
const scores = await getClientPaymentScores(supabase, clientIds);
```

Pass to ClientTable: `<ClientTable clients={clients} scores={scores} />`

- [ ] **Step 5: Update client detail page**

In `src/app/(dashboard)/clients/[id]/page.tsx`, compute and display the score with breakdown. Add a "Payment Reliability" section showing the badge, description, and stats (total invoices, on-time rate, avg days to pay, demand letter count).

- [ ] **Step 6: Verify by running the dev server**

Navigate to `/clients` and `/clients/[id]` to verify scores appear.

- [ ] **Step 7: Commit**

```bash
git add src/components/clients/payment-score-badge.tsx src/lib/payment-scores-server.ts src/components/clients/client-table.tsx src/app/\(dashboard\)/clients/page.tsx src/app/\(dashboard\)/clients/\[id\]/page.tsx
git commit -m "feat: add client payment scores to client list and detail pages"
```

---

## Task 14: Update Reminder Processor + Final Verification

**Files:**
- Modify: `src/app/api/reminders/process/route.ts`

- [ ] **Step 1: Update processor for stage 5**

In `src/app/api/reminders/process/route.ts`, inside the `for` loop, before the email sending logic, add handling for the demand letter stage:

```typescript
        // Stage 5: Mark as sent — user creates the actual demand letter via the dialog
        if (reminder.stage === "demand_letter") {
          await supabase
            .from("reminder_stages")
            .update({ sent_at: new Date().toISOString() })
            .eq("id", reminder.id);
          results.push({ id: reminder.id, success: true });
          continue;
        }
```

- [ ] **Step 2: Run the full test suite**

Run: `cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield && npx vitest run`

Expected: ALL PASS

- [ ] **Step 3: Run the build**

Run: `cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield && npm run build`

Expected: Build succeeds.

- [ ] **Step 4: Commit**

```bash
git add src/app/api/reminders/process/route.ts
git commit -m "feat: update reminder processor for stages 4-5"
```

---

## Summary

| Task | What It Builds | Test File |
|------|---------------|-----------|
| 1 | Database migration | — |
| 2 | Extended types | `tests/unit/types-check.test.ts` |
| 3 | Tier limits (3 → 5) | `tests/unit/tier-limits.test.ts` |
| 4 | STAGE_CONFIG (5 stages) | `tests/unit/reminders.test.ts` |
| 5 | Late fee calculation | `tests/unit/late-fees.test.ts` |
| 6 | Late fee settings UI + API | Manual |
| 7 | Late fee application API | — |
| 8 | Manual stage override API | — |
| 9 | 5 demand letter templates | `tests/unit/demand-letter-templates.test.ts` |
| 10 | Demand letter PDF + API + dialog | Manual |
| 11 | Escalation actions + invoice detail | Manual |
| 12 | Payment score computation | `tests/unit/payment-scores.test.ts` |
| 13 | Score badge + client pages | Manual |
| 14 | Reminder processor + final verification | Full suite |
