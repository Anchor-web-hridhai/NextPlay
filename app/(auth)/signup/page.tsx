import type { Metadata } from "next";
import Link from "next/link";

import { SetupNotice } from "@/components/features/auth/setup-notice";
import { SignupForm } from "@/components/features/auth/signup-form";
import { USER_ROLES, type UserRole } from "@/types/domain";

export const metadata: Metadata = { title: "Create an account" };

function parseRole(value: string | undefined): UserRole {
  return USER_ROLES.includes(value as UserRole) ? (value as UserRole) : "player";
}

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const params = await searchParams;

  return (
    <>
      <h1 className="text-3xl font-bold">Create your account</h1>
      <p className="mt-2 text-muted">
        Already have one?{" "}
        <Link
          href="/login"
          className="text-foreground underline underline-offset-4"
        >
          Sign in
        </Link>
      </p>

      <div className="mt-8">
        <SetupNotice />
        <SignupForm defaultRole={parseRole(params.role)} />
      </div>
    </>
  );
}
