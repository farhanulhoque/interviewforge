import type { Level, TrackId } from "../types";

/**
 * Rubrics are the heart of the product.
 *
 * Every track has four dimensions. Each is scored 1-5 against written anchors,
 * and the 0-10 overall score is computed from them in scoring.ts. Scoring
 * against anchors (instead of asking the model for one number) is what makes
 * scores comparable from one week to the next, which the progress page needs.
 *
 * IMPORTANT: dimension ids are stored with every answer. Changing the wording
 * of an anchor is safe. Renaming or removing an id breaks the history of that
 * dimension, so add new ids rather than repurposing old ones.
 */

export interface Dimension {
  id: string;
  label: string;
  /** What this dimension measures, in one line. */
  measures: string;
  anchors: { 1: string; 3: string; 5: string };
}

export interface Track {
  id: TrackId;
  label: string;
  blurb: string;
  placeholder: string;
  dimensions: Dimension[];
}

export const TRACKS: Record<TrackId, Track> = {
  behavioral: {
    id: "behavioral",
    label: "Behavioral",
    blurb: "Leadership, conflict, impact. Real stories, told well.",
    placeholder: "Answer out loud or type. Think Situation, Task, Action, Result.",
    dimensions: [
      {
        id: "structure",
        label: "Structure",
        measures: "Whether the story is easy to follow: situation, task, action and result, in proportion.",
        anchors: {
          1: "Rambling or generic; no identifiable story, or the listener cannot tell what happened.",
          3: "A recognisable story, but lopsided: too much setup, thin on actions, or the result is tacked on.",
          5: "Tight arc. Brief context, clear stakes, most of the time spent on actions, and a definite ending.",
        },
      },
      {
        id: "specificity",
        label: "Specificity",
        measures: "Concrete, first-person detail about what the candidate personally did and why.",
        anchors: {
          1: "Hypothetical ('I would...') or all 'we'; no detail that could only come from having been there.",
          3: "A real example with some detail, but the candidate's own contribution and reasoning are blurry.",
          5: "Precise first-person actions, the decisions behind them, and the alternatives that were rejected.",
        },
      },
      {
        id: "impact",
        label: "Impact",
        measures: "A result that mattered, quantified where possible, and scaled to the level being interviewed for.",
        anchors: {
          1: "No outcome stated, or an outcome with no evidence that it mattered.",
          3: "An outcome is stated but vague ('it went well') or too small in scope for the target level.",
          5: "A measured result tied to the candidate's actions, with scope that fits the target level.",
        },
      },
      {
        id: "judgment",
        label: "Judgment",
        measures: "Ownership, self-awareness and what the candidate learned or would do differently.",
        anchors: {
          1: "Blames others or presents a flawless story; no reflection.",
          3: "Some ownership, but the lesson is a cliche or disconnected from the story.",
          5: "Owns the hard parts, names a real tradeoff or mistake, and draws a lesson they have since applied.",
        },
      },
    ],
  },
  coding: {
    id: "coding",
    label: "Coding (approach)",
    blurb: "Talk through how you would solve it, out loud. No code needed.",
    placeholder: "Talk through your approach: clarifying questions, plan, data structures, complexity, edge cases.",
    dimensions: [
      {
        id: "framing",
        label: "Problem framing",
        measures: "Clarifying the problem before solving it: inputs, outputs, constraints, a worked example.",
        anchors: {
          1: "Starts solving immediately; no questions, assumptions or example.",
          3: "States a few assumptions or one example, but leaves input size or important constraints unexplored.",
          5: "Pins down inputs, outputs and constraints, and walks a small example before choosing an approach.",
        },
      },
      {
        id: "approach",
        label: "Approach",
        measures: "Choice of algorithm and data structures, and the reasoning that led there.",
        anchors: {
          1: "No workable approach, or one named with no explanation of why it works.",
          3: "A workable approach, but jumps straight to it; no baseline or alternative considered.",
          5: "Starts from a baseline, explains why it falls short, and reasons to a well-chosen optimal approach.",
        },
      },
      {
        id: "rigor",
        label: "Rigor",
        measures: "Correctness: time and space complexity, edge cases, and how they would test it.",
        anchors: {
          1: "No complexity analysis and no edge cases.",
          3: "States complexity or a couple of edge cases, but one is wrong or the obvious ones are missed.",
          5: "Correct time and space complexity with justification, the important edge cases, and a test plan.",
        },
      },
      {
        id: "communication",
        label: "Communication",
        measures: "Whether an interviewer could follow the thinking and implement from the description.",
        anchors: {
          1: "Disorganised; the listener could not reconstruct the solution.",
          3: "Followable with effort; steps are out of order or key steps are implied rather than said.",
          5: "Clear, ordered, and signposted; states the plan first, then fills in each step.",
        },
      },
    ],
  },
  system: {
    id: "system",
    label: "System design",
    blurb: "Architect a system and defend your tradeoffs.",
    placeholder: "Talk through your design: requirements, scale, architecture, data model, bottlenecks, tradeoffs.",
    dimensions: [
      {
        id: "requirements",
        label: "Requirements",
        measures: "Scoping: functional and non-functional requirements and rough scale estimates.",
        anchors: {
          1: "Jumps into components with no scoping and no numbers.",
          3: "Lists features, but non-functional requirements or scale estimates are missing or hand-waved.",
          5: "Scopes features, states latency, availability and consistency targets, and estimates load.",
        },
      },
      {
        id: "architecture",
        label: "Architecture",
        measures: "A coherent high-level design: components, data model, APIs and how a request flows.",
        anchors: {
          1: "A list of technologies rather than a design; no request flow or data model.",
          3: "Sensible components, but the data model, APIs or request flow have real holes.",
          5: "Clear components and responsibilities, a data model that fits the access patterns, and a traced request.",
        },
      },
      {
        id: "scaling",
        label: "Scaling and reliability",
        measures: "Finding the bottlenecks and failure modes, and addressing them.",
        anchors: {
          1: "No discussion of bottlenecks or failure.",
          3: "Names generic scaling tools (cache, shard, queue) without tying them to this system's bottleneck.",
          5: "Identifies the actual bottleneck and failure modes for this system and addresses each specifically.",
        },
      },
      {
        id: "tradeoffs",
        label: "Tradeoffs",
        measures: "Decisions defended with reasons, including what was given up.",
        anchors: {
          1: "Choices asserted with no reasoning.",
          3: "Some reasoning, but only the upside of each choice; alternatives not weighed.",
          5: "Each major decision compared against an alternative, with the cost of the chosen option stated.",
        },
      },
    ],
  },
};

export const TRACK_LIST: Track[] = [TRACKS.behavioral, TRACKS.coding, TRACKS.system];

/** How the bar moves with level. Injected into both question and grading prompts. */
export const LEVEL_BAR: Record<Level, string> = {
  "New grad":
    "New grad bar: internships, school and personal projects are valid sources. Expect solid fundamentals and coachability; do not expect large scope or deep production experience.",
  "Mid-level":
    "Mid-level bar: expects independent ownership of features end to end, sound fundamentals, and impact at the scope of a feature or small project.",
  Senior:
    "Senior bar: expects ownership of ambiguous, multi-quarter work, influence across a team, sound judgment under tradeoffs, and measurable impact at team or product scope. Feature-sized stories score low on impact at this level.",
  Staff:
    "Staff bar: expects cross-team or org-level scope, setting technical direction, influence without authority, and impact measured at the level of the business. Team-sized stories score low on impact at this level.",
};

export function renderRubric(track: TrackId): string {
  return TRACKS[track].dimensions
    .map(
      (d) =>
        `- ${d.id} (${d.label}): ${d.measures}\n    1 = ${d.anchors[1]}\n    3 = ${d.anchors[3]}\n    5 = ${d.anchors[5]}`
    )
    .join("\n");
}
