"use client";

import { useActionState } from "react";

import {
  requestPasswordResetAction,
  type AuthActionState,
} from "@/app/(auth)/actions";
import { SubmitButton } from "@/components/features/auth/submit-button";
import { Callout } from "@/components/shared/callout";
import { Field } from "@/components/ui/field";

const INITIAL: AuthActionState = {};

export function ForgotPasswordForm() {
  const [state, formAction] = useActionState(
    requestPasswordResetAction,
    INITIAL,
  );

  if (state.notice) {
    return (
      <Callout tone="success" title="Check your inbox">
        <p>{state.notice}</p>
      </Callout>
    );
  }

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state.error && (
        <Callout tone="error" role="alert">
          {state.error}
        </Callout>
      )}

      <Field
        id="email"
        label="Email"
        type="email"
        autoComplete="email"
        inputMode="email"
        autoFocus
        error={state.fieldErrors?.email}
      />

      <SubmitButton variant="primary" block pendingLabel="Sending…">
        Send reset link
      </SubmitButton>
    </form>
  );
}
