import Link from "next/link";

import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5">
      <Link href="/" aria-label="Home" className="mb-8">
        <Logo />
      </Link>

      <p className="label-caps text-[11px] text-muted">404</p>
      <h1 className="mt-3 text-3xl font-bold">This page does not exist</h1>
      <p className="mt-3 text-muted">
        The link may be out of date, or the profile or listing behind it may have
        been removed.
      </p>

      <div className="mt-8 flex gap-3">
        <Button asChild variant="primary">
          <Link href="/">Go to the homepage</Link>
        </Button>
        <Button asChild variant="secondary">
          <Link href="/home">Open the app</Link>
        </Button>
      </div>
    </div>
  );
}
