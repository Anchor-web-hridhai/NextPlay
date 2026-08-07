import type { ReactNode } from "react";
import Link from "next/link";

import { Logo } from "@/components/shared/logo";
import { BRAND } from "@/lib/brand";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex h-16 w-full max-w-md items-center px-5">
        <Link href="/" aria-label="Home">
          <Logo />
        </Link>
      </header>

      <main className="mx-auto w-full max-w-md flex-1 px-5 pb-16 pt-6">
        {children}
      </main>

      <footer className="mx-auto w-full max-w-md px-5 pb-8">
        <p className="text-[13px] text-muted">
          Concerns about a young player?{" "}
          <a
            href={`mailto:${BRAND.support.email}`}
            className="text-foreground underline underline-offset-4"
          >
            Contact the safety team
          </a>
        </p>
      </footer>
    </div>
  );
}
