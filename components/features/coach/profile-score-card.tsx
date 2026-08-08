import Link from "next/link";

import { Button } from "@/components/ui/button";
import type { ProfileScore } from "@/lib/queries/profile-score";
import { cn } from "@/lib/utils";

/**
 * Profile completeness, shown as the arithmetic it is.
 *
 * Every incomplete component states the action that closes it, because a score
 * without a next step is just a number to feel bad about.
 */
export function ProfileScoreCard({
  score,
  compact = false,
}: {
  score: ProfileScore;
  compact?: boolean;
}) {
  const percentage = Math.round((score.total / score.max) * 100);
  const outstanding = score.components.filter(
    (component) => component.earned < component.max,
  );

  return (
    <section className="rounded-card border border-border bg-surface p-5">
      <h2 className="label-caps text-[11px] text-muted">Profile score</h2>

      <div className="mt-4 flex items-end gap-3">
        <span className="stat-figure text-5xl">{percentage}</span>
        <span className="pb-1 text-sm text-muted">/ 100</span>
      </div>

      <div
        className="mt-4 h-1.5 overflow-hidden rounded-pill bg-surface-2"
        role="progressbar"
        aria-valuenow={percentage}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Profile completeness"
      >
        <div
          className="h-full bg-accent transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]"
          style={{ transform: `scaleX(${percentage / 100})`, transformOrigin: "left" }}
        />
      </div>

      {compact ? (
        <>
          <p className="mt-4 text-sm text-muted">
            {outstanding.length === 0
              ? "Your profile is complete. Keep posting."
              : `${outstanding.length} thing${outstanding.length === 1 ? "" : "s"} left to add.`}
          </p>
          <Button asChild variant="secondary" block className="mt-4">
            <Link href="/coach">Open Coach</Link>
          </Button>
        </>
      ) : (
        <ul className="mt-6 divide-y divide-border">
          {score.components.map((component) => {
            const done = component.earned >= component.max;
            return (
              <li key={component.key} className="py-3.5">
                <div className="flex items-baseline justify-between gap-4">
                  <span
                    className={cn(
                      "text-sm",
                      done ? "text-muted line-through" : "text-foreground",
                    )}
                  >
                    {component.label}
                  </span>
                  <span className="stat-figure shrink-0 text-sm text-muted">
                    {component.earned}/{component.max}
                  </span>
                </div>
                {component.advice && (
                  <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                    {component.advice}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
