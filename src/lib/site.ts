/**
 * Public, non-secret site settings. Safe to import from client components.
 * Set NEXT_PUBLIC_SUPPORT_EMAIL before launch: it appears on the privacy and
 * terms pages and in error messages that point people at support.
 */
export const SITE = {
  name: "InterviewForge",
  tagline: "Mock interviews that don't flatter you.",
  description:
    "Answer real interview questions out loud and get blunt, rubric-based feedback plus the follow-up a real interviewer would ask next.",
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "",
  /** Shown on the pricing section. Keep it in step with the Stripe price. */
  proPrice: process.env.NEXT_PUBLIC_PRO_PRICE || "$12",
};

/** Score bands, used for colour and the one-word label next to a score. */
export type Band = "strong" | "solid" | "borderline" | "low";

export function bandOf(overall: number): Band {
  if (overall >= 8) return "strong";
  if (overall >= 6) return "solid";
  if (overall >= 4) return "borderline";
  return "low";
}

/** Same bands for a single 1-5 rubric dimension. */
export function dimBand(score: number): Band {
  if (score >= 5) return "strong";
  if (score >= 4) return "solid";
  if (score >= 3) return "borderline";
  return "low";
}

export const BAND_LABEL: Record<Band, string> = {
  strong: "Strong hire signal",
  solid: "Solid",
  borderline: "Borderline",
  low: "Not there yet",
};
