import { z } from "zod";

import { USER_ROLES } from "@/types/domain";

export const MIN_PASSWORD_LENGTH = 8;

/**
 * Username accounts still need an email address internally, because Supabase
 * Auth identifies password users by one. We synthesise it from the handle.
 *
 * `.invalid` is reserved by RFC 2606 and can never resolve, so no message can
 * ever be delivered to one of these addresses by accident — which is the point.
 * It also makes a username account obvious in the dashboard.
 */
export const USERNAME_EMAIL_DOMAIN = "users.nextplay.invalid";

export function emailForUsername(username: string): string {
  return `${username.toLowerCase()}@${USERNAME_EMAIL_DOMAIN}`;
}

export function isUsernameEmail(email: string | null | undefined): boolean {
  return Boolean(email?.toLowerCase().endsWith(`@${USERNAME_EMAIL_DOMAIN}`));
}

const email = z
  .string()
  .trim()
  .min(1, "Enter your email address.")
  .email("That does not look like an email address.")
  .transform((value) => value.toLowerCase());

/** Matches the `handle` check constraint on `profiles`. */
export const username = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Usernames are at least 3 characters.")
  .max(30, "Usernames are at most 30 characters.")
  .regex(
    /^[a-z0-9_]+$/,
    "Letters, numbers and underscores only — no spaces or dots.",
  );

const password = z
  .string()
  .min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters.`)
  .max(72, "Passwords are limited to 72 characters.");

/**
 * Sign-in accepts either an email address or a username in the same box.
 *
 * Which one it is gets decided by whether it contains an "@" — a username can
 * never contain one, so the test is unambiguous. Resolving a username to its
 * account needs no database lookup: the address is derived from the handle, so
 * there is no endpoint here that could be used to discover whether a given
 * username exists.
 */
export const signInSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, "Enter your email address or username."),
  // Deliberately not length-checked on sign-in: the rule may have changed since
  // the account was made, and the server is the thing that decides anyway.
  password: z.string().min(1, "Enter your password."),
});

const baseSignUp = {
  displayName: z
    .string()
    .trim()
    .min(2, "Enter your name.")
    .max(60, "That name is too long."),
  password,
  role: z.enum(USER_ROLES, {
    message: "Choose how you will use NextPlay.",
  }),
};

/** Signing up with an email address. A username may still be chosen. */
export const signUpWithEmailSchema = z.object({
  ...baseSignUp,
  method: z.literal("email"),
  email,
  username: username.optional().or(z.literal("")),
});

/** Signing up with a username only — no address is collected at all. */
export const signUpWithUsernameSchema = z.object({
  ...baseSignUp,
  method: z.literal("username"),
  username,
});

export const signUpSchema = z.discriminatedUnion("method", [
  signUpWithEmailSchema,
  signUpWithUsernameSchema,
]);

export const resetRequestSchema = z.object({ email });

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;

/** The password rule, reused by the reset form. */
export const passwordSchema = password;

/** Flattens a zod error into `{ fieldName: firstMessage }` for the form UI. */
export function fieldErrorsFrom(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !(key in result)) {
      result[key] = issue.message;
    }
  }
  return result;
}
