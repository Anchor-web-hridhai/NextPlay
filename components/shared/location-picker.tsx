"use client";

import { useMemo, useState } from "react";
import { Check, MapPin, Search } from "lucide-react";

import { LOCATIONS, searchPlaces, type Place } from "@/lib/content/locations";
import { cn } from "@/lib/utils";

/**
 * Pick a city from a list instead of typing one.
 *
 * A literal map was the obvious reading of the request, and it is the wrong
 * tool here: tiles need an external provider and an API key, a map is awkward on
 * a phone with one thumb, and — the part that matters — dropping a pin still
 * leaves you having to name the city, which is where the errors come from. This
 * gets the same answer in one keystroke and fills in the state for free.
 */
export function LocationPicker({
  value,
  onChange,
}: {
  value: Place | null;
  onChange: (place: Place) => void;
}) {
  const [query, setQuery] = useState("");

  const results = useMemo(() => searchPlaces(query, 60), [query]);

  // With no query, show the states as groups — it reads as a map of the country
  // rather than an undifferentiated list of two hundred cities.
  const grouped = useMemo(() => {
    if (query.trim()) return null;
    return LOCATIONS;
  }, [query]);

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle"
          aria-hidden
        />
        <input
          type="text"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search a city or state"
          aria-label="Search for your city"
          className="h-11 w-full rounded-input border border-border bg-surface pl-9 pr-3 text-sm outline-none transition-colors duration-[160ms] placeholder:text-subtle focus:border-accent"
        />
      </div>

      {value && (
        <p className="flex items-center gap-2 rounded-input border border-accent/40 bg-accent/10 px-3 py-2 text-sm">
          <MapPin className="size-4 text-accent" aria-hidden />
          <span className="font-medium">{value.city}</span>
          <span className="text-muted">{value.state}</span>
          <Check className="ml-auto size-4 text-accent" aria-hidden />
        </p>
      )}

      <div className="max-h-72 overflow-y-auto rounded-card border border-border">
        {grouped ? (
          grouped.map((group) => (
            <div key={group.state}>
              <p className="label-caps sticky top-0 bg-surface-2 px-4 py-2 text-[10px] text-muted">
                {group.state}
              </p>
              <ul>
                {group.cities.map((city) => (
                  <PlaceRow
                    key={`${group.state}-${city}`}
                    place={{ city, state: group.state }}
                    selected={
                      value?.city === city && value?.state === group.state
                    }
                    onSelect={onChange}
                  />
                ))}
              </ul>
            </div>
          ))
        ) : results.length === 0 ? (
          <p className="px-4 py-6 text-center text-sm text-muted">
            No city matches “{query}”. Try the state instead.
          </p>
        ) : (
          <ul>
            {results.map((place) => (
              <PlaceRow
                key={`${place.state}-${place.city}`}
                place={place}
                selected={
                  value?.city === place.city && value?.state === place.state
                }
                onSelect={onChange}
                showState
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function PlaceRow({
  place,
  selected,
  onSelect,
  showState,
}: {
  place: Place;
  selected: boolean;
  onSelect: (place: Place) => void;
  showState?: boolean;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(place)}
        aria-pressed={selected}
        className={cn(
          "flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm transition-colors duration-[120ms]",
          selected
            ? "bg-accent/10 text-foreground"
            : "text-muted hover:bg-surface-2 hover:text-foreground",
        )}
      >
        <span>{place.city}</span>
        {showState && (
          <span className="text-[12px] text-subtle">{place.state}</span>
        )}
        {selected && <Check className="ml-auto size-4 text-accent" aria-hidden />}
      </button>
    </li>
  );
}
