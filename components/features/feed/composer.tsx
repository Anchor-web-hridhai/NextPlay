"use client";

import { useRef, useState, useTransition } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";

import { createPostAction } from "@/app/(app)/home/actions";
import { Avatar } from "@/components/shared/avatar";
import { Callout } from "@/components/shared/callout";
import { Button } from "@/components/ui/button";
import { FieldShell } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { OptionGroup } from "@/components/ui/option-group";
import { MEDIA_BUCKET } from "@/lib/storage";
import { createClient } from "@/lib/supabase/client";
import { POST_TYPES, type PostType } from "@/types/domain";

const TYPE_LABEL: Record<PostType, string> = {
  highlight: "Highlight",
  match_result: "Match result",
  training: "Training",
  achievement: "Achievement",
  image: "Photo",
};

const MAX_FILE_BYTES = 100 * 1024 * 1024;

type Pending = {
  file: File;
  previewUrl: string;
  mediaType: "video" | "image";
};

/**
 * Uploads go straight from the browser to Supabase Storage, then the server
 * action records the row. Routing 100 MB of video through a server action would
 * mean buffering it twice for no benefit — the storage policy scopes writes to
 * the user's own `<profile-id>/` prefix, so the client cannot misfile it.
 */
export function Composer({
  profileId,
  displayName,
  avatarUrl,
}: {
  profileId: string;
  displayName: string;
  avatarUrl: string | null;
}) {
  const [type, setType] = useState<PostType>("highlight");
  const [caption, setCaption] = useState("");
  const [eventName, setEventName] = useState("");
  const [opponent, setOpponent] = useState("");
  const [playedOn, setPlayedOn] = useState("");
  const [pendingMedia, setPendingMedia] = useState<Pending[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, startTransition] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);

  const isMatch = type === "match_result";
  const busy = uploading || submitting;

  function addFiles(files: FileList | null) {
    if (!files) return;
    const next: Pending[] = [];
    for (const file of Array.from(files).slice(0, 8 - pendingMedia.length)) {
      if (file.size > MAX_FILE_BYTES) {
        setError(`${file.name} is over 100 MB.`);
        continue;
      }
      const mediaType = file.type.startsWith("video/") ? "video" : "image";
      next.push({ file, mediaType, previewUrl: URL.createObjectURL(file) });
    }
    setPendingMedia((current) => [...current, ...next]);
  }

  function removeAt(index: number) {
    setPendingMedia((current) => {
      URL.revokeObjectURL(current[index].previewUrl);
      return current.filter((_, position) => position !== index);
    });
  }

  async function submit() {
    setError(null);

    if (!caption.trim() && pendingMedia.length === 0) {
      setError("Add a caption or some media.");
      return;
    }

    setUploading(true);
    const supabase = createClient();
    const uploaded: Array<{
      mediaType: "video" | "image";
      storagePath: string;
      durationSeconds: number | null;
    }> = [];

    for (const item of pendingMedia) {
      const extension = item.file.name.split(".").pop() ?? "bin";
      const path = `${profileId}/${crypto.randomUUID()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from(MEDIA_BUCKET)
        .upload(path, item.file, { cacheControl: "3600", upsert: false });

      if (uploadError) {
        setUploading(false);
        setError(`Upload failed: ${uploadError.message}`);
        return;
      }

      uploaded.push({
        mediaType: item.mediaType,
        storagePath: path,
        durationSeconds: null,
      });
    }

    setUploading(false);

    startTransition(async () => {
      const result = await createPostAction({
        type,
        caption,
        eventName,
        opponent,
        playedOn: playedOn || "",
        media: uploaded,
      });

      if ("error" in result) {
        setError(result.error);
        return;
      }

      for (const item of pendingMedia) URL.revokeObjectURL(item.previewUrl);
      setCaption("");
      setEventName("");
      setOpponent("");
      setPlayedOn("");
      setPendingMedia([]);
      if (fileInput.current) fileInput.current.value = "";
    });
  }

  return (
    <section className="rounded-card border border-border bg-surface p-5">
      <div className="flex gap-4">
        <Avatar name={displayName} src={avatarUrl} />

        <div className="min-w-0 flex-1 space-y-4">
          <OptionGroup
            label="Post type"
            options={POST_TYPES.map((value) => ({
              value,
              label: TYPE_LABEL[value],
            }))}
            value={[type]}
            onChange={([value]) => setType((value as PostType) ?? "highlight")}
          />

          <Textarea
            aria-label="Caption"
            placeholder="What happened?"
            maxLength={600}
            value={caption}
            onChange={(event) => setCaption(event.target.value)}
          />

          {isMatch && (
            <div className="grid gap-4 sm:grid-cols-3">
              <FieldShell htmlFor="eventName" label="Competition">
                <Input
                  id="eventName"
                  value={eventName}
                  onChange={(event) => setEventName(event.target.value)}
                />
              </FieldShell>
              <FieldShell htmlFor="opponent" label="Opponent">
                <Input
                  id="opponent"
                  value={opponent}
                  onChange={(event) => setOpponent(event.target.value)}
                />
              </FieldShell>
              <FieldShell htmlFor="playedOn" label="Date">
                <Input
                  id="playedOn"
                  type="date"
                  value={playedOn}
                  onChange={(event) => setPlayedOn(event.target.value)}
                />
              </FieldShell>
            </div>
          )}

          {pendingMedia.length > 0 && (
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {pendingMedia.map((item, index) => (
                <li
                  key={item.previewUrl}
                  className="relative aspect-square overflow-hidden rounded-card border border-border bg-surface-2"
                >
                  {item.mediaType === "image" ? (
                    // Local object URL, so next/image would add nothing here.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.previewUrl}
                      alt=""
                      className="size-full object-cover"
                    />
                  ) : (
                    <video
                      src={item.previewUrl}
                      className="size-full object-cover"
                      muted
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => removeAt(index)}
                    aria-label={`Remove ${item.file.name}`}
                    className="absolute right-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-black/70 text-white"
                  >
                    <X className="size-3.5" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {error && (
            <Callout tone="error" role="alert">
              {error}
            </Callout>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInput}
              type="file"
              accept="video/*,image/*"
              multiple
              className="sr-only"
              id="composer-media"
              onChange={(event) => addFiles(event.target.files)}
            />
            <Button asChild variant="ghost" size="sm">
              <label htmlFor="composer-media" className="cursor-pointer">
                <ImagePlus aria-hidden />
                Add media
              </label>
            </Button>

            <Button
              variant="primary"
              size="sm"
              className="ml-auto"
              disabled={busy}
              onClick={submit}
            >
              {busy && <Loader2 className="animate-spin" aria-hidden />}
              {uploading ? "Uploading…" : submitting ? "Posting…" : "Post"}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
