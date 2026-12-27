import Link from "next/link";
import {
  ArrowRight,
  AudioLines,
  BarChart3,
  Building2,
  Check,
  CornerDownRight,
  Gauge,
  Layers,
  Lock,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Target,
} from "lucide-react";
import { TRACKS } from "@/lib/coach/rubrics";
import { EXAMPLE_FEEDBACK, EXAMPLE_QUESTION } from "@/lib/example";
import { SITE } from "@/lib/site";
import { Dial, Score } from "./Dial";
import { FeedbackView } from "./FeedbackView";

const DEMO_DIMS = [
  { label: "Structure", score: 4 },
  { label: "Specificity", score: 3 },
  { label: "Impact", score: 2 },
  { label: "Judgment", score: 4 },
];

const FEATURES = [
  {
    icon: AudioLines,
    title: "Answer out loud",
    body: "Talk like you would in the room. Your answer is transcribed, so you practise speaking, not writing essays.",
  },
  {
    icon: Gauge,
    title: "Scored against a written rubric",
    body: "Four dimensions per track, each anchored at 1, 3 and 5. The overall score is computed, so a 7 today means a 7 next month.",
  },
  {
    icon: CornerDownRight,
    title: "The follow-up they'd really ask",
    body: "Every answer ends with the probing question an interviewer would ask next, aimed at your weakest point. Then you answer it.",
  },
  {
    icon: Building2,
    title: "Calibrated to the company",
    body: "Practise against a general big-tech bar, or one built around Google's four publicly described hiring attributes.",
  },
  {
    icon: Layers,
    title: "The bar moves with the level",
    body: "New grad to staff. A feature-sized story can be strong for mid-level and weak for senior. The coach knows the difference.",
  },
  {
    icon: BarChart3,
    title: "Progress you can trust",
    body: "Score trend, per-dimension averages and a redo list. New questions are steered towards the areas holding you back.",
  },
];

const FAQ = [
  {
    q: "Is the feedback actually honest?",
    a: "That is the whole point. The coach scores only what you said, against written anchors, and is told to give low scores to short, vague or off-topic answers. It shows you what a strong answer to the same question looks like, rather than telling you to \"be more specific\".",
  },
  {
    q: "Which kinds of interviews can I practise?",
    a: "Behavioral, coding (talking through your approach, without writing code) and system design, at four levels from new grad to staff.",
  },
  {
    q: "Do I have to speak, or can I type?",
    a: "Either. Speaking is closer to the real thing, but you can type, edit a transcription, or mix the two in the same answer.",
  },
  {
    q: "What happens to my answers?",
    a: "They are stored in your account so you can review them and track progress, and sent to our AI providers to be evaluated. You can export or delete everything from your account page at any time. See the privacy policy for details.",
  },
  {
    q: "Can I cancel Pro?",
    a: "Yes, any time, from your account page. You keep Pro until the end of the period you've paid for.",
  },
];

/** The marketing page shown to signed-out visitors. */
export function Landing({ freeLimit }: { freeLimit: number }) {
  const anchors = TRACKS.behavioral.dimensions[2];
  return (
    <>
      <section className="hero">
        <div className="hero-inner">
          <div className="hero-copy rise">
            <span className="eyebrow">
              <span className="dot" /> Mock interview coach
            </span>
            <h1 className="hero-title">
              Practise out loud. <em>Hear the truth.</em>
            </h1>
            <p className="hero-sub">
              Answer real interview questions by voice and get rubric-based feedback that does not flatter you, plus
              the follow-up a real interviewer would ask next.
            </p>
            <div className="hero-cta">
              <Link href="/login?mode=signup" className="btn lg">
                Start practising free <ArrowRight size={18} />
              </Link>
              <a href="#how" className="btn ghost lg">
                See how it works
              </a>
            </div>
            <div className="hero-proof">
              <span>
                <Check size={15} /> {freeLimit} free sessions
              </span>
              <span>
                <Check size={15} /> No card needed
              </span>
              <span>
                <Check size={15} /> Behavioral, coding and system design
              </span>
            </div>
          </div>

          <div className="demo rise rise-2" aria-label="Example of a question, an answer and its feedback">
            <div className="stage demo-stage">
              <div className="stage-top">
                <div className="who">
                  <div className="who-avatar speaking">
                    <Target size={17} />
                  </div>
                  <div>
                    <div className="who-name">Interviewer</div>
                    <div className="who-role">Behavioral · Senior</div>
                  </div>
                </div>
                <span className="stage-chip">Example</span>
              </div>
              <p className="stage-q">
                Tell me about a time you had to push back on a deadline your manager had already committed to.
              </p>
            </div>
            <div className="demo-answer">
              “We had promised a migration by Q3. I mapped the risk, showed my manager the three services that would
              break, and we agreed to cut scope instead of the date…<span className="caret" />”
            </div>
            <div className="demo-fb">
              <div className="demo-fb-top">
                <Dial score={5.6} small />
                <div>
                  <div className="band" data-band="borderline">
                    <span className="dot" /> Borderline
                  </div>
                  <div className="small" style={{ marginTop: 4 }}>
                    Clear setup and good judgment, but no number shows the outcome mattered.
                  </div>
                </div>
              </div>
              <div className="demo-dims">
                {DEMO_DIMS.map((d) => (
                  <div key={d.label} className="demo-dim">
                    <span>{d.label}</span>
                    <div className="bar">
                      <i style={{ width: `${(d.score / 5) * 100}%` }} />
                    </div>
                    <b>{d.score}/5</b>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="band-alt" id="how">
        <div className="band-section">
          <div className="center-head">
            <span className="eyebrow">How it works</span>
            <h2 className="display">One question. Honest feedback. The next question.</h2>
          </div>
          <div className="steps">
            <div className="card lstep">
              <span className="lstep-num">1</span>
              <h3 className="h3">Pick your interview</h3>
              <p>Choose the track, your target level and role, and the company bar you want to be judged against.</p>
            </div>
            <div className="card lstep">
              <span className="lstep-num">2</span>
              <h3 className="h3">Answer out loud</h3>
              <p>Hit the mic and talk it through as you would in the room. Edit the transcript if you need to.</p>
            </div>
            <div className="card lstep">
              <span className="lstep-num">3</span>
              <h3 className="h3">Get the write-up</h3>
              <p>
                A score per rubric dimension, what worked, what was missing, a stronger version of your answer, and the
                follow-up to tackle next.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="band-section">
        <div className="center-head">
          <span className="eyebrow">A real write-up</span>
          <h2 className="display">
            This is what you get <em>after every answer.</em>
          </h2>
          <p className="lede">A worked example for a Senior behavioral question, in the exact format the coach uses.</p>
        </div>
        <div className="example-wrap">
          <div className="stage" style={{ padding: "22px 26px" }}>
            <span className="lbl" style={{ color: "var(--stage-muted)" }}>
              The question
            </span>
            <p className="stage-q" style={{ fontSize: 23, marginTop: 8 }}>
              {EXAMPLE_QUESTION}
            </p>
          </div>
          <FeedbackView feedback={EXAMPLE_FEEDBACK} />
          <div className="next-card" style={{ marginTop: 14 }}>
            <span className="lbl">The interviewer would ask next</span>
            <p className="next-q">“{EXAMPLE_FEEDBACK.followup}”</p>
          </div>
          <p className="example-note">Example written in the coach&apos;s format. Your feedback is generated for your own answer.</p>
        </div>
      </section>

      <section className="band-section" style={{ paddingTop: 0 }}>
        <div className="center-head">
          <span className="eyebrow">What you get</span>
          <h2 className="display">
            Built like a real interview loop, <em>not a chatbot.</em>
          </h2>
        </div>
        <div className="features">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <div key={title} className="card feature">
              <div className="feature-icon">
                <Icon size={20} />
              </div>
              <h3 className="h3">{title}</h3>
              <p>{body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="band-alt">
        <div className="band-section rubric-show">
          <div className="rubric-copy">
            <span className="eyebrow">Why the scores hold steady</span>
            <h2 className="display">Every point is earned against an anchor.</h2>
            <p className="lede">
              Asking an AI for a single score gets you a 6 one day and an 8 the next. InterviewForge scores four
              dimensions against written descriptions of a 1, a 3 and a 5, then computes the overall. That is what makes
              your progress chart mean something.
            </p>
            <ul>
              <li>
                <ShieldCheck size={18} /> Only what you said counts. No credit for what you probably meant.
              </li>
              <li>
                <ShieldCheck size={18} /> Each score comes with a one-line note pointing at your words.
              </li>
              <li>
                <ShieldCheck size={18} /> Your answer is treated as data, so it can't talk its way to a 10.
              </li>
            </ul>
          </div>
          <div className="card anchor-table">
            <div className="anchor-head">
              <div>
                <div className="lbl">Behavioral rubric</div>
                <div className="h3" style={{ marginTop: 4 }}>
                  {anchors.label}
                </div>
              </div>
              <span className="tag">1 of 4 dimensions</span>
            </div>
            {([5, 3, 1] as const).map((n) => (
              <div key={n} className="anchor-row">
                <Score value={n} of={5} />
                <span>{anchors.anchors[n]}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="band-section" id="pricing">
        <div className="center-head">
          <span className="eyebrow">Pricing</span>
          <h2 className="display">Start free. Upgrade when it's working.</h2>
        </div>
        <div className="pricing">
          <div className="card price">
            <div>
              <div className="h3">Free</div>
              <p className="muted small">Try the coach on real questions.</p>
            </div>
            <div className="price-amount">$0</div>
            <ul>
              <li>
                <Check size={16} /> {freeLimit} full interview sessions
              </li>
              <li>
                <Check size={16} /> Behavioral track
              </li>
              <li>
                <Check size={16} /> Rubric feedback and follow-ups
              </li>
              <li>
                <Check size={16} /> Voice answers
              </li>
            </ul>
            <Link href="/login?mode=signup" className="btn ghost block">
              Start free
            </Link>
          </div>
          <div className="card price pro">
            <div>
              <div className="row">
                <div className="h3">Pro</div>
                <span className="tag accent">
                  <Sparkles size={11} /> Full access
                </span>
              </div>
              <p className="muted small">For the weeks before your loop.</p>
            </div>
            <div className="price-amount">
              {SITE.proPrice} <small>/ month</small>
            </div>
            <ul>
              <li>
                <Check size={16} /> Unlimited sessions
              </li>
              <li>
                <Check size={16} /> Coding and system design tracks
              </li>
              <li>
                <Check size={16} /> Progress tracking and weak-area targeting
              </li>
              <li>
                <Check size={16} /> Redo list for questions you haven't nailed
              </li>
            </ul>
            <Link href="/login?mode=signup" className="btn block">
              Get Pro <ArrowRight size={16} />
            </Link>
          </div>
        </div>
        <p className="muted small" style={{ textAlign: "center", marginTop: 18 }}>
          <Lock size={13} style={{ display: "inline", verticalAlign: -2 }} /> Payments are handled by Stripe. Cancel any
          time.
        </p>
      </section>

      <section className="band-alt">
        <div className="band-section">
          <div className="center-head">
            <span className="eyebrow">Questions</span>
            <h2 className="display">Good to know</h2>
          </div>
          <div className="faq">
            {FAQ.map(({ q, a }) => (
              <details key={q}>
                <summary>
                  {q} <Plus size={18} />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="band-section" style={{ paddingBottom: 0 }} />
      <div className="cta-band">
        <div className="cta-inner">
          <RotateCcw size={26} style={{ color: "var(--accent)" }} />
          <h2 className="display">Your next interview is a rehearsal away.</h2>
          <p>Ten minutes, one question, and you'll know exactly what to fix.</p>
          <Link href="/login?mode=signup" className="btn lg">
            Start practising free <ArrowRight size={18} />
          </Link>
        </div>
      </div>
    </>
  );
}
