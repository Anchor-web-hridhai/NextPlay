import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * The small uppercase label that sits on media tiles and filter rows.
 *
 * `overlay` is for chips laid over an image, where the surrounding colour is
 * unknown — those get their own translucent backdrop instead of the theme
 * surface.
 */
export function Chip({
  children,
  tone = "default",
  className,
}: {
  children: React.ReactNode;
  tone?: "default" | "accent" | "overlay";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "label-caps inline-flex items-center gap-1 rounded-pill px-2.5 py-1 text-[10px] leading-none",
        tone === "accent" && "bg-accent text-accent-foreground",
        tone === "default" && "border border-border text-muted",
        tone === "overlay" &&
          "border border-white/20 bg-black/55 text-white backdrop-blur-sm",
        className,
      )}
    >
      {children}
    </span>
  );
}
