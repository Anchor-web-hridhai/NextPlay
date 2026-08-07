import type { Metadata } from "next";
import Link from "next/link";

import { LoginForm } from "@/components/features/auth/login-form";
import { SetupNotice } from "@/components/features/auth/setup-notice";
import { Callout } from "@/components/shared/callout";
import { safeNextPath } from "@/lib/safe-redirect";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  const next = safeNextPath(params.next);

  return (
    <>
      <h1 className="text-3xl font-bold">Sign in</h1>
      <p className="mt-2 text-muted">
        Pick up where you left off.{" "}
        <Link
          href="/signup"
          className="text-foreground underline underline-offset-4"
        >
          Create an account
        </Link>
      </p>

      <div className="mt-8">
        <SetupNotice />

        {params.error === "invalid_link" && (
          <Callout tone="error" role="alert" className="mb-6">
            That link has expired or has already been used. Sign in, or request
            a new reset link.
          </Callout>
        )}

        <LoginForm next={next} />
      </div>
    </>
  );
}
