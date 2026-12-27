import type { TrackId } from "../types";
import { TRACKS } from "../coach/rubrics";
import type { RawEvaluation } from "../coach/scoring";
import type { EvaluationRequest, QuestionRequest } from "./prompts";

/**
 * The demo coach. Used when ANTHROPIC_API_KEY is not set, so the whole app can
 * be run and explored without paying for anything.
 *
 * It picks questions from a small bank and scores answers with simple text
 * heuristics (length, numbers, keywords). It is NOT a real evaluation and says
 * so in every verdict. Its only job is to produce correctly shaped data.
 */

const BANK: Record<TrackId, string[]> = {
  behavioral: [
    "Tell me about a time you disagreed with a technical decision your team had already made. What did you do?",
    "Describe a project where the requirements were unclear when you started. How did you figure out what to build?",
    "Tell me about the most significant mistake you have made at work. What happened afterwards?",
    "Tell me about a time you had to get people outside your team to change what they were doing, without having authority over them.",
    "Describe a time you had to choose between shipping on time and doing the work properly. What did you decide, and why?",
    "Imagine you join a team and find that a system you now own has no tests and frequent incidents. What do you do in your first month?",
    "Tell me about a time you received feedback you did not agree with.",
    "Describe a time you made something measurably better without being asked to.",
  ],
  coding: [
    "Given a stream of integers, I want to be able to ask for the median at any point. How would you approach that?",
    "You are given a list of meeting time intervals. Tell me the minimum number of rooms needed to hold them all.",
    "Given a string, find the length of the longest substring that has no repeated characters.",
    "Given a grid of land and water cells, count the islands. Talk me through your approach.",
    "I have a very large log file of user ids, one per line. Find the ten most frequent ids.",
    "Given a list of words and a prefix, return every word that starts with the prefix. This will be called very often.",
    "Given two sorted arrays, find the median of the two combined.",
    "Design a data structure that supports insert, delete and get-random-element, each in constant time.",
  ],
  system: [
    "Design a URL shortening service.",
    "Design the home timeline for a social network.",
    "Design a rate limiter that many services will share.",
    "Design a system that lets users upload photos and view them from anywhere in the world.",
    "Design a typeahead suggestion service for a search box.",
    "Design a notification system that sends push, email and SMS.",
    "Design a distributed job scheduler that runs tasks at a given time.",
    "Design a collaborative document editor where several people can type at once.",
  ],
};

const FOLLOWUPS: Record<TrackId, string[]> = {
  behavioral: [
    "What specifically did you do yourself, as opposed to the rest of the team?",
    "How did you know it had worked? What did you measure?",
    "If you were in the same situation today, what would you do differently?",
    "Who disagreed with you, and how did you handle that?",
  ],
  coding: [
    "What is the time and space complexity of that, and why?",
    "What happens to your approach if the input no longer fits in memory?",
    "Which edge cases would break it, and how would you test for them?",
    "Is there a simpler baseline, and what makes your approach better?",
  ],
  system: [
    "What is the bottleneck in that design at ten times the load?",
    "What happens when that component fails mid-request?",
    "Why that data store, and what did you give up by choosing it?",
    "What consistency guarantee does the user actually get?",
  ],
};

const SIGNALS: Record<TrackId, Record<string, RegExp>> = {
  behavioral: {
    structure: /\b(situation|context|task|goal|so i|first|then|after that|result|in the end|outcome)\b/gi,
    specificity: /\b(i (decided|built|wrote|proposed|led|ran|measured|talked|set up|designed|noticed))\b/gi,
    impact: /(\d+ ?%|\d+x|\$\d|\b\d{2,}\b|\b(reduced|increased|saved|improved|cut|grew)\b)/gi,
    judgment: /\b(learned|in hindsight|differently|mistake|tradeoff|trade-off|i should have|next time)\b/gi,
  },
  coding: {
    framing: /\b(assume|clarify|constraint|input|output|example|can the|what if|size|sorted)\b/gi,
    approach: /\b(brute force|naive|baseline|hash|heap|tree|trie|pointer|window|sort|dynamic|graph|bfs|dfs|binary search)\b/gi,
    rigor: /(o\([^)]+\)|\b(complexity|edge case|empty|duplicate|overflow|test|null|worst case)\b)/gi,
    communication: /\b(first|then|next|finally|so the plan|step|in summary|overall)\b/gi,
  },
  system: {
    requirements: /\b(requirement|functional|latency|availability|consistency|qps|users|per second|read-heavy|write-heavy|estimate)\b/gi,
    architecture: /\b(api|service|database|schema|table|load balancer|client|gateway|queue|storage|index)\b/gi,
    scaling: /\b(cache|shard|partition|replica|bottleneck|failure|failover|retry|backpressure|hot key|cdn)\b/gi,
    tradeoffs: /\b(tradeoff|trade-off|instead of|versus|because|at the cost|downside|alternatively|i chose)\b/gi,
  },
};

export async function generateQuestion(req: QuestionRequest): Promise<string> {
  const asked = new Set(req.avoid);
  const bank = BANK[req.track];
  const fresh = bank.filter((q) => !asked.has(q));
  const pool = fresh.length ? fresh : bank;
  return pool[Math.floor(Math.random() * pool.length)];
}

export async function evaluateAnswer(req: EvaluationRequest): Promise<RawEvaluation> {
  const words = req.answer.trim().split(/\s+/).filter(Boolean).length;
  // Length sets a ceiling: a two-line answer cannot score well on anything.
  const ceiling = words < 25 ? 1 : words < 60 ? 2 : words < 120 ? 3 : words < 200 ? 4 : 5;
  const track = TRACKS[req.track];

  const dimensions = track.dimensions.map((d) => {
    const hits = (req.answer.match(SIGNALS[req.track][d.id]) ?? []).length;
    const raw = hits === 0 ? 1 : hits === 1 ? 2 : hits <= 3 ? 3 : hits <= 5 ? 4 : 5;
    const score = Math.min(raw, ceiling);
    return {
      id: d.id,
      score,
      note: `Demo heuristic: found ${hits} signal${hits === 1 ? "" : "s"} for ${d.label.toLowerCase()} in a ${words}-word answer.`,
    };
  });

  const sorted = [...dimensions].sort((a, b) => a.score - b.score);
  const label = (id: string) => track.dimensions.find((d) => d.id === id)!;
  const weakest = sorted[0];
  const strongest = sorted[sorted.length - 1];

  const asked = new Set([req.question, ...req.thread.map((t) => t.question)]);
  const options = FOLLOWUPS[req.track].filter((q) => !asked.has(q));
  const followup = (options.length ? options : FOLLOWUPS[req.track])[req.thread.length % Math.max(options.length, 1)];

  return {
    dimensions,
    verdict: `Demo mode: this is a rough heuristic score, not a real evaluation. Add an Anthropic API key for real feedback.`,
    strengths:
      strongest.score >= 3
        ? [`Your strongest area here was ${label(strongest.id).label.toLowerCase()} (${strongest.score} out of 5).`]
        : [],
    gaps: sorted
      .filter((d) => d.score <= 3)
      .slice(0, 3)
      .map((d) => `${label(d.id).label}: ${label(d.id).measures}`),
    sharper: `A strong answer would reach the top anchor on ${label(weakest.id).label.toLowerCase()}: ${label(weakest.id).anchors[5]}`,
    followup,
  };
}
