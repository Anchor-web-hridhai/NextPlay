import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * An empty state should say what belongs here and how to put it there. No
 * illustrations — the restraint of the rest of the product applies to the
 * quiet screens too.
 */
export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-start gap-3 rounded-card border border-dashed border-border bg-surface/60 p-8",
        className,
      )}
    >
      <h3 className="font-display text-base font-semibold">{title}</h3>
      {description && (
        <p className="max-w-prose text-sm text-muted">{description}</p>
      )}
      {action}
    </div>
  );
}
