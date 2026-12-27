import type { Feedback } from "./types";

/**
 * A worked example of a full write-up, shown on the landing page so visitors
 * can see exactly what they get. It is written to the same shape and length
 * the real coach produces, and is clearly labelled as an example in the UI.
 */
export const EXAMPLE_QUESTION =
  "Tell me about a time you pushed back on a deadline your manager had already committed to.";

export const EXAMPLE_FEEDBACK: Feedback = {
  overall: 5.6,
  verdict:
    "A credible story with good instincts, but a committee would read it as mid-level: the stakes are clear, the outcome is not.",
  dimensions: [
    {
      id: "structure",
      label: "Structure",
      score: 4,
      note: "Clear setup in two sentences and most of the time on what you did; the ending trails off after “we shipped it”.",
    },
    {
      id: "specificity",
      label: "Specificity",
      score: 3,
      note: "“I mapped the risk” is real, but which three services, and what did the risk map show your manager?",
    },
    {
      id: "impact",
      label: "Impact",
      score: 2,
      note: "No number anywhere: not the scope cut, not the incidents avoided, not what the new date cost the business.",
    },
    {
      id: "judgment",
      label: "Judgment",
      score: 4,
      note: "Good call to cut scope rather than the date, and you named what you'd do differently.",
    },
  ],
  strengths: [
    "You went to your manager with options, not just a problem (“cut scope or move the date”).",
    "You owned the miss in your original estimate instead of blaming the roadmap.",
  ],
  gaps: [
    "No measured outcome. Say what shipping on time with reduced scope actually achieved.",
    "Your own actions blur into “we” halfway through; the committee can't tell what you personally did.",
    "For Senior, the scope is one team's sprint. Show influence beyond your manager.",
  ],
  sharper:
    "“Two weeks before the Q3 date I found that the migration would break checkout, search and billing. I wrote a one-page risk map with three options and their cost, and took it to my manager and the PM the same day. We cut the reporting module and kept the date; I personally rewrote the cut-over plan and ran the dry runs. We shipped on time with zero Sev-1s, and the reporting module followed three weeks later. What I changed afterwards: I now build a risk map into every estimate above two weeks.”",
  followup: "You said you rewrote the cut-over plan. What was the riskiest step in it, and how did you de-risk it?",
};
