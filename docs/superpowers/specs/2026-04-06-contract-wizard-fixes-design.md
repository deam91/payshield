# Contract Wizard: Formatting, Form Fields & Validation

**Date:** 2026-04-06 **Status:** Draft

## Problem

The contract wizard has three issues:

1. **Document formatting** - The Review tab's rich editor shows flat text
   without proper spacing between sections, missing bold formatting on clause
   titles, and collapsed line breaks.

2. **Unfilled placeholder variables** - Template variables like `provider_name`,
   `start_date`, `end_date`, `rate`, `payment_terms`, `deliverables` show as
   code blocks in the Review document because the wizard has no form fields to
   collect them.

3. **No step validation** - Users can click Continue through every tab without
   filling anything in, reaching the Review tab with an incomplete contract.
   Only `title` is validated at submit time.

## Design

### 1. Fix mdToHtml Formatting

**File:** `src/lib/contracts/md-to-html.ts`

The converter returns empty strings for blank markdown lines, but TipTap ignores
empty strings - they create no visual spacing. Fix: empty lines should produce
`<p><br></p>` which TipTap renders as a visual paragraph break. This creates the
spacing between sections that makes the document readable.

Remove the `<code>` placeholder rendering - once all variables have form fields,
there should be no unfilled `{{}}` left.

### 2. Add Form Fields for All Template Variables

**Files:**

- `src/app/(dashboard)/contracts/new/page.tsx` - fetch profile, pass as prop
- `src/components/contracts/contract-form.tsx` - add fields, conditional
  rendering, update buildFinalContract

#### 2a. Pass profile to form

Fetch the user's profile in `page.tsx` and pass `providerName` (from
`business_name ?? display_name ?? ""`) as a prop to `ContractForm`.

#### 2b. New form state variables

Add to the Scope tab state section:

| State variable      | Type     | Default           | Source                          |
| ------------------- | -------- | ----------------- | ------------------------------- |
| `providerName`      | `string` | from profile prop | Auto-filled, editable           |
| `startDate`         | `string` | `""`              | Date input                      |
| `endDate`           | `string` | `""`              | Date input                      |
| `rate`              | `string` | `""`              | Text input                      |
| `paymentTerms`      | `string` | `""`              | Text input                      |
| `deliverables`      | `string` | `""`              | Textarea (project-based only)   |
| `monthlyFee`        | `string` | `""`              | Text input (retainer only)      |
| `hoursIncluded`     | `string` | `""`              | Text input (retainer only)      |
| `overageRate`       | `string` | `""`              | Text input (retainer only)      |
| `ndaDiscloser`      | `string` | `""`              | Text input (NDA only)           |
| `ndaRecipient`      | `string` | `""`              | Text input (NDA only)           |
| `ndaPurpose`        | `string` | `""`              | Textarea (NDA only)             |
| `ndaDuration`       | `string` | `""`              | Text input (NDA only)           |
| `subcontractorName` | `string` | `""`              | Text input (subcontractor only) |
| `subCompensation`   | `string` | `""`              | Text input (subcontractor only) |

#### 2c. Scope tab layout changes

The Scope tab currently has: Service type, Template, and Scope textarea.

Restructure to show **common fields** plus **template-specific fields**:

**Always shown (after template selection):**

- Provider/Freelancer name (auto-filled from profile)
- Start date
- End date

**For freelance-service and project-based:**

- Rate (label: "Project fee" for project-based, "Hourly/fixed rate" for
  freelance)
- Payment terms
- Scope textarea

**For project-based additionally:**

- Deliverables textarea

**For retainer:**

- Monthly fee
- Hours included
- Overage rate
- Scope textarea
- Payment terms

**For NDA:**

- Discloser name (auto-fill provider name)
- Recipient name (auto-fill client name)
- Purpose textarea
- Duration (e.g., "2 years")
- Hide: rate, payment terms, dates → NDA uses `duration` instead

**For subcontractor:**

- Prime Contractor name (auto-fill provider name)
- Subcontractor name
- Tasks/scope textarea
- Compensation
- Payment terms

#### 2d. Update buildFinalContract

Add all new state variables to the `values` dictionary so every `{{variable}}`
gets replaced:

```
values = {
  // existing
  scope, client_name, revision_rounds, kill_fee_percentage, late_payment_days, late_payment_rate,
  // new common
  provider_name, start_date, end_date, rate, payment_terms,
  // project-based
  deliverables,
  // retainer
  monthly_fee, hours_included, overage_rate,
  // NDA
  discloser, recipient, purpose, duration,
  // subcontractor
  prime_contractor, subcontractor, tasks, compensation,
}
```

#### 2e. Template variable mapping

Map form state to template variables per template:

| Template          | Form state → Template variable                                                                                                                                                                                                                  |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| freelance-service | `providerName` → `provider_name`, `startDate` → `start_date`, `endDate` → `end_date`, `rate` → `rate`, `paymentTerms` → `payment_terms`, `contentMd` → `scope`                                                                                  |
| project-based     | Same as above + `deliverables` → `deliverables`                                                                                                                                                                                                 |
| retainer          | `providerName` → `provider_name`, `startDate` → `start_date`, `endDate` → `end_date`, `monthlyFee` → `monthly_fee`, `hoursIncluded` → `hours_included`, `overageRate` → `overage_rate`, `paymentTerms` → `payment_terms`, `contentMd` → `scope` |
| nda               | `ndaDiscloser` → `discloser`, `ndaRecipient` → `recipient`, `ndaPurpose` → `purpose`, `ndaDuration` → `duration`                                                                                                                                |
| subcontractor     | `providerName` → `prime_contractor`, `subcontractorName` → `subcontractor`, `contentMd` → `tasks`, `subCompensation` → `compensation`, `startDate` → `start_date`, `endDate` → `end_date`                                                       |

### 3. Step Validation

**File:** `src/components/contracts/contract-form.tsx`

Add a `validateStep(tab: TabValue): string | null` function that returns an
error message or null.

#### Validation rules per step:

**Header (always, before any Continue):**

- Client selected
- Title not empty

**Scope tab:**

- Template selected
- Provider name not empty
- Template-specific required fields filled (based on selected template)

**Milestones tab:**

- At least one milestone if template is project-based
- Otherwise, pass-through

**Terms tab:**

- Revision limit set (not empty)
- Kill fee set (not empty)

**Clauses tab:**

- No validation required, pass-through to Review

#### UI behavior:

- Each Continue button calls `validateStep` before advancing
- If validation fails, show error message below the Continue button using
  existing `error` state pattern
- Disable the Create Contract button if title is empty (already done)
- Clear error when user changes tab or updates a field

## Files to Modify

| File                                         | Change                                                                                                                                                            |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/lib/contracts/md-to-html.ts`            | Fix empty line handling, remove `<code>` placeholder rendering                                                                                                    |
| `src/app/(dashboard)/contracts/new/page.tsx` | Fetch profile, pass `providerName` prop                                                                                                                           |
| `src/components/contracts/contract-form.tsx` | Add 14 new state vars, conditional field rendering per template, update buildFinalContract values, add validateStep function, wire validation to Continue buttons |

## Verification

1. Select each template → verify correct fields appear/hide
2. Fill all fields → Review shows no `<code>` blocks, all values filled
3. Review document has proper spacing between sections, bold headings, line
   breaks
4. Try clicking Continue without filling required fields → error shown
5. Fill required fields → Continue works
6. Create contract → detail page renders correctly
