"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { DEFAULT_SIGNED_IN_ROUTE } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import {
  MINOR_AGE,
  dateOfBirthFromAge,
  onboardingSchema,
} from "@/lib/validation/onboarding";

export type OnboardingResult = { error: string } | undefined;

/**
 * Writes the whole onboarding payload in one go.
 *
 * Everything here goes through RLS as the signed-in user, so a malformed or
 * malicious payload cannot touch another profile even if validation were
 * bypassed — the policies are the backstop, this is the front door.
 */
export async function completeOnboardingAction(
  input: unknown,
): Promise<OnboardingResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Your session has expired. Sign in again." };

  const parsed = onboardingSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check your answers." };
  }
  const data = parsed.data;

  // Age is stored as a date of birth so that `can_message` and the age shown on
  // a Sports ID both keep working, and so a player's age advances on its own.
  const dateOfBirth =
    data.role === "player" ? dateOfBirthFromAge(data.age) : null;
  const minor = data.role === "player" && data.age < MINOR_AGE;

  if (minor && !data.guardianEmail) {
    return {
      error:
        "Players under 18 need a parent or guardian's email before the profile can go live.",
    };
  }

  const { error: profileError } = await supabase
    .from("profiles")
    .update({
      city: data.city,
      region: data.region || null,
      date_of_birth: dateOfBirth,
      onboarding_completed_at: new Date().toISOString(),
    })
    .eq("id", user.id);

  if (profileError) return { error: profileError.message };

  if (data.role === "player") {
    const { error: playerError } = await supabase
      .from("player_profiles")
      .upsert({
        profile_id: user.id,
        sport_id: data.sportId,
        idol: data.idol || null,
      });

    if (playerError) return { error: playerError.message };

    if (minor && data.guardianEmail) {
      const { data: consent, error: consentError } = await supabase
        .from("guardian_consents")
        .insert({
          player_id: user.id,
          guardian_email: data.guardianEmail,
        })
        .select("id")
        .single();

      if (consentError) return { error: consentError.message };

      await supabase
        .from("player_profiles")
        .update({ guardian_consent_id: consent.id })
        .eq("profile_id", user.id);
    }
  }

  if (data.role === "scout") {
    const { error } = await supabase.from("scout_profiles").upsert({
      profile_id: user.id,
      sports: data.sportIds,
    });
    if (error) return { error: error.message };
  }

  if (data.role === "organization") {
    const { error } = await supabase.from("organization_profiles").upsert({
      profile_id: user.id,
      sports: data.sportIds,
    });
    if (error) return { error: error.message };
  }

  revalidatePath("/", "layout");
  redirect(DEFAULT_SIGNED_IN_ROUTE);
}
