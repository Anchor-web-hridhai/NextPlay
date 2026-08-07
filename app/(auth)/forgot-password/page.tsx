import type { Metadata } from "next";
import Link from "next/link";

import { ForgotPasswordForm } from "@/components/features/auth/forgot-password-form";
import { SetupNotice } from "@/components/features/auth/setup-notice";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPasswordPage() {
  return (
    <>
      <h1 className="text-3xl font-bold">Reset your password</h1>
      <p className="mt-2 text-muted">
        We&rsquo;ll email a link that signs you in and lets you set a new one.
      </p>

      <div className="mt-8">
        <SetupNotice />
        <ForgotPasswordForm />
      </div>

      <p className="mt-8 text-sm text-muted">
        <Link href="/login" className="underline underline-offset-4">
          Back to sign in
        </Link>
      </p>
    </>
  );
}
