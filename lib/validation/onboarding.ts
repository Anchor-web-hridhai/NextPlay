import { z } from "zod";

/**
 * Onboarding asks for the least it can get away with.
 *
 * Players: sport, age, city, idol. Scouts and clubs: sports and city. Position,
 * level, foot, height and season stats are all optional columns, so they can be
 * filled in from the profile editor once the account exists — a half-built
 * profile is worth more than an abandoned signup.
 *
 * The client collects everything as strings; coercion happens here so the server
 * never trusts a number it did not parse itself.
 */

const uuid = z.string().uuid();

const city = z
  .string()
  .trim()
  .min(1, "Choose your city.")
  .max(60);

/**
 * State comes from the picker alongside the city rather than being typed, so
 * it is optional here only to stay tolerant of older clients.
 */
const region = z.string().trim().max(60).optional().default("");

/**
 * Age rather than a date of birth.
 *
 * The lower bound is 10 because this is a grassroots sports product and a
 * profile for a child younger than that should be a parent's decision made
 * somewhere other than a signup form.
 */
const age = z.coerce
  .number()
  .int("Enter your age in whole years.")
  .min(10, "You need to be at least 10 to have a profile.")
  .max(60, "That age does not look right.");

export const playerOnboardingSchema = z.object({
  role: z.literal("player"),
  city,
  region,
  age,
  sportId: uuid,
  idol: z.string().trim().max(80).optional().default(""),
  // Required by the server when age is under 18 — see completeOnboardingAction.
  guardianEmail: z
    .string()
    .trim()
    .email("Enter a valid email.")
    .optional()
    .or(z.literal("")),
});

export const scoutOnboardingSchema = z.object({
  role: z.literal("scout"),
  city,
  region,
  sportIds: z.array(uuid).min(1, "Choose at least one sport."),
});

export const organizationOnboardingSchema = z.object({
  role: z.literal("organization"),
  city,
  region,
  sportIds: z.array(uuid).min(1, "Choose at least one sport."),
});

export const onboardingSchema = z.discriminatedUnion("role", [
  playerOnboardingSchema,
  scoutOnboardingSchema,
  organizationOnboardingSchema,
]);

export type OnboardingInput = z.input<typeof onboardingSchema>;
export type PlayerOnboarding = z.infer<typeof playerOnboardingSchema>;

/** The age below which a guardian's email is required to finish onboarding. */
export const MINOR_AGE = 18;

/**
 * Turns a whole-number age into a date of birth.
 *
 * Age is what people can answer without thinking; date of birth is what the
 * rest of the system needs. `can_message` reads it to decide whether a
 * recipient is a minor, and `public_players` derives the displayed age from it,
 * so storing a bare integer would leave both of those with nothing to read and
 * would freeze a player's age at whatever they typed.
 *
 * The result lands on today's date in the birth year, which means someone who
 * is 17 and eleven months is treated as 17 for a further year. That error runs
 * toward keeping a young player inside the safeguarding rules rather than out
 * of them, which is the direction it should run.
 */
export function dateOfBirthFromAge(years: number, now = new Date()): string {
  const dob = new Date(
    Date.UTC(now.getUTCFullYear() - years, now.getUTCMonth(), now.getUTCDate()),
  );
  return dob.toISOString().slice(0, 10);
}
