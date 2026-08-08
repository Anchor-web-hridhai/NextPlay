import type { Metadata } from "next";
import Link from "next/link";

import { signOutAction } from "@/app/(auth)/actions";
import { ProfileForm } from "@/components/features/settings/profile-form";
import { VerificationRequest } from "@/components/features/settings/verification-request";
import { SectionHeader } from "@/components/shared/section-header";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import type { VerificationStatus, VerificationType } from "@/types/domain";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [{ data: profile }, { data: player }, { data: verifications }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("id, role, handle, display_name, bio, city, region, is_public, avatar_url")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("player_profiles")
        .select("summary")
        .eq("profile_id", user.id)
        .maybeSingle(),
      supabase
        .from("verifications")
        .select("type, status")
        .eq("subject_profile_id", user.id),
    ]);

  if (!profile) return null;

  const byType = new Map<VerificationType, { status: VerificationStatus }>(
    (verifications ?? []).map((record) => [record.type, { status: record.status }]),
  );

  return (
    <div className="mx-auto max-w-2xl space-y-10">
      <SectionHeader
        align="left"
        eyebrow="Settings"
        title="Your account"
        description={`Your public profile lives at /p/${profile.handle}`}
      />

      <ProfileForm
        profileId={profile.id}
        showSummary={profile.role === "player"}
        initial={{
          displayName: profile.display_name,
          bio: profile.bio ?? "",
          city: profile.city ?? "",
          region: profile.region ?? "",
          isPublic: profile.is_public,
          avatarPath: profile.avatar_url,
          summary: player?.summary ?? "",
        }}
      />

      <section className="space-y-4">
        <h2 className="label-caps text-[11px] text-muted">Verification</h2>

        <VerificationRequest
          type="identity"
          title="Identity"
          description="Confirms you are who you say you are. Scouts filter on it, and it is what puts the badge on your profile."
          evidenceHint="A link to a school ID, club registration or federation record."
          existing={byType.get("identity") ?? null}
        />

        {profile.role === "scout" && (
          <VerificationRequest
            type="scout"
            title="Scout affiliation"
            description="Confirms who you scout for. Required before you can start a conversation with any player under 18."
            evidenceHint="A link to your listing on the club or federation site, or a letter of appointment."
            existing={byType.get("scout") ?? null}
          />
        )}

        {profile.role === "organization" && (
          <VerificationRequest
            type="organization"
            title="Organization"
            description="Confirms the academy or club is real. Required before contacting any player under 18, and shown on every listing you post."
            evidenceHint="A link to your registration with the state association or league."
            existing={byType.get("organization") ?? null}
          />
        )}
      </section>

      <section className="space-y-3">
        <h2 className="label-caps text-[11px] text-muted">Account</h2>
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="secondary">
            <Link href={`/p/${profile.handle}`}>View public profile</Link>
          </Button>
          <form action={signOutAction}>
            <Button type="submit" variant="ghost">
              Sign out
            </Button>
          </form>
        </div>
      </section>
    </div>
  );
}
