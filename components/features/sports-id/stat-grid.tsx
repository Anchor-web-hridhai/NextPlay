import { EmptyState } from "@/components/shared/empty-state";
import { SourceTag } from "@/components/shared/source-tag";
import { formatStatValue } from "@/lib/utils";
import type { StatSource } from "@/types/domain";

export type DisplayStat = {
  id: string;
  label: string;
  value: number;
  format: string;
  source: StatSource;
  season: string | null;
};

/**
 * Every figure ships with its provenance tag. There is no variant of this
 * component that renders a number on its own.
 */
export function StatGrid({ stats }: { stats: DisplayStat[] }) {
  if (stats.length === 0) {
    return (
      <EmptyState
        title="No stats yet"
        description="Season figures appear here once they have been entered."
      />
    );
  }

  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-border bg-border sm:grid-cols-3 lg:grid-cols-4">
      {stats.map((stat) => (
        <div key={stat.id} className="bg-surface p-5">
          <dt className="label-caps text-[10px] text-muted">{stat.label}</dt>
          <dd className="stat-figure mt-3 text-4xl">
            {formatStatValue(stat.value, stat.format)}
          </dd>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <SourceTag source={stat.source} />
            {stat.season && (
              <span className="text-[11px] text-muted">{stat.season}</span>
            )}
          </div>
        </div>
      ))}
    </dl>
  );
}
