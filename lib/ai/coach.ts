import "server-only";

import type { ProfileScore } from "@/lib/queries/profile-score";

/**
 * The AI Coach.
 *
 * Groq exposes an OpenAI-compatible chat endpoint, so this is a plain fetch —
 * no SDK, no extra dependency. Swapping provider means changing the two
 * constants below and nothing else.
 *
 * The key is read here, on the server, and never reaches the browser: the coach
 * is only ever called from a server action.
 */

const GROQ_ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_MODEL = "llama-3.3-70b-versatile";

export type CoachTurn = { role: "user" | "assistant"; content: string };

export type CoachContext = {
  displayName: string;
  age: number | null;
  position: string | null;
  level: string | null;
  preferredFoot: string | null;
  city: string | null;
  summary: string | null;
  stats: Array<{ label: string; value: number; source: string }>;
  score: ProfileScore | null;
};

export type CoachReply = {
  text: string;
  /** Where the answer came from, so the UI can say so. */
  source: "model" | "rules";
};

export function isCoachConfigured(): boolean {
  return Boolean(process.env.GROQ_API_KEY);
}

function buildSystemPrompt(context: CoachContext): string {
  const stats = context.stats.length
    ? context.stats
        .map((stat) => `${stat.label}: ${stat.value} (${stat.source})`)
        .join(", ")
    : "none recorded";

  const gaps = context.score
    ? context.score.components
        .filter((component) => component.earned < component.max)
        .map((component) => component.advice)
        .filter(Boolean)
        .join(" ")
    : "";

  return [
    "You are a grassroots football coach advising a young player on NextPlay, a platform where players build a verified profile and clubs discover them.",
    "",
    "Rules you must follow:",
    "- Be concrete and short. Two or three short paragraphs at most, or a tight list.",
    "- Talk about training, profile quality, and how to approach trials. You are not a doctor, physiotherapist or nutritionist: for injury, diet or medical questions, say so and tell them to speak to a qualified adult.",
    "- Never promise a trial, a scout's interest, or a professional career.",
    "- Many users are under 18. Never suggest sharing a home address, phone number, or meeting an adult alone.",
    "- Their stats are mostly self-reported. Do not treat them as verified fact.",
    "",
    "This player's record:",
    `Name: ${context.displayName}`,
    `Age: ${context.age ?? "unknown"}`,
    `Position: ${context.position ?? "unknown"}`,
    `Level: ${context.level ?? "unknown"}`,
    `Preferred foot: ${context.preferredFoot ?? "unknown"}`,
    `City: ${context.city ?? "unknown"}`,
    `Summary: ${context.summary ?? "not written"}`,
    `Season stats: ${stats}`,
    context.score
      ? `Profile score: ${context.score.total} of ${context.score.max}. Outstanding: ${gaps || "nothing"}`
      : "",
  ]
    .filter(Boolean)
    .join("\n");
}

/**
 * Deterministic fallback used when no model is configured.
 *
 * It is labelled as such in the UI. Inventing a chatty reply without a model
 * behind it would be worse than saying plainly that this is the checklist.
 */
function rulesReply(context: CoachContext): CoachReply {
  const outstanding =
    context.score?.components.filter(
      (component) => component.earned < component.max,
    ) ?? [];

  if (outstanding.length === 0) {
    return {
      source: "rules",
      text: "Your profile is complete, which is the part you control. Keep posting match footage — a recent clip is what gets a scout to stop scrolling.",
    };
  }

  const lines = outstanding
    .slice(0, 4)
    .map((component) => `• ${component.label}: ${component.advice}`);

  return {
    source: "rules",
    text: [
      "Here is what would move your profile furthest, in order:",
      "",
      ...lines,
      "",
      `That is ${outstanding.reduce((sum, component) => sum + (component.max - component.earned), 0)} points of profile score still on the table.`,
    ].join("\n"),
  };
}

export async function askCoach(
  history: CoachTurn[],
  context: CoachContext,
): Promise<CoachReply> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return rulesReply(context);

  try {
    const response = await fetch(GROQ_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL ?? DEFAULT_MODEL,
        temperature: 0.4,
        max_tokens: 600,
        messages: [
          { role: "system", content: buildSystemPrompt(context) },
          // Only the recent turns travel — the whole history would grow without
          // bound and add nothing after a few exchanges.
          ...history.slice(-12),
        ],
      }),
    });

    if (!response.ok) return rulesReply(context);

    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = payload.choices?.[0]?.message?.content?.trim();

    return text ? { text, source: "model" } : rulesReply(context);
  } catch {
    // Network trouble should degrade to the checklist, not to an error screen.
    return rulesReply(context);
  }
}
