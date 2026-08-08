import type { Metadata } from "next";
import Link from "next/link";

import { OpportunityForm } from "@/components/features/opportunities/opportunity-form";
import { EmptyState } from "@/components/shared/empty-state";
import { SectionHeader } from "@/components/shared/section-header";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Post an opportunity" };

export default async function NewOpportunityPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [{ data: profile }, { data: sports }] = await Promise.all([
    supabase.from("profiles").select("role").eq("id", user.id).maybeSingle(),
    supabase.from("sports").select("id, name").eq("is_active", true).order("name"),
  ]);

  if (profile?.role !== "organization") {
    return (
      <EmptyState
        title="Only academies and clubs can post opportunities"
        description="Trials and programmes come from organizations so applicants know who is running them."
        action={
          <Button asChild variant="secondary" size="sm">
            <Link href="/opportunities">Browse opportunities</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <SectionHeader
        align="left"
        eyebrow="New listing"
        title="Post an opportunity"
      />
      <OpportunityForm sports={sports ?? []} />
    </div>
  );
}
