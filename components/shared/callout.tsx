import * as React from "react";
import { AlertTriangle, CheckCircle2, Info } from "lucide-react";

import { cn } from "@/lib/utils";

const TONES = {
  info: {
    icon: Info,
    className: "border-border bg-surface text-foreground",
    iconClassName: "text-muted",
  },
  success: {
    icon: CheckCircle2,
    className: "border-success/25 bg-success/5 text-foreground",
    iconClassName: "text-success",
  },
  warning: {
    icon: AlertTriangle,
    className: "border-foreground/15 bg-accent/15 text-foreground",
    iconClassName: "text-foreground",
  },
  error: {
    icon: AlertTriangle,
    className: "border-destructive/30 bg-destructive/5 text-foreground",
    iconClassName: "text-destructive",
  },
} as const;

export type CalloutTone = keyof typeof TONES;

export function Callout({
  tone = "info",
  title,
  children,
  className,
  role,
}: {
  tone?: CalloutTone;
  title?: string;
  children?: React.ReactNode;
  className?: string;
  /** Pass "alert" for validation failures so screen readers announce them. */
  role?: React.AriaRole;
}) {
  const { icon: Icon, className: toneClass, iconClassName } = TONES[tone];

  return (
    <div
      role={role}
      className={cn(
        "flex gap-3 rounded-card border p-3.5 text-sm",
        toneClass,
        className,
      )}
    >
      <Icon className={cn("mt-0.5 size-4 shrink-0", iconClassName)} aria-hidden />
      <div className="min-w-0 space-y-1">
        {title && <p className="font-display font-semibold">{title}</p>}
        {children && <div className="text-muted [&_a]:text-foreground [&_a]:underline">{children}</div>}
      </div>
    </div>
  );
}
