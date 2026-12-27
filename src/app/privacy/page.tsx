import Link from "next/link";
import { SITE } from "@/lib/site";

export const metadata = { title: "Privacy policy" };

const UPDATED = "November 29, 2026";

/** Privacy policy. Review with your own advisor before launch; see docs/STATUS.md. */
export default function PrivacyPage() {
  const contact = SITE.supportEmail ? (
    <a href={`mailto:${SITE.supportEmail}`}>{SITE.supportEmail}</a>
  ) : (
    "the support address listed on this site"
  );
  return (
    <div className="page narrow">
      <header className="ph">
        <div>
          <span className="eyebrow plain">Last updated {UPDATED}</span>
          <h1 className="display">Privacy policy</h1>
          <p className="lede">The short version: we store your interview answers so you can practise and track progress, we send them to AI providers to be evaluated, we never sell them, and you can export or delete them at any time.</p>
        </div>
      </header>
      <article className="prose">
        <h2>What we collect</h2>
        <ul>
          <li><strong>Account details:</strong> your email address and, if you sign in with Google, the basic profile Google shares.</li>
          <li><strong>Your practice:</strong> the interview settings you choose, the questions you are asked, your answers (typed or transcribed), and the feedback and scores generated for them.</li>
          <li><strong>Voice recordings:</strong> if you answer by voice, the recording is sent for transcription and then discarded. We keep only the text.</li>
          <li><strong>Billing:</strong> if you subscribe, Stripe processes your payment. We receive a customer reference and your subscription status, never your card details.</li>
          <li><strong>Technical data:</strong> standard server logs (such as IP address and browser type) used to keep the service secure and working.</li>
        </ul>

        <h2>How we use it</h2>
        <ul>
          <li>To run the service: generate questions, evaluate your answers, and show your history and progress.</li>
          <li>To manage your account and subscription, and to send essential emails such as sign-in links and password resets.</li>
          <li>To prevent abuse, including rate limits on how often the AI can be called.</li>
        </ul>
        <p>We do not sell your data, use it for advertising, or share it with anyone except the service providers below.</p>

        <h2>Service providers</h2>
        <ul>
          <li><strong>Anthropic</strong> evaluates your answers and writes questions and feedback.</li>
          <li><strong>OpenAI</strong> transcribes voice answers, when server transcription is enabled.</li>
          <li><strong>Supabase</strong> hosts the database and sign-in.</li>
          <li><strong>Stripe</strong> processes payments.</li>
          <li>Our hosting provider runs the application servers.</li>
        </ul>
        <p>Each provider processes data only to provide its service to us, under its own terms and privacy commitments.</p>

        <h2>Keeping and deleting your data</h2>
        <p>
          Your data is kept for as long as you have an account. You can delete individual sessions from the History page,
          download everything from the <Link href="/account">Account page</Link>, or delete your account there, which
          permanently removes your profile, sessions, answers and feedback and cancels any subscription.
        </p>

        <h2>Security</h2>
        <p>
          Data is sent over encrypted connections. Database rules ensure each account can only read its own rows, and the
          keys for our AI and payment providers never reach your browser.
        </p>

        <h2>Your rights</h2>
        <p>
          Depending on where you live, you may have rights to access, correct, export or delete your data, or to object to
          how it is used. Most of these you can do yourself from the Account page; for anything else, contact {contact}.
        </p>

        <h2>Changes</h2>
        <p>If we change this policy in a way that matters, we will update the date above and, for significant changes, tell you by email.</p>
      </article>
    </div>
  );
}
