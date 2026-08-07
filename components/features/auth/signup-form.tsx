"use client";

import { useActionState, useState } from "react";

import { signUpAction, type AuthActionState } from "@/app/(auth)/actions";
import { RolePicker } from "@/components/features/auth/role-picker";
import { SubmitButton } from "@/components/features/auth/submit-button";
import { Callout } from "@/components/shared/callout";
import { Field } from "@/components/ui/field";
import { MIN_PASSWORD_LENGTH } from "@/lib/validation/auth";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/domain";

const INITIAL: AuthActionState = {};

type Method = "email" | "username";

export function SignupForm({ defaultRole }: { defaultRole: UserRole }) {
  const [state, formAction] = useActionState(signUpAction, INITIAL);
  const [method, setMethod] = useState<Method>("email");

  // Once the confirmation email is out, the form has nothing left to do —
  // leaving the fields on screen would only invite a second submission.
  if (state.notice) {
    return (
      <Callout tone="success" title="Almost there">
        <p>{state.notice}</p>
        <p className="mt-2">
          You can close this tab — the link opens onboarding directly.
        </p>
      </Callout>
    );
  }

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <input type="hidden" name="method" value={method} />

      {state.error && (
        <Callout tone="error" role="alert">
          {state.error}
        </Callout>
      )}

      <RolePicker defaultValue={defaultRole} error={state.fieldErrors?.role} />

      <Field
        id="displayName"
        label="Full name"
        autoComplete="name"
        error={state.fieldErrors?.displayName}
      />

      {/* Sign-up method. Email is the default because it is the only one that
          can recover an account; the username path is offered plainly rather
          than hidden, but the trade-off is stated where it is chosen. */}
      <div
        role="radiogroup"
        aria-label="How do you want to sign up?"
        className="flex gap-2"
      >
        {(["email", "username"] as const).map((option) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={method === option}
            onClick={() => setMethod(option)}
            className={cn(
              "flex-1 rounded-input border px-3 py-2 text-sm transition-colors duration-[160ms]",
              method === option
                ? "border-accent bg-accent/10 text-foreground"
                : "border-border text-muted hover:text-foreground",
            )}
          >
            {option === "email" ? "Use email" : "Use a username"}
          </button>
        ))}
      </div>

      {method === "email" ? (
        <>
          <Field
            id="email"
            label="Email"
            type="email"
            autoComplete="email"
            inputMode="email"
            error={state.fieldErrors?.email}
          />
          <Field
            id="username"
            label="Username"
            autoComplete="username"
            hint="Optional. This becomes your profile link — nextplay.app/p/yourname."
            error={state.fieldErrors?.username}
          />
        </>
      ) : (
        <>
          <Field
            id="username"
            label="Username"
            autoComplete="username"
            hint="Letters, numbers and underscores. This becomes your profile link."
            error={state.fieldErrors?.username}
          />
          <Callout tone="warning" title="No email means no way back in">
            Without an address there is nothing to send a reset link to, so a
            forgotten password cannot be recovered. You can add an email later
            from settings.
          </Callout>
        </>
      )}

      <Field
        id="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
        error={state.fieldErrors?.password}
      />

      <SubmitButton variant="primary" block pendingLabel="Creating account…">
        Create account
      </SubmitButton>

      <p className="text-[13px] leading-relaxed text-muted">
        Players under 18 are asked for a guardian&rsquo;s email during
        onboarding, and their location is never published more precisely than a
        city.
      </p>
    </form>
  );
}
