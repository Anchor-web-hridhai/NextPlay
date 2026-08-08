import Image from "next/image";

import { mediaUrl } from "@/lib/storage";
import { cn, initials } from "@/lib/utils";

const SIZES = {
  sm: { box: "size-8", text: "text-[11px]", px: 32 },
  md: { box: "size-10", text: "text-sm", px: 40 },
  lg: { box: "size-14", text: "text-base", px: 56 },
} as const;

/**
 * Falls back to initials rather than a generic silhouette — a grid of identical
 * placeholder heads is harder to scan than a grid of distinct letter pairs.
 */
export function Avatar({
  name,
  src,
  size = "md",
  className,
}: {
  name: string;
  /** A storage path or an absolute URL — resolved here so callers pass the raw column. */
  src?: string | null;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const { box, text, px } = SIZES[size];
  const resolved = mediaUrl(src);

  return (
    <span
      className={cn(
        "relative grid shrink-0 place-items-center overflow-hidden rounded-card bg-foreground/[0.06]",
        box,
        className,
      )}
    >
      {resolved ? (
        // A local preview (blob:/data:) cannot go through the image optimizer,
        // so it renders as a plain element until it has been uploaded.
        /^(blob:|data:)/i.test(resolved) ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={resolved} alt="" className="size-full object-cover" />
        ) : (
          <Image
            src={resolved}
            alt=""
            width={px}
            height={px}
            className="size-full object-cover"
          />
        )
      ) : (
        <span
          aria-hidden
          className={cn("font-display font-bold text-foreground/70", text)}
        >
          {initials(name)}
        </span>
      )}
    </span>
  );
}
