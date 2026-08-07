"use client";

import { useState, useTransition } from "react";

import { createOpportunityAction } from "@/app/(app)/opportunities/actions";
import { Callout } from "@/components/shared/callout";
import { Button } from "@/components/ui/button";
import { Field, FieldShell } from "@/components/ui/field";
import { Textarea } from "@/components/ui/input";
import { OptionGroup } from "@/components/ui/option-group";
import { Select } from "@/components/ui/select";
import { OPPORTUNITY_TYPES, type OpportunityType } from "@/types/domain";

export function OpportunityForm({
  sports,
}: {
  sports: { id: string; name: string }[];
}) {
  const [type, setType] = useState<OpportunityType>("trial");
  const [sportId, setSportId] = useState(sports[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [requirements, setRequirements] = useState("");
  const [city, setCity] = useState("");
  const [region, setRegion] = useState("");
  const [startsOn, setStartsOn] = useState("");
  const [registrationDeadline, setRegistrationDeadline] = useState("");
  const [ageMin, setAgeMin] = useState("");
  const [ageMax, setAgeMax] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(isPublished: boolean) {
    setError(null);
    startTransition(async () => {
      const result = await createOpportunityAction({
        type,
        sportId,
        title,
        description,
        requirements,
        city,
        region,
        startsOn,
        registrationDeadline,
        ageMin,
        ageMax,
        isPublished,
      });
      if (result && "error" in result) setError(result.error);
    });
  }

  return (
    <div className="space-y-6">
      <FieldShell htmlFor="type" label="Type">
        <OptionGroup
          label="Opportunity type"
          options={OPPORTUNITY_TYPES.map((value) => ({
            value,
            label: value[0].toUpperCase() + value.slice(1),
          }))}
          value={[type]}
          onChange={([value]) => setType((value as OpportunityType) ?? "trial")}
        />
      </FieldShell>

      <FieldShell htmlFor="sportId" label="Sport">
        <Select
          id="sportId"
          value={sportId}
          onChange={(event) => setSportId(event.target.value)}
        >
          {sports.map((sport) => (
            <option key={sport.id} value={sport.id}>
              {sport.name}
            </option>
          ))}
        </Select>
      </FieldShell>

      <Field
        id="title"
        label="Title"
        value={title}
        maxLength={120}
        onChange={(event) => setTitle(event.target.value)}
      />

      <FieldShell
        htmlFor="description"
        label="Description"
        hint="What happens, how it is run, what a player should expect."
      >
        <Textarea
          id="description"
          className="min-h-32"
          maxLength={4000}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
      </FieldShell>

      <FieldShell
        htmlFor="requirements"
        label="Requirements"
        hint="Kit, consent forms, entry rules, fees."
      >
        <Textarea
          id="requirements"
          maxLength={2000}
          value={requirements}
          onChange={(event) => setRequirements(event.target.value)}
        />
      </FieldShell>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          id="city"
          label="City"
          value={city}
          onChange={(event) => setCity(event.target.value)}
        />
        <Field
          id="region"
          label="State or region"
          value={region}
          onChange={(event) => setRegion(event.target.value)}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          id="startsOn"
          label="Start date"
          type="date"
          value={startsOn}
          onChange={(event) => setStartsOn(event.target.value)}
        />
        <Field
          id="registrationDeadline"
          label="Registration deadline"
          type="date"
          value={registrationDeadline}
          onChange={(event) => setRegistrationDeadline(event.target.value)}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          id="ageMin"
          label="Minimum age"
          type="number"
          inputMode="numeric"
          min={5}
          max={60}
          value={ageMin}
          onChange={(event) => setAgeMin(event.target.value)}
        />
        <Field
          id="ageMax"
          label="Maximum age"
          type="number"
          inputMode="numeric"
          min={5}
          max={60}
          value={ageMax}
          onChange={(event) => setAgeMax(event.target.value)}
        />
      </div>

      {error && (
        <Callout tone="error" role="alert">
          {error}
        </Callout>
      )}

      <div className="flex flex-wrap gap-3">
        <Button variant="primary" disabled={pending} onClick={() => submit(true)}>
          {pending ? "Saving…" : "Publish"}
        </Button>
        <Button variant="secondary" disabled={pending} onClick={() => submit(false)}>
          Save as draft
        </Button>
      </div>

      <p className="text-[13px] leading-relaxed text-muted">
        Listings are visible to players of any age within the band you set.
        Applications arrive with the player&rsquo;s Sports ID attached; contacting
        an under-18 applicant directly still requires an approved organization
        verification.
      </p>
    </div>
  );
}
