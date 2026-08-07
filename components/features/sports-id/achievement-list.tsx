import { EmptyState } from "@/components/shared/empty-state";
import { SourceTag } from "@/components/shared/source-tag";
import type { Tables } from "@/types/database";

export function AchievementList({
  achievements,
}: {
  achievements: Tables<"achievements">[];
}) {
  if (achievements.length === 0) {
    return (
      <EmptyState
        title="No achievements listed"
        description="Tournament results, call-ups and awards appear here."
      />
    );
  }

  return (
    <ol className="divide-y divide-border overflow-hidden rounded-card border border-border">
      {achievements.map((achievement, index) => (
        <li
          key={achievement.id}
          className="flex gap-5 bg-surface p-5 sm:gap-6 sm:p-6"
        >
          <span className="index-badge shrink-0">
            {(index + 1).toString().padStart(2, "0")}
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h3 className="font-display text-lg font-semibold">
                {achievement.title}
              </h3>
              <SourceTag source={achievement.source} />
            </div>

            <p className="mt-1 text-sm text-muted">
              {[
                achievement.event_name,
                achievement.achieved_on
                  ? new Date(achievement.achieved_on).toLocaleDateString("en-IN", {
                      month: "long",
                      year: "numeric",
                    })
                  : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>

            {achievement.description && (
              <p className="mt-3 text-sm leading-relaxed text-muted">
                {achievement.description}
              </p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
