import Link from "next/link";

import { Logo } from "@/components/shared/logo";
import { BRAND } from "@/lib/brand";
import { MARKETING_LINKS } from "@/lib/constants";

export function MarketingFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-12 sm:flex-row sm:items-start">
        <div className="space-y-3">
          <Logo />
          <p className="max-w-sm text-sm text-muted">{BRAND.description}</p>
        </div>

        <nav className="flex flex-wrap items-center gap-x-7 gap-y-2 sm:ml-auto">
          {MARKETING_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="label-caps text-[11px] text-muted transition-colors duration-150 hover:text-foreground"
            >
              {link.label}
            </Link>
          ))}
          <a
            href={`mailto:${BRAND.support.email}`}
            className="label-caps text-[11px] text-muted transition-colors duration-150 hover:text-foreground"
          >
            Report a concern
          </a>
        </nav>
      </div>
    </footer>
  );
}
