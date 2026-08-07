import * as React from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type FieldShellProps = {
  /** Must match the control's `id`. */
  htmlFor: string;
  label: string;
  hint?: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
};

/**
 * Label + control + hint/error, with the ids wired up.
 *
 * The error replaces the hint rather than stacking under it — two lines of
 * small grey-and-red text below one input is noise, and the hint has already
 * done its job by the time validation fails.
 */
export function FieldShell({
  htmlFor,
  label,
  hint,
  error,
  className,
  children,
}: FieldShellProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label
        htmlFor={htmlFor}
        className="label-caps text-[11px] text-muted"
      >
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} className="text-[13px] text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={`${htmlFor}-hint`} className="text-[13px] text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export type FieldProps = Omit<React.ComponentProps<"input">, "id"> & {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  containerClassName?: string;
};

export function Field({
  id,
  label,
  hint,
  error,
  containerClassName,
  ...props
}: FieldProps) {
  const describedBy = error
    ? `${id}-error`
    : hint
      ? `${id}-hint`
      : undefined;

  return (
    <FieldShell
      htmlFor={id}
      label={label}
      hint={hint}
      error={error}
      className={containerClassName}
    >
      <Input
        id={id}
        name={props.name ?? id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...props}
      />
    </FieldShell>
  );
}
