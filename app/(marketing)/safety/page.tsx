import type { Metadata } from "next";
import Link from "next/link";

import { MarketingHeader } from "@/components/marketing/marketing-header";
import { Callout } from "@/components/shared/callout";
import { Button } from "@/components/ui/button";
import { BRAND } from "@/lib/brand";

export const metadata: Metadata = {
  title: "Safety",
  description:
    "How NextPlay protects under-18 players: location limits, gated contact, reviewed verification, and reporting.",
};

const SECTIONS = [
  {
    id: "minors",
    heading: "Under-18 accounts",
    paragraphs: [
      "A player's date of birth is stored, but it is never sent to a browser. Age is computed on the server and only the resulting number is published, so a profile can say “16” without exposing a birthday that could be used to impersonate someone.",
      "Precise coordinates live in columns that no public access policy reads. Location on a minor's profile resolves to city and region — enough for a scout to know whether a trial is reachable, not enough to find a school gate.",
    ],
  },
  {
    id: "contact",
    heading: "Who can start a conversation",
    paragraphs: [
      "Opening a conversation with an under-18 requires an approved scout or organization verification. A pending request does not count. This is checked when the conversation is created and re-checked on every message, so losing a verification ends the ability to send.",
      "The check runs inside the database rather than in the interface. If someone bypassed the app entirely and called the API directly, the same rule would refuse the write.",
    ],
  },
  {
    id: "verification",
    heading: "What a badge means",
    paragraphs: [
      "Verification is a reviewed record, not a setting. Each one carries a type, the evidence submitted, the reviewer who approved it, and the time of approval. Users can request verification; they cannot grant, edit or remove their own once it has been decided.",
      "Identity verification confirms a person is who they say they are. Scout and organization verification additionally confirms an affiliation with a club, academy or programme — that is the one that unlocks contact with minors.",
    ],
  },
  {
    id: "stats",
    heading: "Self-reported and verified figures",
    paragraphs: [
      "Players enter their own stats and achievements, and those are marked self-reported wherever they appear — on the profile, in search results, and inside a scout's shortlist. A figure only loses that tag when it has been checked against a match record, club confirmation or event result.",
      "Players cannot mark their own figures as verified. The write path for a player is restricted to self-reported entries, so promoting a number always requires a review.",
    ],
  },
  {
    id: "reporting",
    heading: "Blocking and reporting",
    paragraphs: [
      "Blocking is symmetric and applies everywhere: a blocked pair cannot message, comment, follow, or see each other's profiles. Reports can be filed against a profile, post, message or opportunity, and are reviewed by the moderation team.",
      "Guardian consent is recorded against a young player's profile with the guardian's name, contact address, and the time consent was given.",
    ],
  },
];

export default function SafetyPage() {
  return (
    <>
      <MarketingHeader />

      <main className="mx-auto max-w-3xl px-5 pb-24 pt-8">
        <p className="label-caps text-[11px] text-muted">Safety</p>
        <h1 className="mt-3 text-4xl font-bold leading-[1.1] sm:text-5xl">
          The rules that protect young players
        </h1>
        <p className="mt-5 text-lg leading-relaxed text-muted">
          Most people on {BRAND.name} are under 18. That fact shapes the data
          model, not just the policy page — what follows describes behaviour that
          is enforced in the system itself.
        </p>

        <nav aria-label="On this page" className="mt-10 border-y border-border py-4">
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {SECTIONS.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="text-sm text-muted underline-offset-4 transition-colors duration-[160ms] hover:text-foreground hover:underline"
                >
                  {section.heading}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-12 space-y-12">
          {SECTIONS.map((section) => (
            <section key={section.id} id={section.id} className="scroll-mt-8">
              <h2 className="text-2xl font-semibold">{section.heading}</h2>
              {section.paragraphs.map((paragraph) => (
                <p
                  key={paragraph.slice(0, 32)}
                  className="mt-4 leading-relaxed text-muted"
                >
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
        </div>

        <Callout tone="warning" title="Something is wrong" className="mt-14">
          <p>
            If you have a concern about a person, a message or a listing, report
            it from the item itself, or write to{" "}
            <a href={`mailto:${BRAND.support.email}`}>{BRAND.support.email}</a>.
            Reports about a minor&rsquo;s safety are prioritised.
          </p>
        </Callout>

        <div className="mt-10 flex flex-wrap gap-3">
          <Button asChild variant="primary">
            <Link href="/signup">Create an account</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/pricing">See pricing</Link>
          </Button>
        </div>
      </main>
    </>
  );
}
