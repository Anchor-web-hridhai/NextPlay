import type { Tier } from "@/lib/pricing";

/**
 * The pathway content.
 *
 * Written to be useful rather than motivational. A fifteen-year-old reading
 * this deserves the actual numbers and the actual mechanics, including the parts
 * that are uncomfortable — most people who want this will not get there, and
 * pretending otherwise is how young players make bad decisions about school.
 */

export type Stage = {
  key: string;
  /** Rough age band this applies to. */
  ages: string;
  title: string;
  summary: string;
  focus: string[];
  tier: Tier;
};

export const PATHWAY: readonly Stage[] = [
  {
    key: "foundation",
    ages: "10–13",
    title: "Foundation",
    summary:
      "Nothing is decided here, and anyone telling you otherwise is selling something. The job is touch, coordination and still enjoying it in three years.",
    focus: [
      "Volume of contact with the ball beats structured coaching at this age.",
      "Play more than one sport. Early specialisation raises injury rates and does not raise the odds of going pro.",
      "Being the best in your team means little — the age gap inside a school year distorts everything.",
      "If you are small for your age now, that is not information about your ceiling.",
    ],
    tier: "premium",
  },
  {
    key: "development",
    ages: "14–16",
    title: "Development",
    summary:
      "The stage where academies start looking seriously, and where the gap between wanting it and training like it becomes visible.",
    focus: [
      "Get into the highest standard of regular competition you can reach, even as a squad player.",
      "One clear strength that makes you worth selecting beats being adequate everywhere.",
      "Start recording matches. A body of footage is the single most useful thing you can own at 16.",
      "Physical development diverges wildly here. Late developers get overlooked and then catch up — that is normal, not failure.",
    ],
    tier: "premium",
  },
  {
    key: "selection",
    ages: "16–18",
    title: "Selection",
    summary:
      "The narrowest part of the funnel. Most players who will be released are released in this window.",
    focus: [
      "Trials become the main route in. Apply widely and travel for the ones worth travelling for.",
      "Keep education running in parallel. The overwhelming majority of academy players do not get a professional contract, and the ones who cope best have something else in place.",
      "Being released is not the end — plenty of professionals were let go at this age and got in another way.",
      "Understand the contract terms before signing anything. Take an adult who is not the club.",
    ],
    tier: "premium",
  },
  {
    key: "senior",
    ages: "18+",
    title: "Senior football",
    summary:
      "The transition that ends more careers than any trial does: from age-group football to men's or women's senior competition.",
    focus: [
      "Playing senior minutes at a lower level beats sitting on a higher-level bench.",
      "Physical robustness starts to matter as much as technique.",
      "Semi-professional and lower-league routes are real routes, not consolation.",
      "Keep the footage current. What you did at 16 stops being relevant.",
    ],
    tier: "premium",
  },
];

export type NoticeItem = {
  key: string;
  title: string;
  body: string;
  tier: Tier;
};

export const GET_NOTICED: readonly NoticeItem[] = [
  {
    key: "footage",
    title: "Send a full half, not a highlight reel",
    body: "Scouts distrust highlight reels because they hide everything. Fifteen minutes of unedited footage tells them about your positioning, your reaction to losing the ball, and whether you keep working at 0-2 down. Attach the reel as well if you like, but the full passage is what gets watched twice.",
    tier: "premium",
  },
  {
    key: "one_thing",
    title: "Be known for one thing",
    body: "Scouts remember players in a single phrase — the left back who defends one-v-one, the guard who never turns it over. A player who is a solid seven at everything is harder to remember than one who is exceptional at something and average elsewhere. Decide what your phrase is, then make the footage prove it.",
    tier: "premium",
  },
  {
    key: "honest_stats",
    title: "Keep your numbers honest",
    body: "Inflated stats are the fastest way to lose a scout permanently, because they check. A verified 8 goals is worth more than a claimed 30, and the self-reported tag on this profile is there so an honest number still counts for something.",
    tier: "premium",
  },
  {
    key: "off_ball",
    title: "They are watching you when you do not have the ball",
    body: "Most of a scout's assessment happens while play is somewhere else: your starting position, whether you scan, whether you track back when it is inconvenient. This is the part players never practise and scouts always notice.",
    tier: "premium",
  },
  {
    key: "attitude",
    title: "The bit that gets written down",
    body: "Scouting notes routinely include how a player reacts to a bad decision, to being substituted, to a teammate's mistake. Coaches ask about it before they ask about your finishing. It is genuinely a selection criterion, not a cliché.",
    tier: "premium",
  },
  {
    key: "respond",
    title: "Reply quickly, and bring an adult",
    body: "If a scout makes contact, respond within a day — interest cools. If you are under 18, every conversation should involve a parent or guardian, and any club worth joining will expect that rather than resent it.",
    tier: "premium",
  },
];

/** Shown to under-18s on the scout-contact section. */
export const MINOR_CONTACT_NOTICE =
  "You are under 18, so tell a parent or guardian before you message a scout, and keep them in the conversation. A legitimate scout will always be comfortable with that. Never share your home address, your school, or your daily routine, and never agree to meet alone.";
