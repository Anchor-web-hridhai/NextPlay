import type { Metadata } from "next";
import Link from "next/link";

import { CoachChat, type CoachMessage } from "@/components/features/coach/coach-chat";
import { ProfileScoreCard } from "@/components/features/coach/profile-score-card";
import { VideoAnalysis } from "@/components/features/coach/video-analysis";
import { EmptyState } from "@/components/shared/empty-state";
import { SectionHeader } from "@/components/shared/section-header";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { isCoachConfigured } from "@/lib/ai/coach";
import { loadProfileScore } from "@/lib/queries/profile-score";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Coach" };

export default async function CoachPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.role !== "player") {
    return (
      <EmptyState
        title="Coach is for players"
        description="It works from a player's own record — position, level, stats and profile completeness."
        action={
          <Button asChild variant="secondary" size="sm">
            <Link href="/home">Back to home</Link>
          </Button>
        }
      />
    );
  }

  // Most recent thread, so a reload continues the conversation.
  const { data: threads } = await supabase
    .from("ai_conversations")
    .select("id")
    .eq("profile_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1);

  const threadId = threads?.[0]?.id ?? null;

  const [{ data: history }, score] = await Promise.all([
    threadId
      ? supabase
          .from("ai_messages")
          .select("role, content")
          .eq("conversation_id", threadId)
          .order("created_at")
          .limit(50)
      : Promise.resolve({ data: [] as CoachMessage[] }),
    loadProfileScore(supabase, user.id),
  ]);

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-8">
        <SectionHeader
          align="left"
          eyebrow="Coach"
          title="Work on the right things"
          description="Guidance grounded in your own record, plus a check on the clips you upload."
        />

        <Tabs defaultValue="chat">
          <TabsList>
            <TabsTrigger value="chat">Ask the coach</TabsTrigger>
            <TabsTrigger value="video">Video analysis (beta)</TabsTrigger>
          </TabsList>

          <TabsContent value="chat" className="pt-6">
            <CoachChat
              conversationId={threadId}
              initialMessages={(history ?? []) as CoachMessage[]}
              modelConfigured={isCoachConfigured()}
            />
          </TabsContent>

          <TabsContent value="video" className="pt-6">
            <VideoAnalysis />
          </TabsContent>
        </Tabs>
      </div>

      <aside className="lg:sticky lg:top-20 lg:self-start">
        {score ? (
          <ProfileScoreCard score={score} />
        ) : (
          <EmptyState
            title="No player profile yet"
            description="Finish onboarding and your score appears here."
            action={
              <Button asChild variant="primary" size="sm">
                <Link href="/onboarding">Finish setup</Link>
              </Button>
            }
          />
        )}
      </aside>
    </div>
  );
}
