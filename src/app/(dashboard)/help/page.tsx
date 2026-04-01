import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { QuestionMarkCircleIcon } from "@heroicons/react/24/outline";

const sections = [
  {
    title: "Getting Started",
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
    title: "Invoicing",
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
    title: "Contracts",
    items: [
      {
        q: "How do I create a contract?",
        a: "Go to Contracts → New Contract. Choose a template or write from scratch, attach a client, and generate the PDF. You can then send it for signing.",
      },
      {
        q: "How do I connect DocuSign?",
        a: "Go to Settings → E-Signature Provider → Click \"Connect DocuSign\". You'll be redirected to DocuSign — sign in with your account and authorize PayShield. Once authorized, you'll be redirected back and your account will show as connected.",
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
    title: "Time Tracking",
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
    title: "Reminders & Escalation",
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
    title: "Settings",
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
    title: "Keyboard Shortcuts",
    items: [
      {
        q: "What keyboard shortcuts are available?",
        a: "⌘K / Ctrl+K — Open the command palette to search invoices, clients, contracts, projects, tasks, and expenses. More shortcuts coming soon.",
      },
    ],
  },
];

export default function HelpPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div className="flex items-center gap-3">
        <QuestionMarkCircleIcon className="size-6 text-primary" />
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Help Center</h1>
          <p className="text-sm text-muted-foreground">
            Frequently asked questions about PayShield
          </p>
        </div>
      </div>

      {sections.map((section) => (
        <section key={section.title}>
          <h2 className="text-lg font-semibold mb-3">{section.title}</h2>
          <Accordion defaultValue={[]} className="rounded-xl border bg-card">
            {section.items.map((item, i) => (
              <AccordionItem key={i} value={`${section.title}-${i}`}>
                <AccordionTrigger className="px-4 text-sm font-medium text-left">
                  {item.q}
                </AccordionTrigger>
                <AccordionContent className="px-4 text-sm text-muted-foreground">
                  {item.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>
      ))}

      <div className="rounded-xl border bg-card p-6 text-center">
        <p className="text-sm text-muted-foreground">
          Still need help?{" "}
          <a
            href="mailto:support@payshield.app"
            className="text-primary hover:underline font-medium"
          >
            Contact support
          </a>
        </p>
      </div>
    </div>
  );
}
