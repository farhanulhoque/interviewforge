import { Check, CheckCircle2, Minus, Sparkles } from "lucide-react";
import { BillingButton, DeleteAccount, ExportButton } from "@/components/actions";
import { requireUserPage } from "@/lib/auth";
import { getEntitlements } from "@/lib/billing";
import { anthropicModel, getModes } from "@/lib/config";
import { SITE } from "@/lib/site";
import { getStore } from "@/lib/store";

export const metadata = { title: "Account" };

function Status({ on, name, children }: { on: boolean; name: string; children: React.ReactNode }) {
  return (
    <div className="status-row">
      <span className={`status-ic ${on ? "on" : "off"}`} aria-label={on ? "On" : "Off"}>
        {on ? <Check size={13} strokeWidth={3} /> : <Minus size={13} strokeWidth={3} />}
      </span>
      <dt>{name}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/** Account: plan and billing, your data, and a plain readout of which services are switched on. */
export default async function AccountPage({ searchParams }: { searchParams: Promise<{ upgraded?: string }> }) {
  const { upgraded } = await searchParams;
  const user = await requireUserPage();
  const store = await getStore();
  const [profile, existing] = await Promise.all([store.getProfile(user), store.countSessions(user.id)]);
  const ent = getEntitlements(profile, existing);
  const modes = getModes();
  const accounts = modes.storage === "supabase";
  // Operator information: always shown in development, and in production only when asked for.
  const showSetup = process.env.NODE_ENV !== "production" || process.env.SHOW_SETUP_STATUS === "1";

  return (
    <div className="page narrow">
      <header className="ph rise">
        <div>
          <span className="eyebrow plain">{accounts ? user.email : "Local mode"}</span>
          <h1 className="display">Account</h1>
        </div>
      </header>

      {upgraded && (
        <div className="banner good" role="status">
          <CheckCircle2 size={18} />
          <div>
            <strong>Thanks for upgrading.</strong> If your plan still shows Free, refresh in a few seconds: Stripe
            confirms the payment to us separately.
          </div>
        </div>
      )}

      <section className="card lg rise rise-1" aria-labelledby="plan">
        <div className="plan-card">
          <div className="stack" style={{ gap: 8 }}>
            <span className="lbl" id="plan">
              Plan
            </span>
            <div className="row">
              <span className="h2">{ent.plan === "pro" ? "Pro" : "Free"}</span>
              {ent.plan === "pro" && (
                <span className="tag accent">
                  <Sparkles size={11} /> Full access
                </span>
              )}
            </div>
            <p className="small muted">
              {!ent.billing_enabled
                ? "Billing is switched off, so everything is unlocked."
                : ent.plan === "pro"
                  ? `Unlimited sessions, every track, and progress tracking. ${ent.sessions_used} session${ent.sessions_used === 1 ? "" : "s"} so far.`
                  : `${Math.min(ent.sessions_used, ent.session_limit ?? 0)} of ${ent.session_limit} free sessions used. Behavioral track only.`}
            </p>
            {ent.billing_enabled && ent.session_limit !== null && (
              <div className="quota" style={{ maxWidth: 320 }}>
                <div className="quota-bar">
                  <i style={{ width: `${Math.min(100, (ent.sessions_used / ent.session_limit) * 100)}%` }} />
                </div>
              </div>
            )}
          </div>
          {ent.billing_enabled &&
            (ent.plan === "pro" ? (
              <BillingButton kind="portal">Manage subscription</BillingButton>
            ) : (
              <BillingButton kind="checkout">
                <Sparkles size={17} /> Upgrade to Pro · {SITE.proPrice}/mo
              </BillingButton>
            ))}
        </div>
        {ent.billing_enabled && ent.plan !== "pro" && (
          <>
            <hr className="divider" />
            <ul className="grid2 small" style={{ gap: 10 }}>
              {["Unlimited sessions", "Coding and system design tracks", "Progress tracking and weak-area targeting", "Redo list for weak answers"].map((f) => (
                <li key={f} className="row" style={{ gap: 8, flexWrap: "nowrap" }}>
                  <Check size={15} style={{ color: "var(--accent)", flexShrink: 0 }} /> {f}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <div className="section-head">
        <h2 className="h2">Your data</h2>
        <p>Your answers belong to you.</p>
      </div>
      <section className="card rise rise-2">
        <div className="between">
          <div>
            <div className="h3">Export</div>
            <p className="small muted">Every session, answer and piece of feedback, as one JSON file.</p>
          </div>
          <ExportButton />
        </div>
      </section>
      <section className="card danger-zone rise rise-2">
        <div className="stack">
          <div>
            <div className="h3">{accounts ? "Delete account" : "Delete local data"}</div>
            <p className="small muted">
              {accounts
                ? "Removes your account and everything in it, and cancels any subscription."
                : "Removes every session and answer stored on this machine."}
            </p>
          </div>
          <DeleteAccount accounts={accounts} />
        </div>
      </section>

      {showSetup && (
        <>
      <div className="section-head">
        <h2 className="h2">Setup status</h2>
        <p>Each service switches on when its keys are in .env.local.</p>
      </div>
      <section className="card rise rise-3">
        <dl className="status-list">
          <Status on={modes.ai === "anthropic"} name="AI coach">
            {modes.ai === "anthropic" ? (
              <>
                Claude, model <span className="mono">{anthropicModel()}</span>
              </>
            ) : (
              <>
                Demo coach. Set <span className="mono">ANTHROPIC_API_KEY</span> for real feedback.
              </>
            )}
          </Status>
          <Status on={accounts} name="Accounts">
            {accounts ? (
              "Supabase sign-in and cloud database"
            ) : (
              <>
                Local file <span className="mono">.data/db.json</span>. Set the Supabase variables for accounts.
              </>
            )}
          </Status>
          <Status on={modes.stt === "server"} name="Voice input">
            {modes.stt === "server" ? (
              "Server transcription (every browser)"
            ) : (
              <>
                Browser speech recognition (Chrome and Edge). Set <span className="mono">OPENAI_API_KEY</span> for every
                browser.
              </>
            )}
          </Status>
          <Status on={modes.billing} name="Billing">
            {modes.billing ? "Stripe" : "Off. Needs Supabase plus the Stripe variables."}
          </Status>
        </dl>
      </section>
        </>
      )}
    </div>
  );
}
