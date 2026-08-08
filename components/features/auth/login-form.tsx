"use client";

import { useActionState } from "react";
import Link from "next/link";

import { signInAction, type AuthActionState } from "@/app/(auth)/actions";
import { SubmitButton } from "@/components/features/auth/submit-button";
import { Callout } from "@/components/shared/callout";
import { Field } from "@/components/ui/field";

const INITIAL: AuthActionState = {};

export function LoginForm({ next }: { next: string }) {
  const [state, formAction] = useActionState(signInAction, INITIAL);

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <input type="hidden" name="next" value={next} />

      {state.error && (
        <Callout tone="error" role="alert">
          {state.error}
        </Callout>
      )}

      {/*
        One box for both. A username can never contain an "@", so the server can
        tell them apart without asking the person to pick a mode first.
      */}
      <Field
        id="identifier"
        label="Email or username"
        autoComplete="username"
        autoFocus
        error={state.fieldErrors?.identifier}
      />

      <div className="space-y-1.5">
        <Field
          id="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          error={state.fieldErrors?.password}
        />
        <Link
          href="/forgot-password"
          className="inline-block text-[13px] text-muted underline-offset-4 transition-colors duration-[160ms] hover:text-foreground hover:underline"
        >
          Forgot your password?
        </Link>
      </div>

      <SubmitButton variant="primary" block pendingLabel="Signing in…">
        Sign in
      </SubmitButton>
    </form>
  );
}
