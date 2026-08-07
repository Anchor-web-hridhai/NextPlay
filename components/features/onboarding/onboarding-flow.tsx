"use client";

import { useState, useTransition } from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";

import { completeOnboardingAction } from "@/app/(onboarding)/onboarding/actions";
import { Callout } from "@/components/shared/callout";
import { Button } from "@/components/ui/button";
import { LocationPicker } from "@/components/shared/location-picker";
import { SportIcon } from "@/components/shared/sport-icon";
import { Field } from "@/components/ui/field";
import { OptionGroup } from "@/components/ui/option-group";
import { cn } from "@/lib/utils";
import { MINOR_AGE } from "@/lib/validation/onboarding";
import type { UserRole } from "@/types/domain";

export type Sport = { id: string; slug: string; name: string };

type Draft = {
  sportId: string;
  sportIds: string[];
  age: string;
  city: string;
  region: string;
  idol: string;
  guardianEmail: string;
};

const EMPTY_DRAFT: Draft = {
  sportId: "",
  sportIds: [],
  age: "",
  city: "",
  region: "",
  idol: "",
  guardianEmail: "",
};

type Step = { key: string; title: string; hint: string };

/**
 * Four questions for a player, two for everyone else.
 *
 * Nothing here is asked twice and nothing is asked that the profile editor
 * cannot collect later. The order matters: sport comes first because it is the
 * only answer that changes what the rest of the app shows.
 */
const STEPS: Record<UserRole, Step[]> = {
  player: [
    {
      key: "sport",
      title: "Your sport",
      hint: "Everything else adapts to this choice.",
    },
    {
      key: "age",
      title: "How old are you?",
      hint: "Used to work out your age band. It is never published as a birth date.",
    },
    {
      key: "city",
      title: "Where do you play?",
      hint: "Your city is published. Nothing more precise ever is.",
    },
    {
      key: "idol",
      title: "Who do you look up to?",
      hint: "The player you model your game on. Optional, but it is the bit people read.",
    },
  ],
  scout: [
    {
      key: "sports",
      title: "Sports you cover",
      hint: "Used to shape your discovery results.",
    },
    {
      key: "city",
      title: "Where are you based?",
      hint: "Players see this, so they know where an approach is coming from.",
    },
  ],
  organization: [
    {
      key: "sports",
      title: "Sports you run",
      hint: "Drives which players see your listings.",
    },
    {
      key: "city",
      title: "Where are you based?",
      hint: "Shown on every opportunity you post.",
    },
  ],
};

export function OnboardingFlow({
  role,
  sports,
}: {
  role: UserRole;
  sports: Sport[];
}) {
  const steps = STEPS[role];
  const [index, setIndex] = useState(0);
  // No sport is pre-selected. Defaulting to the first in the list meant anyone
  // who pressed Continue without reading got silently filed under whichever
  // sport happened to sort first, which is worse than being asked twice.
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const step = steps[index];
  const isLast = index === steps.length - 1;

  const ageNumber = Number(draft.age);
  const minor =
    role === "player" && Number.isFinite(ageNumber) && ageNumber > 0
      ? ageNumber < MINOR_AGE
      : false;

  function set<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((previous) => ({ ...previous, [key]: value }));
    setError(null);
  }

  /** Per-step gate. The submit path re-checks everything server-side. */
  function stepBlocker(): string | null {
    switch (step.key) {
      case "sport":
        return draft.sportId ? null : "Choose a sport.";
      case "sports":
        return draft.sportIds.length > 0 ? null : "Choose at least one sport.";
      case "age":
        if (!draft.age.trim()) return "Enter your age.";
        if (!Number.isInteger(ageNumber) || ageNumber < 10 || ageNumber > 60)
          return "Enter your age in whole years.";
        if (minor && !draft.guardianEmail.trim())
          return "Enter a parent or guardian's email.";
        return null;
      case "city":
        return draft.city.trim() ? null : "Enter your city.";
      default:
        // Idol is optional, so its step has nothing to block on.
        return null;
    }
  }

  function next() {
    const blocker = stepBlocker();
    if (blocker) {
      setError(blocker);
      return;
    }
    if (isLast) {
      submit();
      return;
    }
    setIndex((current) => current + 1);
  }

  function submit() {
    const payload =
      role === "player"
        ? {
            role,
            city: draft.city,
            region: draft.region,
            age: draft.age,
            sportId: draft.sportId,
            idol: draft.idol,
            guardianEmail: draft.guardianEmail,
          }
        : {
            role,
            city: draft.city,
            region: draft.region,
            sportIds: draft.sportIds,
          };

    startTransition(async () => {
      const result = await completeOnboardingAction(payload);
      if (result?.error) setError(result.error);
    });
  }

  return (
    <div>
      <div className="flex items-center gap-4">
        <span className="label-caps text-[11px] text-muted">
          Step {index + 1} of {steps.length}
        </span>
        <div
          className="h-1 flex-1 overflow-hidden rounded-pill bg-surface-2"
          role="progressbar"
          aria-valuenow={index + 1}
          aria-valuemin={1}
          aria-valuemax={steps.length}
          aria-label="Onboarding progress"
        >
          <div
            className="h-full bg-accent transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]"
            style={{
              transform: `scaleX(${(index + 1) / steps.length})`,
              transformOrigin: "left",
            }}
          />
        </div>
      </div>

      <h1 className="section-title mt-8 text-3xl sm:text-4xl">{step.title}</h1>
      <p className="mt-3 text-muted">{step.hint}</p>

      <div className="mt-8 space-y-6">
        {step.key === "sport" && (
          <div
            role="radiogroup"
            aria-label="Sport"
            className="grid grid-cols-2 gap-3 sm:gap-4"
          >
            {sports.map((sport) => {
              const selected = draft.sportId === sport.id;
              return (
                <button
                  key={sport.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => set("sportId", sport.id)}
                  className={cn(
                    "flex flex-col items-center gap-3 rounded-card border p-6 transition-colors duration-[160ms] sm:p-8",
                    selected
                      ? "border-accent bg-accent/10 text-accent"
                      : "border-border text-muted hover:border-foreground/25 hover:text-foreground",
                  )}
                >
                  <SportIcon slug={sport.slug} className="size-10 sm:size-12" />
                  <span
                    className={cn(
                      "label-caps text-[12px]",
                      selected ? "text-foreground" : undefined,
                    )}
                  >
                    {sport.name}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {step.key === "sports" && (
          <OptionGroup
            multiple
            label="Sports"
            options={sports.map((sport) => ({
              value: sport.id,
              label: sport.name,
            }))}
            value={draft.sportIds}
            onChange={(value) => set("sportIds", value)}
          />
        )}

        {step.key === "age" && (
          <>
            <Field
              id="age"
              label="Age"
              type="number"
              inputMode="numeric"
              min={10}
              max={60}
              autoFocus
              value={draft.age}
              onChange={(event) => set("age", event.target.value)}
            />

            {minor && (
              <div className="space-y-5 rounded-card border border-border bg-surface p-5">
                <Callout tone="warning" title="You are under 18">
                  A parent or guardian goes on record before your profile can be
                  found. Only scouts and clubs with an approved verification can
                  contact you, and your location is never published beyond your
                  city.
                </Callout>
                <Field
                  id="guardianEmail"
                  label="Parent or guardian email"
                  type="email"
                  value={draft.guardianEmail}
                  onChange={(event) => set("guardianEmail", event.target.value)}
                />
              </div>
            )}
          </>
        )}

        {step.key === "city" && (
          <LocationPicker
            value={draft.city ? { city: draft.city, state: draft.region } : null}
            onChange={(place) => {
              // State comes along with the city, so nobody is asked for it and
              // nobody can mistype it.
              setDraft((previous) => ({
                ...previous,
                city: place.city,
                region: place.state,
              }));
              setError(null);
            }}
          />
        )}

        {step.key === "idol" && (
          <Field
            id="idol"
            label="Your idol"
            hint="Optional. A player, a coach, anyone."
            autoFocus
            value={draft.idol}
            onChange={(event) => set("idol", event.target.value)}
          />
        )}
      </div>

      {error && (
        <Callout tone="error" role="alert" className="mt-6">
          {error}
        </Callout>
      )}

      <div className="mt-10 flex items-center gap-3">
        {index > 0 && (
          <Button
            variant="ghost"
            onClick={() => setIndex((current) => current - 1)}
            disabled={pending}
          >
            <ArrowLeft aria-hidden />
            Back
          </Button>
        )}
        <Button
          variant="primary"
          className="ml-auto"
          onClick={next}
          disabled={pending}
        >
          {isLast ? (
            <>
              {pending ? "Saving…" : "Finish"}
              <Check aria-hidden />
            </>
          ) : (
            <>
              Continue
              <ArrowRight aria-hidden />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
