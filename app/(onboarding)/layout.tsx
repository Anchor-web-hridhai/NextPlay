import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { signOutAction } from "@/app/(auth)/actions";
import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

/**
 * Onboarding sits outside the app shell on purpose.
 *
 * Two reasons. The signed-in layout redirects anyone who has not finished
 * onboarding here, and if this page lived inside that layout the redirect would
 * point at itself. And a half-built profile has nothing to show in a feed or a
 * search, so offering the navigation would be an invitation to empty screens.
 */
export const dynamic = "force-dynamic";

export default async function OnboardingLayout({
  children,
}: {
  children: ReactNode;
}) {
  if (!isSupabaseConfigured()) redirect("/login");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  return (
    <div className="min-h-dvh">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-5 py-4">
          <Link href="/" aria-label="NextPlay home">
            <Logo />
          </Link>
          <form action={signOutAction}>
            <Button type="submit" variant="ghost" size="sm">
              Sign out
            </Button>
          </form>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-5 pb-20">{children}</main>
    </div>
  );
}
