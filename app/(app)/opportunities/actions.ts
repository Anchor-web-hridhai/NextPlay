"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { APPLICATION_STATUSES, OPPORTUNITY_TYPES } from "@/types/domain";

export type OpportunityResult = { error: string } | { ok: true };

const opportunitySchema = z.object({
  type: z.enum(OPPORTUNITY_TYPES),
  sportId: z.string().uuid(),
  title: z.string().trim().min(4, "Give it a title.").max(120),
  description: z.string().trim().max(4000).optional().default(""),
  requirements: z.string().trim().max(2000).optional().default(""),
  city: z.string().trim().max(60).optional().default(""),
  region: z.string().trim().max(60).optional().default(""),
  startsOn: z.string().optional().default(""),
  registrationDeadline: z.string().optional().default(""),
  ageMin: z.string().optional().default(""),
  ageMax: z.string().optional().default(""),
  isPublished: z.boolean().default(false),
});

/** URL-safe slug with a short suffix, so two "U16 Open Trial"s can coexist. */
function slugify(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
  return `${base || "opportunity"}-${Math.random().toString(36).slice(2, 7)}`;
}

function optionalInt(value: string): number | null {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export async function createOpportunityAction(
  input: unknown,
): Promise<OpportunityResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Your session has expired." };

  const parsed = opportunitySchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the listing." };
  }
  const data = parsed.data;

  const ageMin = optionalInt(data.ageMin);
  const ageMax = optionalInt(data.ageMax);
  if (ageMin !== null && ageMax !== null && ageMax < ageMin) {
    return { error: "The maximum age cannot be below the minimum." };
  }

  const { error } = await supabase.from("opportunities").insert({
    organizer_id: user.id,
    type: data.type,
    sport_id: data.sportId,
    title: data.title,
    slug: slugify(data.title),
    description: data.description || null,
    requirements: data.requirements || null,
    city: data.city || null,
    region: data.region || null,
    starts_on: data.startsOn || null,
    registration_deadline: data.registrationDeadline || null,
    age_min: ageMin,
    age_max: ageMax,
    is_published: data.isPublished,
  });

  if (error) return { error: error.message };

  revalidatePath("/opportunities");
  redirect("/opportunities");
}

export async function applyToOpportunityAction(
  opportunityId: string,
  note: string,
): Promise<OpportunityResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in to apply." };

  // Applying writes to `opportunity_applications`, whose foreign key points at
  // `player_profiles` — an account that never finished onboarding has no such
  // row, and the raw constraint error would be unreadable.
  const { data: player } = await supabase
    .from("player_profiles")
    .select("profile_id")
    .eq("profile_id", user.id)
    .maybeSingle();

  if (!player) {
    return { error: "Finish setting up your player profile before applying." };
  }

  const { error } = await supabase.from("opportunity_applications").insert({
    opportunity_id: opportunityId,
    player_id: user.id,
    note: note.trim().slice(0, 1000) || null,
  });

  if (error) {
    return {
      error:
        error.code === "23505"
          ? "You have already applied to this one."
          : "That application could not be submitted.",
    };
  }

  revalidatePath("/opportunities");
  return { ok: true };
}

export async function withdrawApplicationAction(
  applicationId: string,
): Promise<OpportunityResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("opportunity_applications")
    .update({ status: "withdrawn" })
    .eq("id", applicationId);

  if (error) return { error: error.message };

  revalidatePath("/opportunities");
  return { ok: true };
}

export async function setApplicationStatusAction(
  applicationId: string,
  status: (typeof APPLICATION_STATUSES)[number],
): Promise<OpportunityResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("opportunity_applications")
    .update({ status })
    .eq("id", applicationId);

  if (error) return { error: error.message };

  revalidatePath("/opportunities");
  return { ok: true };
}

export async function toggleSaveOpportunityAction(
  opportunityId: string,
  saved: boolean,
): Promise<OpportunityResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in first." };

  const { error } = saved
    ? await supabase
        .from("saved_opportunities")
        .delete()
        .eq("opportunity_id", opportunityId)
        .eq("profile_id", user.id)
    : await supabase.from("saved_opportunities").upsert(
        { opportunity_id: opportunityId, profile_id: user.id },
        { onConflict: "profile_id,opportunity_id", ignoreDuplicates: true },
      );

  if (error) return { error: error.message };

  revalidatePath("/opportunities");
  return { ok: true };
}

export async function setOpportunityPublishedAction(
  opportunityId: string,
  isPublished: boolean,
): Promise<OpportunityResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("opportunities")
    .update({ is_published: isPublished })
    .eq("id", opportunityId);

  if (error) return { error: error.message };

  revalidatePath("/opportunities");
  return { ok: true };
}
