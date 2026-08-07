"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { FieldShell } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { PLAYER_LEVELS } from "@/types/domain";

export type FilterOption = { id: string; name: string };

/**
 * Filters live in the URL, not in component state.
 *
 * That makes a filtered search shareable and back-button-correct, and it keeps
 * the results a server component — the list never round-trips through the
 * client just to re-sort.
 */
export function DiscoverFilters({
  sports,
  positions,
}: {
  sports: FilterOption[];
  positions: (FilterOption & { sportId: string })[];
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  const currentSport = params.get("sport") ?? "";
  const sportPositions = currentSport
    ? positions.filter((position) => position.sportId === currentSport)
    : positions;

  function update(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);

    // Position belongs to a sport, so changing the sport invalidates it.
    if (key === "sport") next.delete("position");

    startTransition(() => {
      router.push(`/discover?${next.toString()}`, { scroll: false });
    });
  }

  const hasFilters = Array.from(params.keys()).length > 0;

  return (
    <div className="rounded-card border border-border bg-surface p-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <FieldShell htmlFor="q" label="Name or handle">
          <Input
            id="q"
            defaultValue={params.get("q") ?? ""}
            placeholder="Search"
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                update("q", (event.target as HTMLInputElement).value.trim());
              }
            }}
            onBlur={(event) => update("q", event.target.value.trim())}
          />
        </FieldShell>

        <FieldShell htmlFor="sport" label="Sport">
          <Select
            id="sport"
            value={currentSport}
            onChange={(event) => update("sport", event.target.value)}
          >
            <option value="">Any sport</option>
            {sports.map((sport) => (
              <option key={sport.id} value={sport.id}>
                {sport.name}
              </option>
            ))}
          </Select>
        </FieldShell>

        <FieldShell htmlFor="position" label="Position">
          <Select
            id="position"
            value={params.get("position") ?? ""}
            onChange={(event) => update("position", event.target.value)}
          >
            <option value="">Any position</option>
            {sportPositions.map((position) => (
              <option key={position.id} value={position.id}>
                {position.name}
              </option>
            ))}
          </Select>
        </FieldShell>

        <FieldShell htmlFor="level" label="Level">
          <Select
            id="level"
            value={params.get("level") ?? ""}
            onChange={(event) => update("level", event.target.value)}
          >
            <option value="">Any level</option>
            {PLAYER_LEVELS.map((level) => (
              <option key={level} value={level}>
                {level[0].toUpperCase() + level.slice(1)}
              </option>
            ))}
          </Select>
        </FieldShell>

        <FieldShell htmlFor="city" label="City">
          <Input
            id="city"
            defaultValue={params.get("city") ?? ""}
            placeholder="Any city"
            onBlur={(event) => update("city", event.target.value.trim())}
          />
        </FieldShell>

        <FieldShell htmlFor="ageMin" label="Age range">
          <div className="flex items-center gap-2">
            <Input
              id="ageMin"
              type="number"
              min={8}
              max={45}
              placeholder="From"
              defaultValue={params.get("ageMin") ?? ""}
              onBlur={(event) => update("ageMin", event.target.value)}
            />
            <span className="text-muted">–</span>
            <Input
              aria-label="Maximum age"
              type="number"
              min={8}
              max={45}
              placeholder="To"
              defaultValue={params.get("ageMax") ?? ""}
              onBlur={(event) => update("ageMax", event.target.value)}
            />
          </div>
        </FieldShell>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label className="flex cursor-pointer items-center gap-2 text-sm text-muted">
          <input
            type="checkbox"
            className="size-4 accent-[var(--accent)]"
            checked={params.get("verified") === "1"}
            onChange={(event) =>
              update("verified", event.target.checked ? "1" : "")
            }
          />
          Verified identity only
        </label>

        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            className="ml-auto"
            disabled={pending}
            onClick={() => startTransition(() => router.push("/discover"))}
          >
            <X aria-hidden />
            Clear filters
          </Button>
        )}
      </div>
    </div>
  );
}
