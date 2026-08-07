"use client";

import Link from "next/link";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Eye, LogOut, Settings, Sparkles, User } from "lucide-react";

import { signOutAction } from "@/app/(auth)/actions";
import { Avatar } from "@/components/shared/avatar";
import { PLANS, currentTier, formatPrice, planName } from "@/lib/pricing";
import { ROLE_COPY, type UserRole } from "@/types/domain";

const ITEM_CLASS =
  "flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-2 text-left text-sm outline-none transition-colors duration-150 data-[highlighted]:bg-foreground/[0.06]";

export function UserMenu({
  displayName,
  handle,
  role,
  avatarUrl,
}: {
  displayName: string;
  handle: string;
  role: UserRole;
  avatarUrl: string | null;
}) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        className="rounded-card outline-none"
        aria-label="Account menu"
      >
        <Avatar name={displayName} src={avatarUrl} size="sm" />
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 min-w-56 rounded-card border border-border bg-surface p-1.5 shadow-[0_12px_32px_-16px_rgba(0,0,0,0.6)]"
        >
          <div className="px-2.5 py-2">
            <p className="truncate font-display text-sm font-semibold">
              {displayName}
            </p>
            <p className="truncate text-[13px] text-muted">
              @{handle} · {ROLE_COPY[role].label}
            </p>
          </div>

          <DropdownMenu.Separator className="my-1.5 h-px bg-border" />

          <DropdownMenu.Item asChild>
            <Link href={`/p/${handle}`} className={ITEM_CLASS}>
              <User className="size-4 text-muted" aria-hidden />
              Public profile
            </Link>
          </DropdownMenu.Item>

          <DropdownMenu.Item asChild>
            <Link href="/settings" className={ITEM_CLASS}>
              <Settings className="size-4 text-muted" aria-hidden />
              Settings
            </Link>
          </DropdownMenu.Item>

          <DropdownMenu.Separator className="my-1.5 h-px bg-border" />

          {/* Plans, with the current one named. Everybody is on Free until a
              payment provider is attached, and saying so here is better than a
              menu item that implies otherwise. */}
          <div className="flex items-center justify-between px-2.5 pb-1 pt-1.5">
            <span className="label-caps text-[10px] text-subtle">Plan</span>
            <span className="label-caps text-[10px] text-accent">
              {planName(currentTier())}
            </span>
          </div>

          <DropdownMenu.Item asChild>
            <Link href="/premium" className={ITEM_CLASS}>
              <Sparkles className="size-4 text-muted" aria-hidden />
              Plans and pricing
            </Link>
          </DropdownMenu.Item>

          {/* Preview links: the only way to see a paid tier while billing is
              off. They set a query string the pages read for display only. */}
          {PLANS.filter((plan) => plan.tier !== "free").map((plan) => (
            <DropdownMenu.Item key={plan.tier} asChild>
              <Link
                href={`/premium?preview=${plan.tier}`}
                className={ITEM_CLASS}
              >
                <Eye className="size-4 text-muted" aria-hidden />
                <span className="flex-1">Preview {plan.name}</span>
                <span className="text-[12px] text-subtle">
                  {formatPrice(plan.priceMinor)}
                </span>
              </Link>
            </DropdownMenu.Item>
          ))}

          <DropdownMenu.Separator className="my-1.5 h-px bg-border" />

          <form action={signOutAction}>
            <DropdownMenu.Item asChild>
              <button type="submit" className={ITEM_CLASS}>
                <LogOut className="size-4 text-muted" aria-hidden />
                Sign out
              </button>
            </DropdownMenu.Item>
          </form>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
