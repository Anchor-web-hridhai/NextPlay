import type { Metadata } from "next";
import Link from "next/link";

import { ResetPasswordForm } from "@/components/features/auth/reset-password-form";
import { SetupNotice } from "@/components/features/auth/setup-notice";
import { Callout } from "@/components/shared/callout";
import { Button } from "@/components/ui/button";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Set a new password" };

/** Depends on the recovery session, so it must never be prerendered. */
export const dynamic = "force-dynamic";

/**
 * Reached from the recovery email by way of /auth/confirm, which exchanges the
 * token for a session. Without that session there is nothing to update, so the
 * page says so instead of rendering a form that would fail on submit.
 */
export default async function ResetPasswordPage() {
  const user = isSupabaseConfigured() ? await getUser() : null;

  return (
    <>
      <h1 className="text-3xl font-bold">Set a new password</h1>

      <div className="mt-8">
        <SetupNotice />

        {isSupabaseConfigured() && !user ? (
          <div className="space-y-5">
            <Callout tone="error" title="This link is no longer valid">
              Reset links can only be used once, and expire an hour after they
              are sent.
            </Callout>
            <Button asChild variant="primary" block>
              <Link href="/forgot-password">Request a new link</Link>
            </Button>
          </div>
        ) : (
          <ResetPasswordForm />
        )}
      </div>
    </>
  );
}
