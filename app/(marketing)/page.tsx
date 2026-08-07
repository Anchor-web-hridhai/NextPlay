import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { MarketingHeader } from "@/components/marketing/marketing-header";
import { NumberedCard } from "@/components/marketing/numbered-card";
import { SportsIdPreview } from "@/components/marketing/sports-id-preview";
import { Chip } from "@/components/shared/chip";
import { SectionHeader } from "@/components/shared/section-header";
import { SourceTag } from "@/components/shared/source-tag";
import { Button } from "@/components/ui/button";
import { BRAND } from "@/lib/brand";
import { PLAYER_LEVELS } from "@/types/domain";

const WHAT_YOU_GET = [
  {
    title: "Sports ID",
    body: "One page that holds your position, level, stats, teams, achievements and highlights — with every figure labelled by where it came from.",
  },
  {
    title: "Highlight reel",
    body: "Post clips and match results as they happen. Scouts see the moment alongside the record, not a CV written six months later.",
  },
  {
    title: "Open discovery",
    body: "Scouts and academies filter by sport, position, level, age band and city. No agent, no introduction, no fee to appear in results.",
  },
  {
    title: "Real opportunities",
    body: "Trials, tournaments, camps and programmes posted by verified clubs, with applications you can track from submitted to accepted.",
  },
];

const SAFEGUARDS = [
  {
    chip: "Location",
    title: "Stops at the city",
    body: "Precise coordinates sit in columns no public policy reads. An under-18 resolves to city and region, and nothing finer.",
  },
  {
    chip: "Contact",
    title: "Gated by verification",
    body: "Messaging an under-18 requires an approved scout or organization record. The rule is enforced in the database, on every send.",
  },
  {
    chip: "Badges",
    title: "Reviewed, never claimed",
    body: "A badge comes from an approved record with evidence and a named reviewer. Nobody can grant themselves one.",
  },
];

export default function LandingPage() {
  return (
    <>
      <MarketingHeader />

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        {/* Decorative rings, echoing the two outlined circles in the reference. */}
        <span
          aria-hidden
          className="pointer-events-none absolute left-[6%] top-28 size-10 rounded-full border border-border"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute right-[8%] top-40 size-10 rounded-full border border-border"
        />

        <div className="mx-auto max-w-5xl px-5 pb-20 pt-20 text-center sm:pt-28">
          <Chip tone="accent">Grassroots football</Chip>

          <h1 className="display-hero mt-8 text-[13vw] leading-[0.9] sm:text-6xl lg:text-8xl">
            Get seen for
            <br />
            what you did
          </h1>

          <p className="mx-auto mt-7 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
            {BRAND.name} gives every player a Sports ID — stats, highlights,
            teams and achievements in one place — and gives scouts, academies
            and clubs a way to find them that does not depend on knowing
            somebody.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Button asChild variant="primary" size="lg">
              <Link href="/signup">
                Create your Sports ID
                <ArrowRight aria-hidden />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/signup?role=scout">I scout players</Link>
            </Button>
          </div>

          <p className="mx-auto mt-7 max-w-lg text-sm text-muted">
            Free to start. Under-18 profiles hide precise location, and only
            verified scouts and organizations can open a conversation.{" "}
            <Link href="/safety" className="text-foreground underline underline-offset-4">
              How safety works
            </Link>
          </p>
        </div>

        {/* Level strip — the product's own vocabulary, in place of borrowed logos. */}
        <div className="border-t border-border">
          <ul className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-8 gap-y-3 px-5 py-5">
            {PLAYER_LEVELS.map((level) => (
              <li
                key={level}
                className="label-caps text-[11px] text-muted/70"
              >
                {level}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* What you get */}
      <section className="mx-auto max-w-6xl px-5 py-24">
        <SectionHeader eyebrow="The product" title="What you get" />

        <div className="mt-12 grid gap-4 sm:grid-cols-2">
          {WHAT_YOU_GET.map((item, index) => (
            <NumberedCard key={item.title} index={index + 1} title={item.title}>
              {item.body}
            </NumberedCard>
          ))}
        </div>
      </section>

      {/* Provenance — the reason the product is worth trusting. */}
      <section className="border-y border-border bg-surface/40">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-24 lg:grid-cols-2 lg:items-center lg:gap-16">
          <div>
            <SectionHeader
              align="left"
              eyebrow="Trust"
              title="A number means nothing until you know where it came from"
              description={`Anyone can type "30 goals" into a profile. So every stat and achievement on ${BRAND.name} carries its source, and the tag is rendered from that field — there is no path through the interface that shows a figure without saying how it got there.`}
            />

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <div className="rounded-card border border-border bg-surface p-5">
                <SourceTag source="self_reported" />
                <p className="mt-3 font-display font-semibold">
                  Entered by the player
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">
                  Useful, and honest about being unconfirmed. Shown everywhere
                  the figure appears, including search results and shortlists.
                </p>
              </div>
              <div className="rounded-card border border-border bg-surface p-5">
                <SourceTag source="verified" />
                <p className="mt-3 font-display font-semibold">
                  Backed by evidence
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">
                  Checked against a match record, club confirmation or event
                  result, with a named reviewer attached to the approval.
                </p>
              </div>
            </div>
          </div>

          <SportsIdPreview />
        </div>
      </section>

      {/* Safeguarding */}
      <section className="mx-auto max-w-6xl px-5 py-24">
        <SectionHeader
          eyebrow="Safeguarding"
          title="Most players here are under 18"
          description="The rules are enforced accordingly — in the data model, not only in the policy page."
        />

        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {SAFEGUARDS.map((item) => (
            <article
              key={item.title}
              className="flex flex-col rounded-card border border-border bg-surface p-6"
            >
              <Chip>{item.chip}</Chip>
              <h3 className="section-title mt-8 text-xl">{item.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                {item.body}
              </p>
            </article>
          ))}
        </div>

        <div className="mt-8 flex justify-center">
          <Button asChild variant="outline">
            <Link href="/safety">
              Read the full policy
              <ArrowRight aria-hidden />
            </Link>
          </Button>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-4xl px-5 py-24 text-center">
          <h2 className="display-hero text-4xl sm:text-6xl">{BRAND.tagline}</h2>
          <p className="mx-auto mt-6 max-w-lg text-muted">
            Set up a Sports ID in a few minutes. No cost, no agent, no
            gatekeeper.
          </p>
          <Button asChild variant="primary" size="lg" className="mt-9">
            <Link href="/signup">
              Get started
              <ArrowRight aria-hidden />
            </Link>
          </Button>
        </div>
      </section>
    </>
  );
}
