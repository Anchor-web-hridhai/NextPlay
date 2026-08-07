import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * The big centred uppercase heading that opens a section, with an optional
 * eyebrow and trailing action. Centre alignment is the default because it is
 * what makes the marketing surfaces feel like a poster rather than a document;
 * in-app screens pass `align="left"`.
 */
export function SectionHeader({
  eyebrow,
  title,
  description,
  action,
  align = "center",
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  align?: "center" | "left";
  className?: string;
}) {
  const centred = align === "center";

  return (
    <div
      className={cn(
        "flex flex-col gap-3",
        centred ? "items-center text-center" : "items-start",
        action && !centred && "sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className={cn(centred ? "items-center" : "items-start", "flex flex-col gap-3")}>
        {eyebrow && (
          <span className="label-caps text-[11px] text-accent">{eyebrow}</span>
        )}
        <h2
          className={cn(
            "section-title",
            centred ? "text-3xl sm:text-5xl" : "text-2xl sm:text-3xl",
          )}
        >
          {title}
        </h2>
        {description && (
          <p
            className={cn(
              "text-muted",
              centred ? "max-w-2xl" : "max-w-prose",
            )}
          >
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}
