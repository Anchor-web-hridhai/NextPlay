import * as React from "react";
import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Native `<select>`, styled.
 *
 * Deliberately not a custom listbox: on a phone the platform picker is faster
 * and more accessible than anything rebuilt in divs, and most of these lists
 * (positions, levels, seasons) are short and unremarkable.
 */
export function Select({
  className,
  children,
  ...props
}: React.ComponentProps<"select">) {
  return (
    <div className="relative">
      <select
        className={cn(
          "h-11 w-full appearance-none rounded-card border border-border bg-surface px-3 pr-9 text-sm text-foreground",
          "transition-colors duration-150 hover:border-foreground/25",
          "aria-[invalid=true]:border-destructive",
          "disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted"
        aria-hidden
      />
    </div>
  );
}
