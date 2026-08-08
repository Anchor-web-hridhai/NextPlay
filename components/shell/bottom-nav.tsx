"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { NAV_ICONS } from "@/components/shell/nav-icons";
import { isActivePath } from "@/components/shell/top-bar";
import { isRouteReady, NAV_BY_ROLE } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/domain";

/**
 * Mobile navigation. Only `primary` items appear — five is the most a thumb bar
 * can hold before the targets get too narrow, so each role's config marks which
 * destinations earn a slot.
 */
export function BottomNav({ role }: { role: UserRole }) {
  const pathname = usePathname();
  const items = NAV_BY_ROLE[role].filter((item) => item.primary);

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur sm:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="mx-auto flex max-w-md">
        {items.map((item) => {
          const Icon = NAV_ICONS[item.icon];
          const active = isActivePath(pathname, item.href);

          if (!isRouteReady(item.href)) {
            return (
              <li key={item.href} className="flex-1">
                <span
                  aria-disabled="true"
                  className="flex flex-col items-center gap-1 py-2.5 text-[11px] text-muted/45"
                >
                  <Icon className="size-5" aria-hidden />
                  {item.label}
                </span>
              </li>
            );
          }

          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex flex-col items-center gap-1 py-2.5 text-[11px] transition-colors duration-[160ms]",
                  active ? "text-foreground" : "text-muted",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "absolute inset-x-5 top-0 h-0.5 bg-accent",
                    "transition-transform duration-[160ms] ease-[cubic-bezier(0.16,1,0.3,1)]",
                    active ? "scale-x-100" : "scale-x-0",
                  )}
                />
                <Icon className="size-5" aria-hidden />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
