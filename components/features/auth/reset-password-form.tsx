"use client";

import { useActionState } from "react";

import {
  updatePasswordAction,
  type AuthActionState,
} from "@/app/(auth)/actions";
import { SubmitButton } from "@/components/features/auth/submit-button";
import { Callout } from "@/components/shared/callout";
import { Field } from "@/components/ui/field";
import { MIN_PASSWORD_LENGTH } from "@/lib/validation/auth";

const INITIAL: AuthActionState = {};

export function ResetPasswordForm() {
  const [state, formAction] = useActionState(updatePasswordAction, INITIAL);

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state.error && (
        <Callout tone="error" role="alert">
          {state.error}
        </Callout>
      )}

      <Field
        id="password"
        label="New password"
        type="password"
        autoComplete="new-password"
        autoFocus
        hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
        error={state.fieldErrors?.password}
      />

      <SubmitButton variant="primary" block pendingLabel="Saving…">
        Set new password
      </SubmitButton>
    </form>
  );
}
