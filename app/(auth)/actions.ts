"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { DEFAULT_SIGNED_IN_ROUTE } from "@/lib/constants";
import { safeNextPath } from "@/lib/safe-redirect";
import { getSiteUrl } from "@/lib/site-url";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import {
  emailForUsername,
  fieldErrorsFrom,
  passwordSchema,
  resetRequestSchema,
  signInSchema,
  signUpSchema,
} from "@/lib/validation/auth";

export type AuthActionState = {
  /** Form-level failure, announced to assistive tech. */
  error?: string;
  /** Keyed by form field name. */
  fieldErrors?: Record<string, string>;
  /** Success message shown in place of a redirect (e.g. "check your email"). */
  notice?: string;
};

const NOT_CONFIGURED: AuthActionState = {
  error:
    "This deployment has no Supabase project attached, so accounts cannot be created yet.",
};

export async function signInAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) return NOT_CONFIGURED;

  const parsed = signInSchema.safeParse({
    identifier: formData.get("identifier"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { fieldErrors: fieldErrorsFrom(parsed.error) };
  }

  const { identifier, password } = parsed.data;

  // An identifier without an "@" is a username, and a username maps to exactly
  // one synthetic address — so this needs no lookup and cannot be used to probe
  // which usernames exist.
  const email = identifier.includes("@")
    ? identifier.toLowerCase()
    : emailForUsername(identifier);

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    // Deliberately one message for both "no such account" and "wrong password",
    // so the form cannot be used to test which addresses are registered.
    return { error: "That email and password combination is not recognised." };
  }

  revalidatePath("/", "layout");
  redirect(safeNextPath(formData.get("next")?.toString()));
}

export async function signUpAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) return NOT_CONFIGURED;

  const method =
    formData.get("method")?.toString() === "username" ? "username" : "email";

  const parsed = signUpSchema.safeParse(
    method === "username"
      ? {
          method,
          displayName: formData.get("displayName"),
          username: formData.get("username"),
          password: formData.get("password"),
          role: formData.get("role"),
        }
      : {
          method,
          displayName: formData.get("displayName"),
          email: formData.get("email"),
          username: formData.get("username") ?? "",
          password: formData.get("password"),
          role: formData.get("role"),
        },
  );

  if (!parsed.success) {
    return { fieldErrors: fieldErrorsFrom(parsed.error) };
  }

  const data_ = parsed.data;
  const { displayName, password, role } = data_;
  const handle = data_.username ? data_.username.toLowerCase() : null;
  const supabase = await createClient();

  // Username accounts get a synthesised address that can never receive mail, so
  // there is nothing to confirm and nowhere to send a reset link.
  const email =
    data_.method === "username" ? emailForUsername(data_.username) : data_.email;

  if (handle) {
    // Checked here so the form can say "that one is taken" rather than silently
    // handing out a numbered variant. The trigger still falls back if the name
    // is claimed between this check and the insert.
    const { data: available } = await supabase.rpc("handle_available", {
      candidate: handle,
    });
    if (available === false) {
      return { fieldErrors: { username: "That username is taken." } };
    }
  }

  const siteUrl = await getSiteUrl();

  // Role, name and handle ride along in user metadata because the profile row
  // is created by the `handle_new_user()` trigger — at this point the account
  // is not confirmed, so the user cannot insert anything themselves.
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        role,
        display_name: displayName,
        ...(handle ? { handle } : {}),
      },
      emailRedirectTo: `${siteUrl}/auth/confirm?next=/onboarding`,
    },
  });

  if (error) {
    return { error: error.message };
  }

  // A session here means email confirmation is switched off for the project.
  // Either way the destination is onboarding, which sends anyone who has
  // already finished it on to the feed.
  if (data.session) {
    revalidatePath("/", "layout");
    redirect("/onboarding");
  }

  // No session, but the account may still be usable: the project auto-confirms
  // new rows (see the auto_confirm_email trigger), in which case signing in
  // straight away works and the person never sees a "check your email" screen
  // they cannot act on. If confirmation really is required this fails
  // harmlessly and the notice below is shown instead.
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (!signInError) {
    revalidatePath("/", "layout");
    redirect("/onboarding");
  }

  return {
    notice: `Check ${email} for a confirmation link. It expires in an hour.`,
  };
}

/**
 * True when the handle is free and well formed.
 *
 * Backed by a security-definer function that returns nothing but a boolean, so
 * this cannot be used to read anything about the account behind a taken name.
 */
export async function checkUsernameAction(
  candidate: string,
): Promise<{ available: boolean }> {
  if (!isSupabaseConfigured()) return { available: true };

  const supabase = await createClient();
  const { data } = await supabase.rpc("handle_available", {
    candidate: candidate.toLowerCase(),
  });

  return { available: data !== false };
}

export async function requestPasswordResetAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) return NOT_CONFIGURED;

  const parsed = resetRequestSchema.safeParse({ email: formData.get("email") });

  if (!parsed.success) {
    return { fieldErrors: fieldErrorsFrom(parsed.error) };
  }

  const supabase = await createClient();
  const siteUrl = await getSiteUrl();

  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${siteUrl}/auth/confirm?next=/reset-password`,
  });

  // The same response either way — whether an address has an account is not
  // something this form should reveal.
  return {
    notice: `If an account exists for ${parsed.data.email}, a reset link is on its way.`,
  };
}

export async function updatePasswordAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) return NOT_CONFIGURED;

  const password = formData.get("password")?.toString() ?? "";
  const parsed = passwordSchema.safeParse(password);

  if (!parsed.success) {
    return { fieldErrors: { password: parsed.error.issues[0].message } };
  }

  const supabase = await createClient();

  // Only works with the recovery session established by /auth/confirm.
  const { error } = await supabase.auth.updateUser({ password: parsed.data });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/", "layout");
  redirect(DEFAULT_SIGNED_IN_ROUTE);
}

export async function signOutAction() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }

  revalidatePath("/", "layout");
  redirect("/");
}
