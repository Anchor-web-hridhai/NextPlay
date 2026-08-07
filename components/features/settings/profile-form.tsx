"use client";

import { useState, useTransition } from "react";

import { updateProfileAction } from "@/app/(app)/settings/actions";
import { Avatar } from "@/components/shared/avatar";
import { Callout } from "@/components/shared/callout";
import { Button } from "@/components/ui/button";
import { Field, FieldShell } from "@/components/ui/field";
import { Textarea } from "@/components/ui/input";
import { MEDIA_BUCKET } from "@/lib/storage";
import { createClient } from "@/lib/supabase/client";

export function ProfileForm({
  profileId,
  initial,
  showSummary,
}: {
  profileId: string;
  initial: {
    displayName: string;
    bio: string;
    city: string;
    region: string;
    isPublic: boolean;
    avatarPath: string | null;
    summary: string;
  };
  showSummary: boolean;
}) {
  const [displayName, setDisplayName] = useState(initial.displayName);
  const [bio, setBio] = useState(initial.bio);
  const [city, setCity] = useState(initial.city);
  const [region, setRegion] = useState(initial.region);
  const [summary, setSummary] = useState(initial.summary);
  const [isPublic, setIsPublic] = useState(initial.isPublic);
  const [avatarPath, setAvatarPath] = useState(initial.avatarPath);
  const [preview, setPreview] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "saved">("idle");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pending, startTransition] = useTransition();

  async function uploadAvatar(file: File | undefined) {
    if (!file) return;
    setError(null);
    setBusy(true);

    const extension = file.name.split(".").pop() ?? "jpg";
    const path = `${profileId}/avatar-${crypto.randomUUID()}.${extension}`;
    const supabase = createClient();

    const { error: uploadError } = await supabase.storage
      .from(MEDIA_BUCKET)
      .upload(path, file, { upsert: false });

    setBusy(false);

    if (uploadError) {
      setError(`Upload failed: ${uploadError.message}`);
      return;
    }

    setAvatarPath(path);
    setPreview(URL.createObjectURL(file));
  }

  function save() {
    setError(null);
    setStatus("idle");

    startTransition(async () => {
      const result = await updateProfileAction({
        displayName,
        bio,
        city,
        region,
        isPublic,
        avatarPath,
        summary,
      });

      if ("error" in result) setError(result.error);
      else setStatus("saved");
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Avatar name={displayName} src={preview ?? avatarPath} size="lg" />
        <div>
          <input
            type="file"
            accept="image/*"
            id="avatar"
            className="sr-only"
            onChange={(event) => uploadAvatar(event.target.files?.[0])}
          />
          <Button asChild variant="secondary" size="sm">
            <label htmlFor="avatar" className="cursor-pointer">
              {busy ? "Uploading…" : "Change photo"}
            </label>
          </Button>
        </div>
      </div>

      <Field
        id="displayName"
        label="Display name"
        value={displayName}
        maxLength={60}
        onChange={(event) => setDisplayName(event.target.value)}
      />

      <FieldShell htmlFor="bio" label="Bio">
        <Textarea
          id="bio"
          maxLength={400}
          value={bio}
          onChange={(event) => setBio(event.target.value)}
        />
      </FieldShell>

      {showSummary && (
        <FieldShell
          htmlFor="summary"
          label="Player summary"
          hint="The paragraph at the top of your Sports ID."
        >
          <Textarea
            id="summary"
            maxLength={400}
            value={summary}
            onChange={(event) => setSummary(event.target.value)}
          />
        </FieldShell>
      )}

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

      <label className="flex cursor-pointer items-start gap-3 rounded-card border border-border bg-surface p-4">
        <input
          type="checkbox"
          className="mt-0.5 size-4 accent-[var(--accent)]"
          checked={isPublic}
          onChange={(event) => setIsPublic(event.target.checked)}
        />
        <span>
          <span className="block text-sm font-medium">
            Appear in discovery
          </span>
          <span className="mt-0.5 block text-[13px] text-muted">
            Turn this off and your profile stops appearing in search. Anyone with
            a direct link will no longer be able to open it either.
          </span>
        </span>
      </label>

      {error && (
        <Callout tone="error" role="alert">
          {error}
        </Callout>
      )}
      {status === "saved" && <Callout tone="success">Saved.</Callout>}

      <Button variant="primary" disabled={pending || busy} onClick={save}>
        {pending ? "Saving…" : "Save changes"}
      </Button>
    </div>
  );
}
