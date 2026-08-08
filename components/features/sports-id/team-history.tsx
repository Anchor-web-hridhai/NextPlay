import { EmptyState } from "@/components/shared/empty-state";

export type TeamSpell = {
  id: string;
  teamName: string;
  city: string | null;
  role: string | null;
  startedOn: string | null;
  endedOn: string | null;
};

function year(value: string | null): string {
  return value ? new Date(value).getFullYear().toString() : "";
}

export function TeamHistory({ spells }: { spells: TeamSpell[] }) {
  if (spells.length === 0) {
    return (
      <EmptyState
        title="No teams listed"
        description="Clubs, academies and school sides appear here with the dates played."
      />
    );
  }

  return (
    <ol className="divide-y divide-border overflow-hidden rounded-card border border-border">
      {spells.map((spell) => (
        <li
          key={spell.id}
          className="flex flex-wrap items-baseline gap-x-4 gap-y-1 bg-surface p-5"
        >
          <h3 className="font-display font-semibold">{spell.teamName}</h3>
          {spell.role && <span className="text-sm text-muted">{spell.role}</span>}
          <span className="ml-auto stat-figure text-sm text-muted">
            {year(spell.startedOn)}
            {spell.startedOn || spell.endedOn ? " – " : ""}
            {spell.endedOn ? year(spell.endedOn) : "present"}
          </span>
        </li>
      ))}
    </ol>
  );
}
