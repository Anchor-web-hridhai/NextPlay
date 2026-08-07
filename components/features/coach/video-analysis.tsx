"use client";

import { useRef, useState } from "react";

import { Callout } from "@/components/shared/callout";
import { Chip } from "@/components/shared/chip";
import { Button } from "@/components/ui/button";

type Probe = {
  name: string;
  sizeMb: string;
  durationSeconds: number | null;
  width: number | null;
  height: number | null;
};

/**
 * Video analysis — demo.
 *
 * Everything shown here is read from the file itself in the browser: duration,
 * resolution and size, plus checks derived from those. No model runs, nothing
 * is uploaded, and no judgement about play is produced. It is labelled that way
 * on screen, because a panel that looked like it had watched the footage and
 * had not would be the single most dishonest thing in this product.
 */
export function VideoAnalysis() {
  const [probe, setProbe] = useState<Probe | null>(null);
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [objectUrl, setObjectUrl] = useState<string | null>(null);

  function inspect(file: File | undefined) {
    if (!file) return;
    setError(null);

    if (!file.type.startsWith("video/")) {
      setError("Choose a video file.");
      return;
    }

    if (objectUrl) URL.revokeObjectURL(objectUrl);
    const url = URL.createObjectURL(file);
    setObjectUrl(url);

    const probeVideo = document.createElement("video");
    probeVideo.preload = "metadata";
    probeVideo.onloadedmetadata = () => {
      setProbe({
        name: file.name,
        sizeMb: (file.size / (1024 * 1024)).toFixed(1),
        durationSeconds: Number.isFinite(probeVideo.duration)
          ? Math.round(probeVideo.duration)
          : null,
        width: probeVideo.videoWidth || null,
        height: probeVideo.videoHeight || null,
      });
    };
    probeVideo.onerror = () => setError("That file could not be read.");
    probeVideo.src = url;
  }

  const checks = probe
    ? [
        {
          label: "Length",
          pass: probe.durationSeconds !== null && probe.durationSeconds <= 120,
          detail:
            probe.durationSeconds === null
              ? "Unknown"
              : `${probe.durationSeconds}s — a scout watches the first thirty seconds. Keep a reel under two minutes.`,
        },
        {
          label: "Resolution",
          pass: (probe.height ?? 0) >= 720,
          detail: probe.height
            ? `${probe.width}×${probe.height} — 720p or better is worth the upload.`
            : "Unknown",
        },
        {
          label: "File size",
          pass: Number(probe.sizeMb) <= 100,
          detail: `${probe.sizeMb} MB — the upload limit is 100 MB.`,
        },
      ]
    : [];

  return (
    <div className="space-y-5">
      <Callout tone="warning" title="Demo — no analysis is performed">
        <p>
          This reads the file&rsquo;s duration, resolution and size in your
          browser and checks them against upload guidance. It does not watch the
          footage, does not detect players or events, and produces no assessment
          of how you played. Nothing here is uploaded.
        </p>
      </Callout>

      <div>
        <input
          type="file"
          accept="video/*"
          id="analysis-file"
          className="sr-only"
          onChange={(event) => inspect(event.target.files?.[0])}
        />
        <Button asChild variant="secondary">
          <label htmlFor="analysis-file" className="cursor-pointer">
            Choose a clip
          </label>
        </Button>
      </div>

      {error && (
        <Callout tone="error" role="alert">
          {error}
        </Callout>
      )}

      {probe && (
        <>
          {objectUrl && (
            <video
              ref={videoRef}
              src={objectUrl}
              controls
              playsInline
              className="w-full rounded-card border border-border"
            />
          )}

          <dl className="divide-y divide-border overflow-hidden rounded-card border border-border">
            {checks.map((check) => (
              <div key={check.label} className="flex gap-4 bg-surface p-4">
                <dt className="w-28 shrink-0">
                  <span className="label-caps text-[10px] text-muted">
                    {check.label}
                  </span>
                </dt>
                <dd className="min-w-0 flex-1 text-sm text-muted">
                  {check.detail}
                </dd>
                <Chip tone={check.pass ? "accent" : "default"}>
                  {check.pass ? "Good" : "Check"}
                </Chip>
              </div>
            ))}
          </dl>
        </>
      )}
    </div>
  );
}
