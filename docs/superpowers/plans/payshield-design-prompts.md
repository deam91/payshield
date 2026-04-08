# PayShield - Design Generation Prompts

> Use these prompts sequentially in v0 or your design tool. Each prompt includes
> the shared design system context for consistency.

---

## Shared Context (paste before each prompt)

```
Design system context for ALL pages:
- App: PayShield - freelancer business platform (invoicing, reminders, contracts, time tracking, tasks, expenses)
- Framework: Next.js + shadcn/ui + Tailwind CSS
- Font: Inter (via next/font)
- Dark mode default, with light mode support
- Background: #0F1419 (dark) / #FAFBFC (light)
- Primary accent: #4C6FFF (electric blue)
- Secondary: #64748B (slate)
- Success: #22C55E / Warning: #F59E0B / Urgent: #EF4444
- Components: shadcn/ui (Card, Table, Dialog, Sheet, Badge, Button, Input, Select, Tabs, Separator)
- Layout: Sidebar navigation (collapsible) + topbar with user avatar + main content area
- Tone: Confident, professional, clean. "You're in control."
- Sidebar nav items: Dashboard, Clients, Invoices, Contracts, Time, Tasks, Expenses, Settings
- Badge for "Pro" features, subtle upsell - never aggressive
- All monetary values in USD with proper formatting
- Geist-inspired spacing: generous padding, clear hierarchy, no clutter
```

---

## Page 1: Landing / Marketing Page

```
[PASTE SHARED CONTEXT ABOVE]

Design a landing page for PayShield - a freelancer business platform replacing AND.CO/Fiverr Workspace (shut down March 2026).

Sections:
1. Hero: Bold headline "Get Paid. Stay Protected." with subtext "Invoicing, automated payment reminders, contracts, time tracking - everything freelancers need." CTA buttons: "Start Free" (primary) and "See How It Works" (ghost). Background: subtle gradient from #0F1419 to slightly lighter.
2. Problem/Solution: "85% of freelancers experience late payments." Three pain points with icons → three PayShield solutions.
3. Feature grid: 6 cards - Invoicing, Automated Reminders (3-stage), Contracts, Time Tracking, Tasks, Expenses. Each with icon, short description, screenshot preview.
4. Automated Reminders spotlight: Visual timeline showing 3 reminder stages (Friendly → Firm → Final) with day offsets (+1, +7, +14). This is the key differentiator.
5. Pricing: Two-column - Free tier vs Pro ($12.99/mo). Feature comparison table. Annual option ($99.99/yr, save 36%).
6. Social proof placeholder: "Join 10,000+ freelancers" with avatar stack.
7. Footer: Links, legal, "PayShield is a productivity tool, not a law firm."

No sidebar on this page - full-width marketing layout. Sticky navbar with logo + "Login" + "Start Free" CTA.
```

---

## Page 2: Login

```
[PASTE SHARED CONTEXT ABOVE]

Design a login page for PayShield.

- Centered card on dark background
- PayShield logo + "Welcome back" heading
- Email + password fields
- "Log in" primary button (full width, #4C6FFF)
- Divider "or continue with"
- Google + GitHub OAuth buttons (outline style, with provider icons)
- "Don't have an account? Sign up" link below
- "Forgot password?" link under password field
- No sidebar, no topbar - standalone auth page
- Subtle background: dark with very faint grid or noise texture
```

---

## Page 3: Signup

```
[PASTE SHARED CONTEXT ABOVE]

Design a signup page for PayShield.

- Centered card on dark background, same style as login
- PayShield logo + "Create your account" heading
- Full name, email, password fields
- "Create account" primary button (full width)
- Divider "or continue with"
- Google + GitHub OAuth buttons
- "Already have an account? Log in" link below
- Small footer text: "By signing up, you agree to our Terms of Service and Privacy Policy" with links
- No sidebar - standalone auth page
```

---

## Page 4: Onboarding

```
[PASTE SHARED CONTEXT ABOVE]

Design a 3-step onboarding flow for PayShield. Full-screen, no sidebar.

Step 1 - "Welcome to PayShield":
- Brief welcome message
- Terms of Service full text in a scrollable container (Card with max-height and overflow)
- Checkbox: "I have read and agree to the Terms of Service" (mandatory)
- "Continue" button (disabled until checkbox checked)

Step 2 - "Set up your business":
- Business name input
- Logo upload (drag-and-drop zone or click to browse, circular preview)
- Default payment terms (Select: Net 15 / Net 30 / Net 45 / Net 60)
- "Continue" button

Step 3 - "You're all set!":
- Celebration illustration or confetti animation
- "Your first invoice is waiting"
- Two CTAs: "Create First Invoice" (primary) and "Go to Dashboard" (secondary/ghost)

Progress indicator: horizontal stepper or dots showing steps 1-2-3 at top.
```

---

## Page 5: Dashboard Home

```
[PASTE SHARED CONTEXT ABOVE]

Design the main dashboard home page for PayShield. This page uses the sidebar + topbar layout.

Top section - 4 stat cards in a row:
- "Outstanding" - total unpaid amount (large blue number)
- "Overdue" - total overdue amount (red number with pulse dot)
- "Paid This Month" - total paid (green number)
- "Hours This Week" - total tracked hours (slate number)
Each card: shadcn Card with icon, label, and large formatted value.

Middle section - two columns:
Left column: "Overdue Invoices" - Table or list of overdue invoices showing: client name, invoice number, amount, days overdue, reminder stage badge (Stage 1/2/3 with color coding: blue/amber/red). "Send Reminder" quick action button per row.

Right column: "Recent Activity" - Timeline/feed showing events: "Invoice #1042 sent to Acme Corp", "Sarah Chen viewed Invoice #1038", "Payment received: $2,400 from TechStart" (with green checkmark), "Reminder Stage 2 sent for Invoice #1035". Each with timestamp.

Bottom section - Quick actions row:
Three buttons: "New Invoice" (primary), "Start Timer" (outline), "Log Expense" (outline). Each with icon.

Topbar: "Dashboard" title on left, user avatar + dropdown on right.
```

---

## Page 6: Client List

```
[PASTE SHARED CONTEXT ABOVE]

Design the client list page. Sidebar + topbar layout.

Topbar area: "Clients" heading on left, "Add Client" primary button on right.

Main content: shadcn Table with columns:
- Name (bold, primary text)
- Company (secondary text, muted)
- Email
- Invoices (count badge)
- Outstanding (dollar amount, red if > 0)
- Added (relative date)

Table features:
- Search input above table (filter by name/company/email)
- Sortable column headers
- Row click navigates to client detail
- Empty state: illustration + "No clients yet" + "Add your first client" CTA

If few clients, show as Card grid instead of table (responsive).

"Add Client" opens a Sheet (slide-in from right) with form: Name, Email, Company, Phone, Notes. "Save Client" button.
```

---

## Page 7: Client Detail

```
[PASTE SHARED CONTEXT ABOVE]

Design the client detail page. Sidebar + topbar layout.

Top section:
- Back arrow + "Clients" breadcrumb
- Client name (large heading) + company below
- Edit button (outline) + contact info (email, phone) displayed inline
- Stat row: Total Invoiced, Total Paid, Outstanding, Projects

Tabs section (shadcn Tabs):
- Invoices tab: Table of all invoices for this client (number, amount, status badge, date, actions)
- Contracts tab: List of contracts (title, status badge, created date)
- Time tab: Time entries grouped by project with total hours
- Expenses tab: Billable expenses for this client

Each tab has an "Add New" action relevant to that tab type.

Status badges: Draft (gray), Sent (blue), Viewed (purple), Overdue (red), Paid (green), Cancelled (muted strikethrough).
```

---

## Page 8: Invoice List

```
[PASTE SHARED CONTEXT ABOVE]

Design the invoice list page. Sidebar + topbar layout.

Topbar area: "Invoices" heading on left, "New Invoice" primary button on right.

Filter bar: Tabs or segmented control for status filtering: All | Draft | Sent | Overdue | Paid. Search input on right.

Main content: shadcn Table with columns:
- Invoice # (monospace, e.g. "INV-1042")
- Client (name + company)
- Amount (right-aligned, formatted currency)
- Status (Badge: draft=gray, sent=blue, viewed=purple, overdue=red with pulse, paid=green)
- Due Date (relative: "in 5 days", "3 days ago" in red)
- Reminder Stage (if overdue: "Stage 1" / "Stage 2" / "Stage 3" with color progression)
- Actions (dropdown: View, Send, Download PDF, Mark Paid)

Summary bar above table: "12 invoices | $24,500 outstanding | $8,200 overdue"

Empty state: "No invoices yet - create your first invoice to get started."

Free tier: Show count "2 of 3 invoices used this month" with subtle upgrade nudge.
```

---

## Page 9: Create Invoice

```
[PASTE SHARED CONTEXT ABOVE]

Design the invoice creation page. Sidebar + topbar layout.

Topbar: "New Invoice" heading + "Save Draft" (ghost) and "Send Invoice" (primary) buttons on right.

Form layout - two columns on desktop, single column on mobile:

Left column (invoice details):
- Client selector (Combobox/searchable dropdown with "+ Add New Client" option)
- Invoice number (auto-generated, editable, monospace: "INV-1043")
- Issue date (Calendar picker, defaults to today)
- Due date (Calendar picker, or quick select: Net 15/30/45/60)
- Currency selector (default USD)

Center section (full width) - Line items:
- Editable table: Description | Qty | Rate | Amount (auto-calculated)
- "Add Line Item" button below
- "Import Time Entries" button (opens dialog to select unbilled time entries from projects)
- "Import Expenses" button (opens dialog to select unbilled expenses)
- Subtotal, Tax % input, Total - right-aligned summary

Right column (preview / extras):
- Notes textarea (optional, shown on invoice)
- Business branding preview (logo + business name from profile)

Bottom: Stripe payment link toggle - "Include payment link" with info tooltip. If Stripe not connected: "Connect Stripe in Settings to accept online payments" with link.

Live invoice preview: Show a mini PDF-style preview card that updates as form is filled.
```

---

## Page 10: Invoice Detail

```
[PASTE SHARED CONTEXT ABOVE]

Design the invoice detail page. Sidebar + topbar layout.

Top section:
- Back arrow + "Invoices" breadcrumb
- Invoice number (large, monospace: "INV-1042") + status Badge
- Action buttons: "Send" (primary, if draft), "Download PDF", "Mark as Paid", dropdown for more (Cancel, Duplicate, Edit)

Two-column layout:

Left column - Invoice content:
- Card showing the rendered invoice: From (your business), To (client), line items table, subtotal, tax, total, notes, payment link button
- Styled to look like the actual PDF/email the client receives

Right column - Activity & Reminders:
- "Activity" section: Timeline showing all events
  - "Created" with timestamp
  - "Sent to sarah@acme.com" with timestamp
  - "Viewed by client (3 times)" with first/last viewed timestamps
  - "Reminder Stage 1 sent" with timestamp
  - "Payment received via Stripe" with green highlight

- "Payment Reminders" section (if overdue):
  - 3-stage visual timeline (vertical stepper)
  - Stage 1 - Friendly Reminder (+1 day): status badge (Sent/Scheduled/Paused)
  - Stage 2 - Firm Follow-up (+7 days): status badge, "Pro" badge if free tier
  - Stage 3 - Final Reminder (+14 days): status badge, "Pro" badge if free tier
  - Each stage: Pause/Skip toggle, "Preview Message" link
  - Disclaimer text at bottom: "You are sending these reminders under your own name..."

- View tracking: "Client has viewed this invoice 3 times" with eye icon and timestamps.
```

---

## Page 11: Contract List

```
[PASTE SHARED CONTEXT ABOVE]

Design the contract list page. Sidebar + topbar layout.

Topbar area: "Contracts" heading on left, "New Contract" primary button on right.

Filter tabs: All | Draft | Sent | Pending Signature | Active | Completed

Main content: Table or card grid with:
- Title (bold)
- Client name
- Template used (badge: "Service Agreement", "NDA", "Retainer", etc.)
- Status badge (draft=gray, sent=blue, signing_pending=amber, signed_by_client=purple, signed_by_both=green, active=green, completed=muted)
- Created date
- Actions dropdown (View, Download PDF, Send for Signing, Duplicate)

Free tier: "1 of 1 contracts used this month" with upgrade CTA.

Empty state: "No contracts yet. Generate your first contract from a professional template."
```

---

## Page 12: Create Contract

```
[PASTE SHARED CONTEXT ABOVE]

Design the contract creation page. Sidebar + topbar layout.

Topbar: "New Contract" heading + "Save Draft" and "Generate PDF" buttons.

Step-based flow within the page:

Section 1 - Template Selection:
- Grid of 5 template cards: Freelance Service Agreement, Project-Based Contract, Retainer Agreement, NDA, Subcontractor Agreement
- Each card: icon, title, one-line description, "Select" button
- Selected card gets blue border highlight

Section 2 - Fill Variables (appears after template selection):
- Dynamic form based on template:
  - Client selector
  - Contract title
  - Scope of work (textarea)
  - Rate / payment terms
  - Timeline (start date, end date)
  - Specific clauses (checkboxes to include/exclude)
- Disclaimer banner (amber): "PayShield provides contract templates as a convenience tool only. These templates are NOT legal advice..."

Section 3 - Preview:
- Rendered markdown preview of the contract in a Card
- Editable - user can modify the generated text
- "Generate PDF" button
- After PDF: "Send for Signing" (if signing provider connected, Pro only) or "Download PDF" + links to free signing services (DocuSign Free, Smallpdf eSign, Adobe Sign free tier)
```

---

## Page 13: Contract Detail

```
[PASTE SHARED CONTEXT ABOVE]

Design the contract detail page. Sidebar + topbar layout.

Top section:
- Back arrow + "Contracts" breadcrumb
- Contract title (large heading) + status Badge
- Action buttons: "Download PDF", "Send for Signing" (if connected), "Edit" (if draft)

Two-column layout:

Left column - Contract content:
- Rendered markdown in a Card, styled like a document (serif font for body, clear headings, contract-style layout)
- PDF download link at top

Right column - Status & Signing:
- Status timeline (vertical stepper):
  - Draft created
  - Sent to client
  - Client signed (with timestamp, or "Awaiting signature")
  - You signed (with timestamp, or "Awaiting your signature")
  - Active / Completed

- Signing info:
  - If connected: Provider badge (DocuSign/Dropbox Sign), signing URL, signing status from webhook
  - If not connected: "Connect a signing provider in Settings" or "Sign externally" with links to free services + manual status update buttons

- Linked project / client info card
- Disclaimer at bottom
```

---

## Page 14: Time Tracking

```
[PASTE SHARED CONTEXT ABOVE]

Design the time tracking page. Sidebar + topbar layout.

Top section - Active Timer (sticky/prominent):
- Large running timer display (HH:MM:SS, monospace, large font)
- Project selector dropdown
- Description input (inline)
- Billable toggle
- Start/Stop button (green play / red stop, large)
- If timer running: pulsing green dot + "Running for 2h 34m"

Middle section - Weekly View:
- Week selector (< Prev | Mar 24-30, 2026 | Next >)
- Grid/table: rows = projects, columns = Mon-Sun + Total
- Each cell shows hours logged (e.g., "2.5h"), clickable to see entries
- Row totals and column totals
- Total weekly hours in bold bottom-right

Bottom section - Recent Time Entries:
- Table: Date, Project, Description, Duration, Billable (checkmark), Actions (Edit, Delete)
- "Add Manual Entry" button (opens Dialog with: project, description, start time, end time OR duration, billable toggle)

"Convert to Invoice" button - selects unbilled entries → creates invoice with line items.

Free tier: "3 of 3 projects used" badge. Pro unlocks unlimited.
```

---

## Page 15: Tasks

```
[PASTE SHARED CONTEXT ABOVE]

Design the tasks page. Sidebar + topbar layout.

Topbar: "Tasks" heading + project filter dropdown + "Add Task" button.

Layout - Kanban-style columns OR list view (toggle):

Kanban view (3 columns):
- To Do | In Progress | Done
- Each column: task cards, draggable
- Task card: title, priority badge (low=gray, medium=amber, high=red), due date (red if overdue), estimated hours, project name tag
- "Start Timer" icon button on each card (starts timer linked to this task)

List view (alternative):
- Table: Title, Project, Priority, Status (Select dropdown for quick toggle), Due Date, Est. Hours, Actions
- Checkbox to mark done
- Sortable by any column

Add Task - Dialog or inline form: Title, Project selector, Description (optional), Priority (Select: Low/Medium/High), Due Date (Calendar), Estimated Hours.

Project filter: dropdown to show tasks for a specific project or "All Projects".

Empty state per project: "No tasks yet for this project."
```

---

## Page 16: Expense List

```
[PASTE SHARED CONTEXT ABOVE]

Design the expense list page. Sidebar + topbar layout.

Topbar: "Expenses" heading + "Log Expense" primary button on right.

Summary section:
- Monthly total card (large number)
- Category breakdown - horizontal bar chart or donut chart showing distribution across categories (Software, Travel, Equipment, Office, Marketing, Meals, Other) with colors
- Month selector (< Prev | March 2026 | Next >)

Main content - Table:
- Date
- Description
- Category (colored Badge)
- Amount (formatted currency)
- Client/Project (if billable)
- Billable (checkmark icon)
- Receipt (paperclip icon if attached)
- Actions (Edit, Delete)

Filter bar: Category filter (multi-select), Billable only toggle, Date range picker.

Bottom actions: "Export CSV" button, "Add to Invoice" button (selects billable expenses → creates invoice).

Free tier: "8 of 10 expenses used this month" with upgrade nudge.
```

---

## Page 17: Log Expense

```
[PASTE SHARED CONTEXT ABOVE]

Design the expense logging page (or could be a Sheet/Dialog). Sidebar + topbar layout.

Form in a centered Card:
- Amount input (large, with currency prefix "$", numeric)
- Category selector (Select with icons: Software, Travel, Equipment, Office, Marketing, Meals, Other)
- Description (text input)
- Date (Calendar picker, defaults to today)
- Project selector (optional, Combobox)
- Client selector (optional, Combobox - auto-fills if project selected)
- Billable toggle with label "Bill to client"
- Receipt upload: drag-and-drop zone + "or click to browse". Shows thumbnail preview of uploaded image.

Actions: "Save Expense" (primary), "Save & Add Another" (outline), "Cancel" (ghost).

Clean, focused form - not too many fields visible at once. Optionally collapse Project/Client/Billable into an "Advanced" expandable section.
```

---

## Page 18: Settings

```
[PASTE SHARED CONTEXT ABOVE]

Design the settings page. Sidebar + topbar layout.

Organized with Tabs or vertical nav sections:

Tab 1 - Profile:
- Avatar/logo upload (circular, with change overlay)
- Display name input
- Business name input
- Email (read-only, from auth)
- Default payment terms (Select: Net 15/30/45/60)
- "Save Changes" button

Tab 2 - Payments (Stripe Connect):
- If not connected: Card explaining Stripe Connect + "Connect Stripe Account" blue button
- If connected: Green checkmark + account ID shown + "Disconnect" destructive button
- Explanation: "Stripe handles all payment processing. PayShield never sees your clients' payment details."

Tab 3 - Contract Signing:
- Provider selector: None / DocuSign / Dropbox Sign
- If selected: "Connect [Provider]" OAuth button
- If connected: Green status + account info + "Disconnect" button
- Explanation: "Signing happens on your provider's platform under your account."
- Only available on Pro - show upgrade badge if free tier

Tab 4 - Subscription:
- Current plan card (Free or Pro with features listed)
- If Free: "Upgrade to Pro - $12.99/mo" CTA with feature comparison
- If Pro: billing info, next billing date, "Manage Subscription" link (Stripe Customer Portal), "Cancel" link

Tab 5 - Data & Privacy:
- "Export All Data" button (CSV + PDF download)
- "Delete Account" destructive button with confirmation dialog
- Privacy policy link
```

---

## Page 19: Upgrade / Paywall

```
[PASTE SHARED CONTEXT ABOVE]

Design the upgrade page. Sidebar + topbar layout.

Context: User hits this page when they try to use a Pro feature (e.g., Stage 2 reminder, 4th invoice, signing integration).

Hero section:
- "Unlock the full power of PayShield" heading
- "Get paid faster with automated reminders, unlimited invoices, and more."
- Show what triggered this visit: e.g., "You've used 3 of 3 free invoices this month" in an amber banner

Pricing comparison - two columns:

Free column (current):
- Price: $0
- Features with checkmarks/limits: 3 invoices/mo, Stage 1 reminders only, 1 contract/mo, 3 projects, 10 expenses/mo, Basic view tracking
- Muted, current plan indicator

Pro column (highlighted with blue border + "Most Popular" badge):
- Price: $12.99/mo (show annual: $99.99/yr, save 36%)
- Toggle: Monthly / Annual
- Features with checkmarks: Unlimited invoices, All 3 reminder stages, Unlimited contracts, DocuSign/Dropbox Sign integration, Unlimited projects, Unlimited expenses, Full view tracking (count + timestamps), Custom branding (remove PayShield footer), CSV + PDF export
- "Upgrade Now" large primary button

Bottom: FAQ accordion (What happens to my data? Can I cancel anytime? How does billing work?)

Tone: Helpful, not pushy. "When you're ready to grow."
```
