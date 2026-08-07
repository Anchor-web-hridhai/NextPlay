import { ArrowUpRight } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * The numbered card from the product's visual language: orange index, arrow in
 * the corner, uppercase title, body copy. The arrow is decorative unless the
 * card is a link, so it is hidden from assistive tech either way — the title
 * carries the meaning.
 */
export function NumberedCard({
  index,
  title,
  children,
  className,
}: {
  index: number;
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <article
      className={cn(
        "group relative flex flex-col rounded-card border border-border bg-surface p-6",
        "transition-colors duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-foreground/25",
        className,
      )}
    >
      <div className="flex items-start justify-between">
        <span className="index-badge">
          {index.toString().padStart(2, "0")}
        </span>
        <ArrowUpRight
          className="size-5 text-muted transition-colors duration-150 group-hover:text-foreground"
          aria-hidden
        />
      </div>

      <h3 className="section-title mt-10 text-xl sm:text-2xl">{title}</h3>
      <p className="mt-3 text-sm leading-relaxed text-muted">{children}</p>
    </article>
  );
}
