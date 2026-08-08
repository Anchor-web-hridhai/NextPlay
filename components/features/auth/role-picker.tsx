"use client";

import { useState } from "react";
import { Check } from "lucide-react";

import { cn } from "@/lib/utils";
import { ROLE_COPY, USER_ROLES, type UserRole } from "@/types/domain";

/**
 * Role selection as a native radio group.
 *
 * Radios rather than a select: the choice changes what the whole product does,
 * and the three options need their explanations visible at the moment of
 * choosing. Native inputs keep keyboard and screen-reader behaviour for free.
 */
export function RolePicker({
  defaultValue = "player",
  error,
}: {
  defaultValue?: UserRole;
  error?: string;
}) {
  const [selected, setSelected] = useState<UserRole>(defaultValue);

  return (
    <fieldset>
      <legend className="label-caps text-[11px] text-muted">
        How will you use NextPlay?
      </legend>

      <div className="mt-1.5 grid gap-2">
        {USER_ROLES.map((role) => {
          const active = selected === role;
          return (
            <label
              key={role}
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-card border bg-surface p-3.5",
                "transition-colors duration-[160ms] ease-[cubic-bezier(0.16,1,0.3,1)]",
                active
                  ? "border-foreground"
                  : "border-border hover:border-foreground/25",
              )}
            >
              <input
                type="radio"
                name="role"
                value={role}
                checked={active}
                onChange={() => setSelected(role)}
                className="sr-only"
              />
              <span
                aria-hidden
                className={cn(
                  "mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border",
                  active
                    ? "border-foreground bg-accent"
                    : "border-muted/50 bg-transparent",
                )}
              >
                {active && <Check className="size-2.5 text-accent-foreground" />}
              </span>
              <span className="min-w-0">
                <span className="block font-display text-sm font-semibold">
                  {ROLE_COPY[role].label}
                </span>
                <span className="mt-0.5 block text-[13px] leading-snug text-muted">
                  {ROLE_COPY[role].blurb}
                </span>
              </span>
            </label>
          );
        })}
      </div>

      {error && <p className="mt-1.5 text-[13px] text-destructive">{error}</p>}
    </fieldset>
  );
}
