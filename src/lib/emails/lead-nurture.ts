/**
 * Lead nurture email sequence.
 *
 * Sent to leads (anonymous email captures from free tools and the landing
 * page) on a day-offset from capture to push them toward a free signup.
 *
 * 1. Founder story — why PayShield exists (day 1)
 * 2. Horror story — a real late-payment scenario (day 3)
 * 3. Escalation engine sneak peek — what's already shipped (day 6)
 */

export interface NurtureEmail {
  /** Index used for the nurture_email_sent column (0-based). */
  index: number;
  dayOffset: number;
  subject: string;
  html: (appUrl: string) => string;
}

const btn = (href: string, label: string) =>
  `<a href="${href}" style="display:inline-block;padding:12px 24px;background:#6750A4;color:#fff;border-radius:8px;text-decoration:none;font-weight:600">${label}</a>`;

export const NURTURE_SEQUENCE: NurtureEmail[] = [
  {
    index: 0,
    dayOffset: 1,
    subject: "Why I built PayShield (a freelancer's confession)",
    html: (appUrl) => `
      <div style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;color:#1C1B1F">
        <h1 style="font-size:22px;margin-bottom:8px">I lost €4,200 to a late-paying client.</h1>
        <p>It took 11 months, 37 follow-up emails, and a lawyer I couldn't afford. And when the money finally came through, the relationship was destroyed anyway.</p>
        <p>I'm a freelance developer based in Spain. I've been independent for years, and the hardest part has never been the work — it's getting paid for it.</p>
        <p>That experience was the catalyst for PayShield. I wanted a tool that:</p>
        <ul>
          <li>Makes contracts and invoices dead simple to create</li>
          <li>Sends payment reminders <em>before</em> you have to</li>
          <li>Escalates automatically if a client goes silent</li>
          <li>Generates demand letters when nothing else works</li>
        </ul>
        <p>Not an accounting tool. Not a bank. A <strong>payment protection layer</strong> for people who work for themselves.</p>
        <p>You dropped your email, and I'm genuinely grateful. I'll share more about what PayShield can do over the next few days — and you can always skip ahead and start free at <a href="${appUrl}/login?intent=signup" style="color:#6750A4">${appUrl}/login</a>.</p>
        <p style="margin-top:24px;font-size:13px;color:#79747E">- Damian, founder of PayShield<br/>Hit reply if you want to share your own late-payment story — I read every one.</p>
      </div>`,
  },
  {
    index: 1,
    dayOffset: 3,
    subject: "The €12,000 invoice that almost sank a studio",
    html: (appUrl) => `
      <div style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;color:#1C1B1F">
        <h1 style="font-size:22px;margin-bottom:8px">A design studio. A big client. A 90-day silence.</h1>
        <p>A two-person design studio in Berlin delivered a full rebrand — logo, guidelines, website templates — and sent a €12,000 invoice. The client said "looks great, we'll process it next week."</p>
        <p>Next week became next month. Then the client stopped replying to emails. Then the phone number went to voicemail.</p>
        <p><strong>Three months later</strong>, the studio was dipping into personal savings to cover rent. They had no contract with a late-fee clause. No escalation process. No paper trail beyond a few Slack messages.</p>
        <p>Here's what could have been different:</p>
        <ul>
          <li><strong>A contract with payment terms and late-fee clauses</strong> — enforceable and clear</li>
          <li><strong>Automatic reminders</strong> at 7, 14, and 30 days overdue</li>
          <li><strong>A formal demand letter</strong> generated in one click after 60 days</li>
          <li><strong>Late fees applied automatically</strong> — incentivizing on-time payment</li>
        </ul>
        <p>This is exactly what PayShield does. Every tool is built around one goal: <strong>you do the work, you get paid for it.</strong></p>
        <p style="margin-top:24px">${btn(`${appUrl}/tools/late-fee-calculator`, "Try the Late-Fee Calculator")}</p>
        <p style="margin-top:16px;font-size:13px;color:#79747E">Free to use, no signup required. See what you could recover on an overdue invoice.</p>
      </div>`,
  },
  {
    index: 2,
    dayOffset: 6,
    subject: "Sneak peek: how PayShield's escalation engine works",
    html: (appUrl) => `
      <div style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;color:#1C1B1F">
        <h1 style="font-size:22px;margin-bottom:8px">What happens when a client doesn't pay?</h1>
        <p>Most freelancers do one of two things: send another "friendly reminder" or give up entirely. PayShield gives you a middle ground — a structured, professional escalation path.</p>
        <p>Here's how the 5-stage reminder engine works:</p>
        <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:14px">
          <tr style="border-bottom:1px solid #E7E0EC">
            <td style="padding:8px 0;font-weight:600">Stage 1</td>
            <td style="padding:8px 0">Friendly reminder (3 days overdue)</td>
          </tr>
          <tr style="border-bottom:1px solid #E7E0EC">
            <td style="padding:8px 0;font-weight:600">Stage 2</td>
            <td style="padding:8px 0">Firm follow-up (7 days)</td>
          </tr>
          <tr style="border-bottom:1px solid #E7E0EC">
            <td style="padding:8px 0;font-weight:600">Stage 3</td>
            <td style="padding:8px 0">Late-fee warning (14 days)</td>
          </tr>
          <tr style="border-bottom:1px solid #E7E0EC">
            <td style="padding:8px 0;font-weight:600">Stage 4</td>
            <td style="padding:8px 0">Final notice (30 days)</td>
          </tr>
          <tr>
            <td style="padding:8px 0;font-weight:600">Stage 5</td>
            <td style="padding:8px 0">Formal demand letter (60 days)</td>
          </tr>
        </table>
        <p>Each stage is automatic — you set it up once and PayShield handles the rest. Late fees are calculated and applied based on your contract terms. If it reaches stage 5, you get a formal demand letter ready to send or hand to a lawyer.</p>
        <p>No awkward conversations. No chasing. Just a professional process that protects your income.</p>
        <p style="margin-top:24px">${btn(`${appUrl}/tools/demand-letter-generator`, "Try the Demand Letter Generator")}</p>
        <p style="margin-top:16px;font-size:13px;color:#79747E">Free tool — generate a demand letter in under a minute. The 5-stage chase is already live on Pro accounts.</p>
      </div>`,
  },
];
