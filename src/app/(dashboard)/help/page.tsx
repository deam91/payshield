import { TerminalCard, WindowChrome } from "@/components/shared/terminal";

export const metadata = {
  title: "Help",
};

const sections = [
  {
    code: "01",
    slug: "getting_started",
    title: "getting_started",
    tag: "intro",
    tagTone: "primary" as const,
    items: [
      {
        q: "How do I set up my profile?",
        a: "Go to Settings from the sidebar. Fill in your business name, address, and tax ID. These details appear on your invoices and contracts.",
      },
      {
        q: "What's the difference between Free and Pro plans?",
        a: "Free gives you up to 5 clients and basic invoicing. Pro unlocks unlimited clients, demand letters, advanced reminders, and priority support.",
      },
    ],
  },
  {
    code: "02",
    slug: "invoicing",
    title: "invoicing",
    tag: "billing",
    tagTone: "tertiary" as const,
    items: [
      {
        q: "How do I create and send an invoice?",
        a: "Click 'New Invoice' from the dashboard or invoices page. Add line items, select a client, set the due date, and click Send. The client receives an email with a link to view the invoice.",
      },
      {
        q: "How does invoice tracking work?",
        a: "When a client opens their invoice email, a tracking pixel records the view. You'll see view count, first viewed, and last viewed timestamps on the invoice detail page.",
      },
      {
        q: "Can I download invoices as PDF?",
        a: "Yes. On any invoice detail page, click the Download button. A PDF is generated with your business details, line items, and totals.",
      },
    ],
  },
  {
    code: "03",
    slug: "contracts",
    title: "contracts",
    tag: "legal",
    tagTone: "tertiary" as const,
    items: [
      {
        q: "How do I create a contract?",
        a: "Go to Contracts → New Contract. Choose a template or write from scratch, attach a client, and generate the PDF. You can then send it for signing.",
      },
      {
        q: "How do I connect DocuSign?",
        a: "Go to Settings → E-Signature Provider → Click \"Connect DocuSign\". You'll be redirected to DocuSign - sign in with your account and authorize PayShield. Once authorized, you'll be redirected back and your account will show as connected.",
      },
      {
        q: "How do I send a contract for signing?",
        a: "Once DocuSign is connected: open a contract that has a generated PDF → scroll to the Signing section → click \"Upload to DocuSign\". The contract PDF will be uploaded as a draft to your DocuSign account and DocuSign will open in a new tab. From there, you can add signers, review the document, and send it. Once your client has signed, come back to PayShield and click \"Mark as Signed\" to update the status.",
      },
      {
        q: "What does 'Mark as Signed' do?",
        a: "After your client signs the contract in DocuSign, click \"Mark as Signed\" on the contract detail page in PayShield. This updates the contract status to show it's been fully signed by all parties.",
      },
    ],
  },
  {
    code: "04",
    slug: "time_tracking",
    title: "time_tracking",
    tag: "tracker",
    tagTone: "primary" as const,
    items: [
      {
        q: "How do I track time?",
        a: "Use the timer widget on the Time page or click 'Start Timer' from the dashboard. Select a project, optionally add a description, and start. The timer runs until you stop it.",
      },
      {
        q: "Can I add time entries manually?",
        a: "Yes. On the Time page, use the manual entry form to log hours for a specific date and project.",
      },
    ],
  },
  {
    code: "05",
    slug: "reminders_escalation",
    title: "reminders_escalation",
    tag: "dunning",
    tagTone: "destructive" as const,
    items: [
      {
        q: "How do automatic reminders work?",
        a: "When an invoice becomes overdue, PayShield creates reminder stages: friendly, firm, final, late fee warning, and demand letter. You send each stage manually from the invoice detail page.",
      },
      {
        q: "What are late fees?",
        a: "Configure late fee settings (percentage or flat amount, grace period) in Settings. After a late fee warning is sent and the grace period expires, you can apply the fee manually or it's applied automatically by the daily cron job.",
      },
      {
        q: "What is a demand letter?",
        a: "A formal letter requesting payment, typically sent as a last resort before legal action. Pro users can generate demand letters from the invoice detail page.",
      },
    ],
  },
  {
    code: "06",
    slug: "settings",
    title: "settings",
    tag: "config",
    tagTone: "muted" as const,
    items: [
      {
        q: "How do I connect a signing provider?",
        a: "Go to Settings → E-Signature Provider. Click 'Connect DocuSign' or 'Connect Dropbox Sign' and follow the OAuth flow to authorize PayShield.",
      },
      {
        q: "How do I manage my subscription?",
        a: "Go to Settings → Subscription. Free users can upgrade to Pro. Pro users can manage their subscription through the Stripe billing portal.",
      },
    ],
  },
  {
    code: "07",
    slug: "keyboard_shortcuts",
    title: "keyboard_shortcuts",
    tag: "keys",
    tagTone: "muted" as const,
    items: [
      {
        q: "What keyboard shortcuts are available?",
        a: "⌘K / Ctrl+K - Open the command palette to search invoices, clients, contracts, projects, tasks, and expenses. More shortcuts coming soon.",
      },
    ],
  },
];

export default function HelpPage() {
  return (
    <div className="flex flex-col gap-8 p-6 md:p-8">
      <div className="fade-up space-y-3">
        <div className="flex w-fit items-center gap-2 rounded-full border border-border/60 bg-background/60 px-3 py-1 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground backdrop-blur-sm">
          <span className="relative flex size-1.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
            <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
          </span>
          //11 - help.center
        </div>
        <h1 className="text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-[1] tracking-[-0.03em]">
          Your <span className="text-primary">help center</span>
          <span className="text-muted-foreground">.</span>
        </h1>
        <p className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-muted-foreground">
          // faqs · troubleshooting · keyboard shortcuts
          <span className="caret ml-1 inline-block h-[1em] w-[6px] align-text-bottom bg-primary" />
        </p>
      </div>

      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
        {sections.map((section) => (
          <section
            key={section.code}
            id={section.slug}
            className="scroll-mt-6"
          >
          <TerminalCard>
            <WindowChrome
              title={`~/payshield/help/${section.slug}`}
              tag={section.tag}
              tagTone={section.tagTone}
            />
            <div className="flex flex-col gap-2 p-5">
              <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
                // [{section.code}] {section.title.replace(/_/g, " ")}
              </p>
              <ul className="flex flex-col gap-1.5">
                {section.items.map((item, i) => (
                  <li
                    key={i}
                    className="rounded-md border border-border/60 bg-background/30 p-3"
                  >
                    <details className="group">
                      <summary className="flex cursor-pointer items-start gap-3 font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-foreground/90 [&::-webkit-details-marker]:hidden">
                        <span className="mt-0.5 shrink-0 text-primary/70 transition-transform group-open:rotate-90">
                          ›
                        </span>
                        <span className="min-w-0 flex-1 normal-case tracking-normal">
                          {item.q}
                        </span>
                        <span className="shrink-0 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/50 transition-opacity group-open:opacity-0">
                          [+]
                        </span>
                      </summary>
                      <p className="ml-6 mt-2 border-l border-dashed border-border/60 pl-3 font-[family-name:var(--font-tech-mono)] text-[11px] leading-relaxed text-muted-foreground">
                        {item.a}
                      </p>
                    </details>
                  </li>
                ))}
              </ul>
            </div>
          </TerminalCard>
          </section>
        ))}

        <TerminalCard>
          <WindowChrome
            title="~/payshield/help/contact_support"
            tag="support"
            tagTone="primary"
          />
          <div className="flex flex-wrap items-center justify-between gap-3 p-5">
            <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
              // still_need_help · response_within_24h
            </p>
            <a
              href="mailto:support@payshield.app"
              className="group glow-primary inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary"
            >
              $ contact_support
              <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
                →
              </span>
            </a>
          </div>
        </TerminalCard>
      </div>
    </div>
  );
}
