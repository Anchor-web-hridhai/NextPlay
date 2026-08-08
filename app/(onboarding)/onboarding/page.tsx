import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { OnboardingFlow } from "@/components/features/onboarding/onboarding-flow";
import { Callout } from "@/components/shared/callout";
import { DEFAULT_SIGNED_IN_ROUTE } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Set up your profile" };

export default async function OnboardingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, onboarding_completed_at")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) redirect(DEFAULT_SIGNED_IN_ROUTE);
  if (profile.onboarding_completed_at) redirect(DEFAULT_SIGNED_IN_ROUTE);

  const { data: sports } = await supabase
    .from("sports")
    .select("id, slug, name")
    .eq("is_active", true)
    .order("name");

  // Without the sport registry there is nothing to choose from, and the flow
  // would present empty dropdowns rather than explain itself.
  if (!sports || sports.length === 0) {
    return (
      <div className="mx-auto max-w-lg py-16">
        <Callout tone="error" title="No sports configured">
          Run the migrations in{" "}
          <code className="font-mono text-[12px]">supabase/migrations</code> to
          load the sport registry — positions and stat definitions come from
          there.
        </Callout>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl py-6">
      <OnboardingFlow role={profile.role} sports={sports} />
    </div>
  );
}
