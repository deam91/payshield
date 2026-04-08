# Contract Templates & Review Tab Design Spec

**Date:** 2026-04-05 **Status:** Draft

## Problem

Three issues with the contract creation flow:

1. **Template content is thin** - The 5 contract templates (~400 words each)
   have generic language that doesn't adequately protect freelancers. For a
   platform focused on freelancer payment protection, the templates need robust,
   protective clauses.

2. **Review tab doesn't show aggregated content** - When a user fills in Terms
   (revision limit, kill fee, IP transfer, NDA toggle) and selects Clauses from
   the clause library, none of that data is merged into the final contract text.
   The Review tab shows only what was entered on the Scope tab.

3. **Review tab shows raw markdown** - The contract preview is a `<Textarea>`
   displaying raw markdown. The detail page already has a Google Docs-style
   TipTap rich editor. The Review tab should match.

## Design

### 1. Enhanced Contract Templates

**File:** `src/lib/contracts/templates.ts`

Rewrite all 5 templates with deeper, more protective language targeting
tech/creative freelancers (web dev, design, copywriting, marketing). Each
template grows from ~400 words to ~1,200-1,500 words.

**Sections to add/strengthen per template:**

| Section                                | Freelance Service | Project-Based | Retainer | NDA | Subcontractor |
| -------------------------------------- | :---------------: | :-----------: | :------: | :-: | :-----------: |
| Scope of work (detailed)               |         x         |       x       |    x     |     |       x       |
| Deliverables & acceptance              |         x         |       x       |    x     |     |       x       |
| Compensation & payment schedule        |         x         |       x       |    x     |     |       x       |
| Late payment penalties                 |         x         |       x       |    x     |     |       x       |
| Revision policy (rounds, overage rate) |         x         |       x       |    x     |     |               |
| Kill fee / cancellation                |         x         |       x       |    x     |     |       x       |
| Scope change orders                    |         x         |       x       |    x     |     |       x       |
| IP transfer timing                     |         x         |       x       |          |     |       x       |
| Portfolio / showcase rights            |         x         |       x       |    x     |     |               |
| Confidentiality                        |         x         |       x       |    x     |  x  |       x       |
| Independent contractor status          |         x         |               |          |     |       x       |
| Limitation of liability                |         x         |       x       |    x     |     |       x       |
| Termination                            |         x         |       x       |    x     |  x  |       x       |
| Force majeure                          |         x         |       x       |    x     |     |       x       |
| Dispute resolution                     |         x         |       x       |    x     |  x  |       x       |
| Governing law                          |         x         |       x       |    x     |  x  |       x       |
| Signatures                             |         x         |       x       |    x     |  x  |       x       |

**Template-specific additions:**

- **Retainer:** Unused hours policy, overage billing, monthly reporting,
  auto-renewal terms
- **NDA:** Definition of confidential info, exclusions, term & survival, return
  of materials, injunctive relief
- **Subcontractor:** Non-solicitation, prime contractor obligations, flow-down
  clauses, insurance requirements

**Variable system:** Keep existing `{{variable}}` placeholders. Add new
variables where templates reference configurable values (e.g.,
`{{revision_rounds}}`, `{{kill_fee_percentage}}`, `{{late_payment_days}}`,
`{{late_payment_rate}}`).

### 2. Review Tab Content Aggregation

**File:** `src/components/contracts/contract-form.tsx`

Add a `buildFinalContract()` function that assembles the complete contract
markdown from all wizard state:

```
function buildFinalContract(): string {
  // Start with the base contentMd (from Scope tab / template)
  let final = contentMd;

  // Append Terms section if values differ from template defaults
  // - Revision limit
  // - Kill fee percentage  
  // - IP transfer terms
  // - NDA clause (if enabled and not already in template)

  // Append selected Clauses from clause library
  // Each clause gets its own subsection with the interpolated text

  return final;
}
```

**When to call:** When the user clicks "Continue" on the Clauses tab to navigate
to Review. This builds the final document once, allowing the user to edit it in
the Review step.

**Smart merging rules:**

- If the base template already contains a section for a given term (e.g., a
  Revisions section), replace the relevant values inline rather than appending a
  duplicate section
- If the template doesn't have a matching section, append under a new
  `## Additional Terms` or `## Protection Clauses` heading
- Selected clauses from the clause library are appended under
  `## Protection Clauses` with each clause as a subsection

### 3. Rich Editor on Review Tab

**Files:**

- `src/components/contracts/contract-form.tsx` - Replace `<Textarea>` with
  `DocumentEditor`
- `src/components/contracts/contract-detail-client.tsx` - Extract `mdToHtml()`
  to shared utility

**Changes:**

1. **Extract `mdToHtml()`** from `contract-detail-client.tsx` into a shared
   utility (e.g., `src/lib/contracts/md-to-html.ts`) so both the form and detail
   page use the same conversion.

2. **Replace the Review tab textarea** with:
   ```tsx
   <DocumentEditor
     initialHtml={mdToHtml(contentMd)}
     onSave={async (html) => {
       // Store the HTML for submission
       // Convert back to update contentMd if needed
     }}
   />;
   ```

3. **Adapt `DocumentEditor` for form use:** The existing component auto-saves
   via API. For the create form, it just needs to update local state. The
   `onSave` callback already handles this - we just pass a different handler
   that updates local state instead of calling an API.

4. **HTML storage on submit:** When creating the contract, also save
   `content_html` alongside `content_md` so the detail page doesn't need to
   re-convert.

**Visual result:** The Review tab shows the contract on a white "paper" surface
with a toolbar (bold, italic, headings, lists) - identical to how it looks after
creation on the detail page.

## Files to Modify

| File                                                  | Change                                                                                       |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `src/lib/contracts/templates.ts`                      | Rewrite all 5 template contents with robust language                                         |
| `src/lib/contracts/md-to-html.ts`                     | New - extract shared `mdToHtml()` utility                                                    |
| `src/components/contracts/contract-form.tsx`          | Add `buildFinalContract()`, replace Review textarea with `DocumentEditor`, import `mdToHtml` |
| `src/components/contracts/contract-detail-client.tsx` | Import `mdToHtml` from shared utility instead of local function                              |

## Verification

1. **Template quality:** Select each template in the Scope tab → verify the
   content is comprehensive and all `{{variables}}` render correctly
2. **Aggregation:** Fill in all tabs (select template, add milestones, set
   terms, toggle clauses) → navigate to Review → verify the contract text
   includes terms and clauses from all tabs
3. **Rich editor:** Review tab shows Google Docs-style document, not raw
   markdown. Toolbar works (bold, headings). Content persists if navigating back
   and forward between tabs
4. **Submit flow:** Create a contract → navigate to detail page → verify the
   document renders the same way in both places
5. **Edge cases:** Empty template (no template selected, just typed scope) →
   Review should still work. No clauses selected → no extra section appended
