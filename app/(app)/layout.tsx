import type { ReactNode } from "react";
import { redirect } from "next/navigation";

import { signOutAction } from "@/app/(auth)/actions";
import { Callout } from "@/components/shared/callout";
import { BottomNav } from "@/components/shell/bottom-nav";
import { TopBar } from "@/components/shell/top-bar";
import { Button } from "@/components/ui/button";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

/**
 * Every screen behind the shell is per-user and session-dependent, so none of
 * it may be prerendered at build time.
 */
export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: ReactNode }) {
  // With no project attached there is no session to have. The login screen
  // explains what is missing; middleware skips its redirect in this state, so
  // this cannot bounce back and forth.
  if (!isSupabaseConfigured()) {
    redirect("/login");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: profile }, { count: unreadCount }, { data: unreadMessages }] =
    await Promise.all([
    supabase
      .from("profiles")
      .select(
        "id, role, handle, display_name, avatar_url, onboarding_completed_at",
      )
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("recipient_id", user.id)
      .is("read_at", null),
    // Counted in the database: it spans every thread you belong to, which is
    // not something the client can ask for in one round trip.
    supabase.rpc("unread_message_count"),
  ]);

  // An authenticated user with no profile row means `handle_new_user()` never
  // ran — almost always a migration that has not been applied. Redirecting
  // would ping-pong against middleware, so say what is wrong instead.
  if (!profile) {
    return (
      <main className="mx-auto max-w-md px-5 py-20">
        <Callout tone="error" title="No profile for this account">
          <p>
            The account exists but its profile row is missing. Apply the
            migrations in <code className="font-mono text-[12px]">supabase/migrations/</code>{" "}
            — the <code className="font-mono text-[12px]">handle_new_user</code>{" "}
            trigger creates this row on signup.
          </p>
        </Callout>
        <form action={signOutAction} className="mt-6">
          <Button type="submit" variant="secondary" block>
            Sign out
          </Button>
        </form>
      </main>
    );
  }

  // Onboarding is not optional and not something to stumble into from a menu.
  // It lives outside this layout, so redirecting here cannot loop.
  if (!profile.onboarding_completed_at) {
    redirect("/onboarding");
  }

  return (
    <div className="min-h-dvh">
      <TopBar
        role={profile.role}
        displayName={profile.display_name}
        handle={profile.handle}
        avatarUrl={profile.avatar_url}
        unreadCount={unreadCount ?? 0}
        unreadMessages={unreadMessages ?? 0}
      />

      {/* Bottom padding clears the mobile tab bar. */}
      <main className="mx-auto max-w-6xl px-5 pb-28 pt-8 sm:pb-16">
        {children}
      </main>

      <BottomNav role={profile.role} />
    </div>
  );
}
