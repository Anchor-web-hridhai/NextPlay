import type { Tier } from "@/lib/pricing";

/**
 * Injury prevention and recovery.
 *
 * A hard line runs through this file: everything here is general conditioning
 * and load guidance, the kind a coach gives. None of it diagnoses anything or
 * tells a player whether they are fit to play. That judgement belongs to a
 * doctor or physio who can actually look at the person, and every screen
 * rendering this content says so.
 *
 * Most users are under 18. Guidance that would be merely unhelpful for an adult
 * can be genuinely harmful for someone still growing, which is why the growth
 * section exists and why the red flags are listed first on the page.
 */

export type RecoveryTopic = {
  key: string;
  title: string;
  summary: string;
  points: string[];
  tier: Tier;
  /** Sports this is specific to. Empty means it applies to everyone. */
  sports: string[];
};

/**
 * Symptoms that mean stop and get seen, not stretch it out.
 *
 * Deliberately first on the page and never gated behind a plan.
 */
export const RED_FLAGS: readonly string[] = [
  "A pop or snap at the moment of injury",
  "Not being able to put weight through the leg",
  "A joint that gives way, locks, or will not straighten",
  "Swelling that appears within an hour",
  "Numbness, pins and needles, or a limb that changes colour",
  "Pain that wakes you at night",
  "Any head contact followed by confusion, headache, nausea or blurred vision",
] as const;

export const PREVENTION: readonly RecoveryTopic[] = [
  {
    key: "warmup",
    title: "Warm up like it counts",
    summary:
      "A proper warm-up cuts soft-tissue injuries substantially. Most grassroots warm-ups are a lap and some static stretching, which does close to nothing.",
    points: [
      "Raise the heart rate first — five minutes of easy running, not stretching.",
      "Then activate: glute bridges, lateral band walks, calf raises.",
      "Then mobilise through range: leg swings, hip openers, ankle rocks.",
      "Finish with two or three sprints building to near full speed. Going from cold to maximal in a game is how hamstrings go.",
      "Static stretching belongs after training, not before it.",
    ],
    tier: "free",
    sports: [],
  },
  {
    key: "load",
    title: "Watch how fast your load climbs",
    summary:
      "Most non-contact injuries are load injuries. It is rarely the amount of training that hurts you — it is how quickly it went up.",
    points: [
      "Big jumps in weekly minutes are the risk, not high minutes themselves.",
      "Pre-season and the week after a break are the two most common injury windows.",
      "Playing for a school side and a club side at once often doubles load without anyone tracking it.",
      "Count total weekly minutes across every team you play for. Most young players have never added them up.",
    ],
    tier: "free",
    sports: [],
  },
  {
    key: "growth",
    title: "If you are growing, expect it to hurt differently",
    summary:
      "During a growth spurt, bone lengthens before muscle catches up. Coordination drops and specific injuries become far more likely — none of it means you are getting worse.",
    points: [
      "Pain at the bony bump below the kneecap (Osgood-Schlatter) is common in jumping and kicking sports during growth.",
      "Heel pain in a growing athlete is usually the growth plate, not the Achilles.",
      "A player who suddenly looks clumsy has often just grown. Skill returns once the limbs are calibrated.",
      "Growth-plate pain needs load management, not pushing through. Tell a coach rather than hiding it.",
    ],
    tier: "free",
    sports: [],
  },
  {
    key: "sleep",
    title: "Sleep is the training you are not doing",
    summary:
      "For a teenage athlete, sleep does more for recovery and adaptation than any supplement, and getting under eight hours consistently is linked to markedly higher injury rates.",
    points: [
      "Aim for eight to ten hours. Teenagers genuinely need more than adults.",
      "Consistency of timing matters as much as total hours.",
      "The night before a match matters less than the week before it.",
      "Screens late push your body clock later, which is why the alarm feels brutal.",
    ],
    tier: "free",
    sports: [],
  },
  {
    key: "ankles",
    title: "Ankles: the injury that repeats",
    summary:
      "One ankle sprain is the biggest predictor of the next. Basketball's landing and cutting loads make this the single most common injury in the sport.",
    points: [
      "Single-leg balance work, eyes closed, 30 seconds each side daily.",
      "Land on two feet where you can, and land softly — noise means force.",
      "Rehabilitate a sprain fully rather than to the point where it stops hurting.",
      "Taping or a brace for the first season after a bad sprain is sensible, not soft.",
    ],
    tier: "free",
    sports: ["basketball"],
  },
  {
    key: "hamstrings",
    title: "Hamstrings: the football injury",
    summary:
      "Sprinting injuries dominate football, and the hamstring is where they land. Eccentric strength work has strong evidence behind it.",
    points: [
      "Nordic hamstring curls, twice a week, building slowly from very few reps.",
      "Include maximal-speed running in training — hamstrings tear when a muscle meets a speed it has not seen.",
      "Fatigue late in a half is when they go. Conditioning is injury prevention.",
      "A previous hamstring tear roughly doubles the chance of another. Do not shortcut the return.",
    ],
    tier: "free",
    sports: ["football"],
  },
  {
    key: "knees",
    title: "Knees and landing mechanics",
    summary:
      "Knee ligament injuries are the ones that cost seasons. Landing and cutting technique is trainable, and the programmes that teach it measurably reduce the rate.",
    points: [
      "Land with knees tracking over toes, never collapsing inward.",
      "Bend at the hips and knees on landing rather than staying stiff.",
      "Decelerate over more steps rather than stopping dead.",
      "This matters more for female athletes, who face several times the ACL risk in the same sports.",
    ],
    tier: "basic",
    sports: [],
  },
];

export const RECOVERY: readonly RecoveryTopic[] = [
  {
    key: "acute",
    title: "The first 48 hours",
    summary:
      "What you do immediately after an acute injury shapes how long you are out. The guidance has moved on from the RICE most coaches still quote.",
    points: [
      "Protect the area and avoid making it worse — that part has not changed.",
      "Elevate and use compression to manage swelling.",
      "Gentle movement early beats total rest for most soft-tissue injuries.",
      "Avoid anti-inflammatories in the first day or two where you can: the inflammation is part of healing.",
      "If any red flag applies, stop reading and get it looked at.",
    ],
    tier: "free",
    sports: [],
  },
  {
    key: "return",
    title: "Coming back without going straight out again",
    summary:
      "Most re-injuries happen because pain disappeared before capacity returned. Feeling fine and being ready are different things.",
    points: [
      "Progress by function, not by calendar: jog, then run, then change direction, then sprint, then contact.",
      "Do not move on until the current stage is genuinely comfortable.",
      "Compare sides — a leg that is noticeably weaker is not ready.",
      "Expect the head to lag the body. Trusting it again takes its own time.",
    ],
    tier: "free",
    sports: [],
  },
  {
    key: "between",
    title: "Between sessions",
    summary:
      "Unglamorous, free, and worth more than anything sold as recovery.",
    points: [
      "Eat something with protein and carbohydrate within an hour of finishing.",
      "Rehydrate to the colour of your urine, not to a number.",
      "Easy movement the day after a hard session beats lying still.",
      "One genuine rest day a week. Young athletes who train every day break, and it is usually in the season that mattered.",
    ],
    tier: "free",
    sports: [],
  },
  {
    key: "head",
    title: "Head injuries: the one with no grey area",
    summary:
      "Concussion is the injury where being wrong is unacceptable, so the rule is simple and absolute.",
    points: [
      "If in doubt, sit them out. Every governing body says the same thing.",
      "No returning the same day, regardless of how well they say they feel.",
      "A second impact before the first has healed can be catastrophic.",
      "Return through a supervised graded protocol, cleared by a medic — never by a coach or the player.",
    ],
    tier: "free",
    sports: [],
  },
  {
    key: "setback",
    title: "The part nobody trains for",
    summary:
      "A long injury is as much a psychological problem as a physical one, and pretending otherwise is why players come back flat.",
    points: [
      "Stay attached to the group. Isolation is what makes a long injury bleak.",
      "Set targets you can control — range of movement, a rep count — rather than a return date.",
      "Missing a season at sixteen ends nothing. Plenty of professionals lost a year at that age.",
      "If your mood is not lifting as the injury heals, tell someone. That is a normal part of this and worth support.",
    ],
    tier: "basic",
    sports: [],
  },
];

/** Shown on every screen that renders any of this. */
export const MEDICAL_DISCLAIMER =
  "This is general training guidance, not medical advice. It cannot diagnose an injury or tell you whether you are fit to play. If something hurts, see a doctor or physiotherapist — and if you are under 18, tell a parent or guardian first.";

export function topicsFor(
  topics: readonly RecoveryTopic[],
  sportSlug: string | null | undefined,
): RecoveryTopic[] {
  return topics.filter(
    (topic) =>
      topic.sports.length === 0 ||
      (sportSlug ? topic.sports.includes(sportSlug) : false),
  );
}
