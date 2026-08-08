import * as React from "react";

import { cn } from "@/lib/utils";

export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      data-slot="input"
      className={cn(
        "h-11 w-full rounded-card border border-border bg-surface px-3 text-sm text-foreground",
        "placeholder:text-muted/70",
        "transition-colors duration-[160ms] ease-[cubic-bezier(0.16,1,0.3,1)]",
        "hover:border-foreground/20",
        "aria-[invalid=true]:border-destructive",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({
  className,
  ...props
}: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "min-h-24 w-full rounded-card border border-border bg-surface px-3 py-2.5 text-sm text-foreground",
        "placeholder:text-muted/70",
        "transition-colors duration-[160ms] ease-[cubic-bezier(0.16,1,0.3,1)]",
        "hover:border-foreground/20",
        "aria-[invalid=true]:border-destructive",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
