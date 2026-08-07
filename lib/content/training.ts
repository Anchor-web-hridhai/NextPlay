import type { Tier } from "@/lib/pricing";

/**
 * Training content: techniques, drills and where to watch them done properly.
 *
 * On video links — every one of these points at a YouTube *search*, not a video
 * ID. Hard-coding IDs would mean inventing them, and an invented ID resolves to
 * whatever happens to sit at that address: a dead link at best, something
 * unrelated shown to a fourteen-year-old at worst. A search for the technique is
 * always valid, always relevant, and ages well as better coaching gets posted.
 */

export type Difficulty = "starter" | "developing" | "advanced";

export type Technique = {
  key: string;
  name: string;
  /** What it is and when it actually works in a game. */
  summary: string;
  /** The thing most players get wrong. */
  commonMistake: string;
  difficulty: Difficulty;
  /** Positions it matters most for. Empty means everyone. */
  forPositions: string[];
  /** Search terms used to build the video link. */
  videoQuery: string;
  tier: Tier;
};

export type DrillSet = {
  key: string;
  name: string;
  summary: string;
  /** Roughly how long a session takes. */
  minutes: number;
  steps: string[];
  tier: Tier;
};

export type SportContent = {
  sportSlug: string;
  label: string;
  techniques: Technique[];
  drills: DrillSet[];
  tips: { key: string; title: string; body: string; tier: Tier }[];
};

export function youtubeSearchUrl(query: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}

const FOOTBALL: SportContent = {
  sportSlug: "football",
  label: "Football",
  techniques: [
    {
      key: "cruyff",
      name: "Cruyff turn",
      summary:
        "Fake a pass or cross, then drag the ball behind your standing leg to spin away from a defender who has committed. Best when you are facing your own goal with pressure on your shoulder.",
      commonMistake:
        "Selling the fake with the arms but not the hips. If your body does not open as if to strike it, nobody buys it.",
      difficulty: "starter",
      forPositions: ["Winger", "Attacking Midfielder", "Striker"],
      videoQuery: "cruyff turn tutorial football technique",
      tier: "free",
    },
    {
      key: "first_touch",
      name: "Directional first touch",
      summary:
        "Taking the ball away from pressure with the first contact rather than stopping it dead. The single biggest separator between school and academy level.",
      commonMistake:
        "Checking the shoulder after the ball arrives instead of before. The touch is decided a second before it happens.",
      difficulty: "starter",
      forPositions: [],
      videoQuery: "directional first touch football drill",
      tier: "free",
    },
    {
      key: "inswinger",
      name: "Inswinging cross",
      summary:
        "Cross struck across the body so it bends toward goal, forcing keepers to decide early. The delivery that turns wide play into assists.",
      commonMistake:
        "Standing too close to the ball. You need the planted foot far enough away to swing through it.",
      difficulty: "developing",
      forPositions: ["Winger", "Full Back"],
      videoQuery: "how to strike an inswinging cross football",
      tier: "free",
    },
    {
      key: "elastico",
      name: "Elástico",
      summary:
        "Push the ball one way with the outside of the foot and snap it back with the inside in a single motion. Small space, high risk, and unanswerable when it lands.",
      commonMistake:
        "Trying it at full speed before the touch is reliable standing still.",
      difficulty: "advanced",
      forPositions: ["Winger", "Attacking Midfielder"],
      videoQuery: "elastico flip flap tutorial slow motion",
      tier: "basic",
    },
    {
      key: "body_shape",
      name: "Receiving on the half turn",
      summary:
        "Opening your hips before the ball arrives so you receive facing forward instead of facing your own goal. Buys a full second in midfield.",
      commonMistake:
        "Square shoulders to the passer. It looks safe and kills every forward pass you could have played.",
      difficulty: "developing",
      forPositions: ["Central Midfielder", "Defensive Midfielder"],
      videoQuery: "receiving on the half turn midfield body shape",
      tier: "free",
    },
    {
      key: "defending_1v1",
      name: "Defending one-v-one",
      summary:
        "Showing an attacker onto their weak side, staying side-on, and delaying rather than diving in. Almost never taught properly at grassroots.",
      commonMistake:
        "Reaching with the near foot. It plants your weight and you are beaten the moment they move.",
      difficulty: "developing",
      forPositions: ["Centre Back", "Full Back"],
      videoQuery: "defending 1v1 football technique jockeying",
      tier: "free",
    },
  ],
  drills: [
    {
      key: "wall_touch",
      name: "Wall work, both feet",
      summary:
        "The cheapest way to build a first touch. A wall, a ball, and nobody else needed.",
      minutes: 20,
      steps: [
        "Two-touch against the wall, right foot only, 3 minutes.",
        "Same on the left. It will feel wrong. That is the point.",
        "One-touch alternating feet, 5 minutes.",
        "Receive across your body and take the second touch forward, 5 minutes each side.",
      ],
      tier: "free",
    },
    {
      key: "cone_weave",
      name: "Close control gate work",
      summary:
        "Five cones, tight spacing, and a stopwatch. Measurable week on week.",
      minutes: 15,
      steps: [
        "Cones one metre apart. Weave through using inside of both feet.",
        "Repeat using only the outside of the foot.",
        "Time five clean runs. Write the number down.",
        "Repeat weekly and compare — this is the drill that shows progress fastest.",
      ],
      tier: "free",
    },
    {
      key: "finishing_reps",
      name: "Weak foot finishing block",
      summary:
        "The reps nobody wants to do, which is exactly why they separate players.",
      minutes: 30,
      steps: [
        "20 side-foot finishes from the penalty spot, weak foot only.",
        "20 first-time finishes from a rolled pass across the box.",
        "20 finishes after a directional first touch.",
        "Finish with 10 from your strong foot so you leave feeling good.",
      ],
      tier: "basic",
    },
  ],
  tips: [
    {
      key: "shoulder_check",
      title: "Check your shoulder before the ball comes",
      body: "Count how many times you look over your shoulder in a half. Most grassroots players manage two or three. Academy midfielders do it every few seconds, and it is the reason they always seem to have more time.",
      tier: "free",
    },
    {
      key: "film_yourself",
      title: "Film one full half, not highlights",
      body: "Highlights show you what you already know. A full half shows your positioning when the ball is nowhere near you, which is where most of the game is won.",
      tier: "free",
    },
    {
      key: "weak_foot",
      title: "Give the weak foot a month, not a session",
      body: "It takes about four weeks of daily contact before a weak foot stops feeling foreign. Most players quit in week one and conclude they cannot do it.",
      tier: "basic",
    },
  ],
};

const BASKETBALL: SportContent = {
  sportSlug: "basketball",
  label: "Basketball",
  techniques: [
    {
      key: "triple_threat",
      name: "Triple threat position",
      summary:
        "Catching with knees bent and the ball at hip height so shooting, driving and passing all stay available. Everything on offence starts here.",
      commonMistake:
        "Standing up straight after the catch. You lose the drive and the defender knows it.",
      difficulty: "starter",
      forPositions: [],
      videoQuery: "triple threat position basketball fundamentals",
      tier: "free",
    },
    {
      key: "jump_stop",
      name: "Jump stop and pivot",
      summary:
        "Landing on two feet simultaneously so either foot can pivot. Kills travelling calls and buys a beat to read the help defence.",
      commonMistake:
        "Landing one-two under pressure, which locks your pivot foot and removes half your options.",
      difficulty: "starter",
      forPositions: [],
      videoQuery: "jump stop pivot basketball footwork drill",
      tier: "free",
    },
    {
      key: "shot_mechanics",
      name: "Shot mechanics from the feet up",
      summary:
        "A repeatable jump shot is a chain: feet, hips, elbow, wrist. Break it anywhere and the miss pattern tells you where.",
      commonMistake:
        "Fixing the hands when the problem is the feet. If your misses drift left and right rather than short and long, look down, not up.",
      difficulty: "developing",
      forPositions: [],
      videoQuery: "basketball shooting form mechanics breakdown",
      tier: "free",
    },
    {
      key: "hesitation",
      name: "Hesitation dribble",
      summary:
        "A change of pace rather than direction — slow the hips, let the defender relax, then go. Beats quicker defenders without needing to be quicker.",
      commonMistake:
        "Hesitating with the ball but not the body. The defender reads your shoulders, not your dribble.",
      difficulty: "developing",
      forPositions: ["Point Guard", "Shooting Guard"],
      videoQuery: "hesitation dribble basketball move tutorial",
      tier: "free",
    },
    {
      key: "eurostep",
      name: "Euro step",
      summary:
        "Two long lateral steps after picking up the dribble, going around a help defender rather than through them. Legal, and still called travelling by half of grassroots referees.",
      commonMistake:
        "Picking the ball up too late. The step sequence starts before contact, not during it.",
      difficulty: "advanced",
      forPositions: ["Shooting Guard", "Small Forward"],
      videoQuery: "euro step basketball tutorial footwork",
      tier: "basic",
    },
    {
      key: "boxing_out",
      name: "Boxing out",
      summary:
        "Finding your man, making contact, then going for the ball. The least glamorous habit that most reliably gets a player minutes.",
      commonMistake:
        "Watching the flight of the shot instead of locating a body. The rebound is won before the ball comes off the rim.",
      difficulty: "starter",
      forPositions: ["Power Forward", "Centre"],
      videoQuery: "how to box out rebounding basketball",
      tier: "free",
    },
  ],
  drills: [
    {
      key: "form_shooting",
      name: "Form shooting ladder",
      summary:
        "One hand, close range, working outward only when the form holds.",
      minutes: 20,
      steps: [
        "One-hand form shots from directly under the rim, 25 makes.",
        "Step back to the block, two hands, 25 makes.",
        "Elbow, 25 makes. If form breaks, step back in.",
        "Free throw line, 25 makes, same routine every rep.",
      ],
      tier: "free",
    },
    {
      key: "mikan",
      name: "Mikan drill",
      summary:
        "The oldest big-man drill there is, and still the fastest way to build touch around the rim with both hands.",
      minutes: 10,
      steps: [
        "Right-hand layup off the left foot, catch it, cross under.",
        "Left-hand layup off the right foot. Continuous, no dribble.",
        "60 seconds, count makes.",
        "Repeat three times, aiming to beat the previous count.",
      ],
      tier: "free",
    },
    {
      key: "shooting_off_movement",
      name: "Shooting off movement",
      summary:
        "Catch-and-shoot reps that look like the shots you actually get in a game.",
      minutes: 30,
      steps: [
        "Curl off an imaginary screen, catch on the hop, 20 makes.",
        "Relocate along the arc after a pass out, 20 makes from three spots.",
        "Pull-up from one dribble right, then left, 15 each.",
        "Finish with 10 free throws while tired.",
      ],
      tier: "basic",
    },
  ],
  tips: [
    {
      key: "miss_pattern",
      title: "Read your misses",
      body: "Short and long means legs and rhythm. Left and right means alignment — feet, elbow or release. The pattern of a miss tells you more than the make ever will.",
      tier: "free",
    },
    {
      key: "shots_before_school",
      title: "Volume beats intensity for shooters",
      body: "Two hundred focused shots a day beats a thousand rushed ones twice a week. Shooting is a habit you are wiring, not a workout you are surviving.",
      tier: "free",
    },
    {
      key: "off_ball",
      title: "Most of your game happens without the ball",
      body: "You have the ball for maybe three minutes of a forty-minute game. Everything else is spacing, cutting and defending — and that is what a scout is watching when they look at you.",
      tier: "basic",
    },
  ],
};

export const SPORT_CONTENT: Record<string, SportContent> = {
  football: FOOTBALL,
  basketball: BASKETBALL,
};

export function contentFor(slug: string | null | undefined): SportContent {
  return SPORT_CONTENT[slug ?? "football"] ?? FOOTBALL;
}

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  starter: "Starter",
  developing: "Developing",
  advanced: "Advanced",
};
