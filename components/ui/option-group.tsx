"use client";

import { cn } from "@/lib/utils";

export type Option = { value: string; label: string };

/**
 * Chips for choosing one value or several.
 *
 * Rendered as buttons inside a group rather than checkboxes because the options
 * are short labels the user scans as a set — but the group still carries the
 * right roles so a screen reader announces the selection state.
 */
export function OptionGroup({
  options,
  value,
  onChange,
  multiple = false,
  label,
  className,
}: {
  options: readonly Option[];
  value: string[];
  onChange: (next: string[]) => void;
  multiple?: boolean;
  label: string;
  className?: string;
}) {
  function toggle(option: string) {
    if (!multiple) {
      onChange([option]);
      return;
    }
    onChange(
      value.includes(option)
        ? value.filter((item) => item !== option)
        : [...value, option],
    );
  }

  return (
    <div
      role={multiple ? "group" : "radiogroup"}
      aria-label={label}
      className={cn("flex flex-wrap gap-2", className)}
    >
      {options.map((option) => {
        const active = value.includes(option.value);
        return (
          <button
            key={option.value}
            type="button"
            role={multiple ? "checkbox" : "radio"}
            aria-checked={active}
            onClick={() => toggle(option.value)}
            className={cn(
              "rounded-pill border px-3.5 py-2 text-sm",
              "transition-colors duration-150 ease-[cubic-bezier(0.16,1,0.3,1)]",
              active
                ? "border-accent bg-accent text-accent-foreground"
                : "border-border text-muted hover:border-foreground/30 hover:text-foreground",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
