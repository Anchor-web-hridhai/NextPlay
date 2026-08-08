"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { VERIFICATION_TYPES } from "@/types/domain";

export type SettingsResult = { error: string } | { ok: true };

const profileSchema = z.object({
  displayName: z.string().trim().min(2).max(60),
  bio: z.string().trim().max(400).optional().default(""),
  city: z.string().trim().max(60).optional().default(""),
  region: z.string().trim().max(60).optional().default(""),
  isPublic: z.boolean(),
  avatarPath: z.string().max(400).optional().nullable(),
  summary: z.string().trim().max(400).optional().default(""),
});

export async function updateProfileAction(
  input: unknown,
): Promise<SettingsResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Your session has expired." };

  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check your details." };
  }
  const data = parsed.data;

  const { error } = await supabase
    .from("profiles")
    .update({
      display_name: data.displayName,
      bio: data.bio || null,
      city: data.city || null,
      region: data.region || null,
      is_public: data.isPublic,
      ...(data.avatarPath ? { avatar_url: data.avatarPath } : {}),
    })
    .eq("id", user.id);

  if (error) return { error: error.message };

  // The player summary lives on `player_profiles`; updating it for a scout or
  // organization would be a no-op, so it is only attempted when a row exists.
  const { data: player } = await supabase
    .from("player_profiles")
    .select("profile_id")
    .eq("profile_id", user.id)
    .maybeSingle();

  if (player) {
    await supabase
      .from("player_profiles")
      .update({ summary: data.summary || null })
      .eq("profile_id", user.id);
  }

  revalidatePath("/settings");
  revalidatePath("/", "layout");
  return { ok: true };
}

/**
 * Files a verification request.
 *
 * Users may only insert a `pending` row for themselves — the RLS policy says
 * so, and there is no update or delete policy at all. Approval happens with the
 * service role, which is what makes an approved badge mean something.
 */
export async function requestVerificationAction(
  type: string,
  evidenceUrl: string,
): Promise<SettingsResult> {
  const verificationType = VERIFICATION_TYPES.find((value) => value === type);
  if (!verificationType) return { error: "Unknown verification type." };

  const url = evidenceUrl.trim();
  if (!url) return { error: "Add a link to your evidence." };
  if (!/^https?:\/\//i.test(url)) {
    return { error: "The evidence link must start with http:// or https://" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Your session has expired." };

  const { error } = await supabase.from("verifications").insert({
    subject_profile_id: user.id,
    type: verificationType,
    status: "pending",
    evidence_url: url.slice(0, 500),
  });

  if (error) {
    return {
      error:
        error.code === "23505"
          ? "You already have a request of that type in progress."
          : "That request could not be filed.",
    };
  }

  revalidatePath("/settings");
  return { ok: true };
}
