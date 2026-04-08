/**
 * Welcome email sequence templates.
 *
 * Each email targets a specific day offset from signup.
 * The cron job at /api/cron/welcome-drip sends the next unsent email
 * for users who signed up N days ago.
 */

export interface WelcomeEmail {
  dayOffset: number;
  subject: string;
  html: (displayName: string, appUrl: string) => string;
}

const btn = (href: string, label: string) =>
  `<a href="${href}" style="display:inline-block;padding:12px 24px;background:#6750A4;color:#fff;border-radius:8px;text-decoration:none;font-weight:600">${label}</a>`;

export const WELCOME_SEQUENCE: WelcomeEmail[] = [
  {
    dayOffset: 0,
    subject: "Welcome to PayShield - let's get you set up",
    html: (name, url) => `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#1C1B1F">
        <h1 style="font-size:24px">Welcome${name ? `, ${name}` : ""}!</h1>
        <p>Thanks for joining PayShield. We built this platform so freelancers like you can spend less time chasing payments and more time doing great work.</p>
        <p>Here are three things you can do right now:</p>
        <ol>
          <li><strong>Add a client</strong> - it takes 30 seconds</li>
          <li><strong>Create your first invoice</strong> - we auto-generate the number</li>
          <li><strong>Set up a contract</strong> - choose a template and customize</li>
        </ol>
        <p style="margin-top:24px">${btn(`${url}/clients/new`, "Add Your First Client")}</p>
        <p style="margin-top:32px;font-size:13px;color:#79747E">Questions? Reply to this email - we read every message.</p>
      </div>`,
  },
  {
    dayOffset: 2,
    subject: "Create your first invoice in under 2 minutes",
    html: (name, url) => `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#1C1B1F">
        <h1 style="font-size:24px">Ready to get paid${name ? `, ${name}` : ""}?</h1>
        <p>Most freelancers lose hours each month on invoicing. PayShield makes it fast:</p>
        <ul>
          <li>Auto-generated invoice numbers</li>
          <li>Line items with quantity and rate</li>
          <li>PDF generation and email delivery</li>
          <li>Automatic payment reminders when overdue</li>
        </ul>
        <p style="margin-top:24px">${btn(`${url}/invoices/new`, "Create an Invoice")}</p>
      </div>`,
  },
  {
    dayOffset: 5,
    subject: "Protect your work with a contract",
    html: (name, url) => `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#1C1B1F">
        <h1 style="font-size:24px">Don't start without a contract${name ? `, ${name}` : ""}</h1>
        <p>A good contract protects your time, your work, and your income. PayShield gives you:</p>
        <ul>
          <li>Professional templates (freelance, retainer, NDA, and more)</li>
          <li>Milestone tracking and payment schedules</li>
          <li>IP transfer and termination clauses</li>
          <li>Send to clients for review and e-signature</li>
        </ul>
        <p style="margin-top:24px">${btn(`${url}/contracts/new`, "Draft a Contract")}</p>
      </div>`,
  },
  {
    dayOffset: 10,
    subject: "Unlock the full PayShield toolkit",
    html: (name, url) => `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#1C1B1F">
        <h1 style="font-size:24px">You're building momentum${name ? `, ${name}` : ""}!</h1>
        <p>You've been using PayShield for over a week. Here's what Pro users get on top of the free plan:</p>
        <ul>
          <li><strong>Unlimited</strong> invoices, contracts, and projects</li>
          <li><strong>5-stage reminder escalation</strong> - from friendly nudge to formal demand</li>
          <li><strong>Proposal builder</strong> - auto-flows into contracts and projects</li>
          <li><strong>AI contract summaries</strong> - plain-language explanations</li>
          <li><strong>Clause library</strong> - reusable legal clauses</li>
          <li><strong>CSV and PDF export</strong> for tax time</li>
        </ul>
        <p style="margin-top:24px">${btn(`${url}/upgrade`, "See Pro Plans")}</p>
        <p style="margin-top:32px;font-size:13px;color:#79747E">Not ready to upgrade? No pressure - the free plan covers the essentials.</p>
      </div>`,
  },
];
