import type { CompanyId, TrackId } from "../types";

/**
 * Company profiles calibrate the interviewer's style and bar.
 *
 * The Google profile is written from publicly described attributes of Google's
 * hiring process. It is a starting point: as you go through real loops, edit
 * the notes below with what you actually see. This file is the "company wedge"
 * and is meant to be improved by hand.
 *
 * To add a company: add an id to CompanyId in types.ts, add a profile here,
 * and add the id to the check constraint in supabase/schema.sql.
 */

export interface CompanyProfile {
  id: CompanyId;
  label: string;
  /** Shown under the option in the setup form. */
  blurb: string;
  /** General description of what this company's interviewers look for. */
  overview: string;
  /** Track-specific style notes for question writing and grading. */
  tracks: Record<TrackId, string>;
}

export const COMPANIES: Record<CompanyId, CompanyProfile> = {
  google: {
    id: "google",
    label: "Google",
    blurb: "Calibrated to Google's four hiring attributes.",
    overview:
      "Google interviewers assess four attributes: general cognitive ability (how the candidate structures and reasons through unfamiliar problems), role-related knowledge, leadership (including leading without formal authority), and Googleyness (comfort with ambiguity, bias to action, collaboration, intellectual humility, doing the right thing). Interviewers write structured feedback against a rubric, and a hiring committee that never met the candidate decides from that feedback, so evidence must be explicit in the answer rather than implied.",
    tracks: {
      behavioral:
        "Mix past-behaviour questions ('Tell me about a time...') with hypothetical and situational ones ('Imagine you are... what would you do?'), which Google uses to test how a candidate thinks. Probe for the candidate's own contribution versus the team's, how they handled ambiguity and disagreement, and whether they show humility about mistakes. Follow-ups should dig for evidence a committee could cite: what exactly did you do, how did you know it worked, what would you change.",
      coding:
        "Questions are algorithmic and deliberately under-specified so the candidate has to ask clarifying questions. Strong candidates state a brute-force baseline, reason to an optimal solution, give time and space complexity, and test their own solution against edge cases without being asked. Follow-ups typically change a constraint (much larger input, streaming input, limited memory) or ask for a proof of correctness.",
      system:
        "Questions are open-ended and at very large scale. Strong candidates drive the conversation: they scope requirements, estimate load with numbers, propose a design, then find its bottleneck themselves. Follow-ups push on a specific weak point: what happens when this component fails, how does this behave at ten times the load, why this consistency model.",
    },
  },
  generic: {
    id: "generic",
    label: "Big tech (general)",
    blurb: "A general top-tier tech company bar.",
    overview:
      "The interviewer works at a top-tier technology company and holds a high, consistent bar: clear thinking, real evidence, and scope appropriate to the level.",
    tracks: {
      behavioral:
        "Ask past-behaviour questions about ownership, conflict, failure, influence and impact. Probe for the candidate's own contribution and the measurable result.",
      coding:
        "Ask a realistic algorithmic problem. Look for clarifying questions, a reasoned approach, complexity analysis and edge cases.",
      system:
        "Ask an open-ended design problem. Look for requirements, a coherent architecture, bottlenecks and defended tradeoffs.",
    },
  },
};

export const COMPANY_LIST: CompanyProfile[] = [COMPANIES.google, COMPANIES.generic];
