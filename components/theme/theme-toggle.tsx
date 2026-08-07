"use client";

import { Moon, Sun } from "lucide-react";

import { THEME_STORAGE_KEY } from "@/components/theme/theme-script";
import { cn } from "@/lib/utils";

/**
 * Theme switch with no React state at all.
 *
 * The current theme lives on `<html data-theme>`, put there before first paint
 * by the inline script. CSS decides which icon and which label are visible, so
 * this component never has to mirror that value — which means no effect, no
 * hydration mismatch, and a control that is correct on the very first frame.
 */
export function ThemeToggle({ className }: { className?: string }) {
  function toggle() {
    const root = document.documentElement;
    const attribute = root.getAttribute("data-theme");
    const current =
      attribute === "light" || attribute === "dark"
        ? attribute
        : window.matchMedia("(prefers-color-scheme: light)").matches
          ? "light"
          : "dark";

    const next = current === "light" ? "dark" : "light";
    root.setAttribute("data-theme", next);

    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Private browsing — the choice just will not persist.
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className={cn(
        "grid size-9 place-items-center rounded-card border border-border text-muted",
        "transition-colors duration-150 hover:border-foreground/30 hover:text-foreground",
        className,
      )}
    >
      <Sun className="theme-icon-light size-4" aria-hidden />
      <Moon className="theme-icon-dark size-4" aria-hidden />
      <span className="theme-icon-light sr-only">Switch to dark theme</span>
      <span className="theme-icon-dark sr-only">Switch to light theme</span>
    </button>
  );
}
