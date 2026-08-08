"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, MessageSquare } from "lucide-react";

import { Logo } from "@/components/shared/logo";
import { NAV_ICONS } from "@/components/shell/nav-icons";
import { UserMenu } from "@/components/shell/user-menu";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import {
  DEFAULT_SIGNED_IN_ROUTE,
  isRouteReady,
  NAV_BY_ROLE,
} from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/domain";

export function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function TopBar({
  role,
  displayName,
  handle,
  avatarUrl,
  unreadCount,
  unreadMessages,
}: {
  role: UserRole;
  displayName: string;
  handle: string;
  avatarUrl: string | null;
  unreadCount: number;
  unreadMessages: number;
}) {
  const pathname = usePathname();
  const items = NAV_BY_ROLE[role];

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur">
      {/* Tighter gutters and gap below `sm`. With Messages now beside the bell,
          the theme toggle and the avatar, the right-hand group is four controls
          wide and a 320px phone has nothing to spare. */}
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:gap-8 sm:px-5">
        <Link href={DEFAULT_SIGNED_IN_ROUTE} aria-label="Home">
          <Logo />
        </Link>

        {/* Mobile navigates from the bottom bar; this row is desktop only. */}
        <nav className="hidden h-full items-stretch gap-1 sm:flex">
          {items.map((item) => {
            const Icon = NAV_ICONS[item.icon];
            const active = isActivePath(pathname, item.href);
            const ready = isRouteReady(item.href);

            if (!ready) {
              return (
                <span
                  key={item.href}
                  aria-disabled="true"
                  title={`${item.label} is not available yet`}
                  className="flex cursor-default items-center gap-2 px-3 text-sm text-muted/45"
                >
                  <Icon className="size-4" aria-hidden />
                  {item.label}
                </span>
              );
            }

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex items-center gap-2 px-3 text-sm transition-colors duration-[160ms]",
                  active ? "text-foreground" : "text-muted hover:text-foreground",
                )}
              >
                <Icon className="size-4" aria-hidden />
                {item.label}
                <span
                  aria-hidden
                  className={cn(
                    "absolute inset-x-2 bottom-0 h-0.5 origin-left bg-accent",
                    "transition-transform duration-[160ms] ease-[cubic-bezier(0.16,1,0.3,1)]",
                    active ? "scale-x-100" : "scale-x-0",
                  )}
                />
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {/* Messages sits here rather than in the nav row: it is a personal
              inbox, not a place you browse, so it belongs with the avatar and
              the bell. */}
          <Link
            href="/messages"
            aria-label={
              unreadMessages > 0
                ? `Messages, ${unreadMessages} unread`
                : "Messages"
            }
            className={cn(
              "relative grid size-9 place-items-center rounded-card border transition-colors duration-150",
              isActivePath(pathname, "/messages")
                ? "border-foreground/30 text-foreground"
                : "border-border text-muted hover:border-foreground/30 hover:text-foreground",
            )}
          >
            <MessageSquare className="size-4" aria-hidden />
            {unreadMessages > 0 && (
              <span className="absolute -right-1 -top-1 grid min-w-4 place-items-center rounded-pill bg-accent px-1 text-[10px] font-bold text-accent-foreground">
                {unreadMessages > 9 ? "9+" : unreadMessages}
              </span>
            )}
          </Link>

          <Link
            href="/notifications"
            aria-label={
              unreadCount > 0
                ? `Notifications, ${unreadCount} unread`
                : "Notifications"
            }
            className="relative grid size-9 place-items-center rounded-card border border-border text-muted transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
          >
            <Bell className="size-4" aria-hidden />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 grid min-w-4 place-items-center rounded-pill bg-accent px-1 text-[10px] font-bold text-accent-foreground">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </Link>

          <ThemeToggle />

          <UserMenu
            displayName={displayName}
            handle={handle}
            role={role}
            avatarUrl={avatarUrl}
          />
        </div>
      </div>
    </header>
  );
}
