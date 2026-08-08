import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Composer } from "@/components/features/feed/composer";
import { PostCard } from "@/components/features/feed/post-card";
import { ProfileScoreCard } from "@/components/features/coach/profile-score-card";
import { Callout } from "@/components/shared/callout";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { loadFeed } from "@/lib/queries/feed";
import { loadProfileScore } from "@/lib/queries/profile-score";
import { createClient } from "@/lib/supabase/server";
import { ROLE_COPY } from "@/types/domain";

export const metadata: Metadata = { title: "Home" };

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, role, handle, display_name, avatar_url, onboarding_completed_at")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) return null;

  const [feed, score] = await Promise.all([
    loadFeed(supabase, user.id),
    profile.role === "player" ? loadProfileScore(supabase, user.id) : null,
  ]);

  const firstName = profile.display_name.split(" ")[0];

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-6">
        <header>
          <h1 className="section-title text-3xl sm:text-4xl">
            Welcome back, {firstName}
          </h1>
          <p className="mt-2 text-muted">{ROLE_COPY[profile.role].blurb}</p>
        </header>

        {!profile.onboarding_completed_at && (
          <Callout tone="warning" title="Your profile is not finished">
            <p>
              Until onboarding is complete you will not appear in discovery.
            </p>
            <Button asChild variant="primary" size="sm" className="mt-3">
              <Link href="/onboarding">
                Finish setup
                <ArrowRight aria-hidden />
              </Link>
            </Button>
          </Callout>
        )}

        {profile.role === "player" && (
          <Composer
            profileId={profile.id}
            displayName={profile.display_name}
            avatarUrl={profile.avatar_url}
          />
        )}

        <section>
          <h2 className="label-caps text-[11px] text-muted">
            {feed.isDiscoveryFallback ? "Recent activity" : "Your feed"}
          </h2>

          {feed.isDiscoveryFallback && feed.posts.length > 0 && (
            <p className="mt-2 text-[13px] text-muted">
              You are not following anyone yet, so this is the latest from
              everyone.{" "}
              <Link href="/discover" className="text-foreground underline underline-offset-4">
                Find players to follow
              </Link>
            </p>
          )}

          <div className="mt-4 space-y-4">
            {feed.posts.length === 0 ? (
              <EmptyState
                title="Nothing here yet"
                description="Highlights, results and training posts appear here as people share them."
                action={
                  <Button asChild variant="secondary" size="sm">
                    <Link href="/discover">Browse players</Link>
                  </Button>
                }
              />
            ) : (
              feed.posts.map((post) => (
                <PostCard key={post.id} post={post} canInteract />
              ))
            )}
          </div>
        </section>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
        {score && <ProfileScoreCard score={score} compact />}

        <section className="rounded-card border border-border bg-surface p-5">
          <h2 className="label-caps text-[11px] text-muted">Your Sports ID</h2>
          <p className="mt-3 text-sm text-muted">
            This is the page a scout sees. Share the link anywhere.
          </p>
          <Button asChild variant="secondary" block className="mt-4">
            <Link href={`/p/${profile.handle}`}>View public profile</Link>
          </Button>
        </section>
      </aside>
    </div>
  );
}
