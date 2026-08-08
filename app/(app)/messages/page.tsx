import type { Metadata } from "next";
import Link from "next/link";

import { Avatar } from "@/components/shared/avatar";
import { EmptyState } from "@/components/shared/empty-state";
import { SectionHeader } from "@/components/shared/section-header";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { relativeTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Messages" };

export default async function MessagesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: memberships } = await supabase
    .from("conversation_members")
    .select("conversation_id")
    .eq("profile_id", user.id);

  const conversationIds = (memberships ?? []).map((row) => row.conversation_id);

  if (conversationIds.length === 0) {
    return (
      <div className="space-y-8">
        <SectionHeader align="left" eyebrow="Messages" title="Conversations" />
        <EmptyState
          title="No conversations yet"
          description="Threads start from a player's profile. Contacting an under-18 player requires an approved scout or organization verification."
          action={
            <Button asChild variant="secondary" size="sm">
              <Link href="/discover">Find players</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const [{ data: others }, { data: messages }] = await Promise.all([
    supabase
      .from("conversation_members")
      .select("conversation_id, profile_id")
      .in("conversation_id", conversationIds)
      .neq("profile_id", user.id),
    supabase
      .from("messages")
      .select("conversation_id, body, created_at, sender_id")
      .in("conversation_id", conversationIds)
      .order("created_at", { ascending: false })
      .limit(300),
  ]);

  const otherIds = Array.from(
    new Set((others ?? []).map((row) => row.profile_id)),
  );

  const { data: profiles } = otherIds.length
    ? await supabase
        .from("profiles")
        .select("id, handle, display_name, avatar_url, role")
        .in("id", otherIds)
    : { data: [] };

  const profileById = new Map(
    (profiles ?? []).map((profile) => [profile.id, profile]),
  );

  // Messages arrive newest first, so the first hit per conversation is the
  // latest one.
  const latestByConversation = new Map<
    string,
    { body: string; createdAt: string; fromMe: boolean }
  >();
  for (const message of messages ?? []) {
    if (latestByConversation.has(message.conversation_id)) continue;
    latestByConversation.set(message.conversation_id, {
      body: message.body,
      createdAt: message.created_at,
      fromMe: message.sender_id === user.id,
    });
  }

  const threads = (others ?? [])
    .map((row) => ({
      conversationId: row.conversation_id,
      other: profileById.get(row.profile_id),
      latest: latestByConversation.get(row.conversation_id),
    }))
    .sort((a, b) =>
      (b.latest?.createdAt ?? "").localeCompare(a.latest?.createdAt ?? ""),
    );

  return (
    <div className="space-y-8">
      <SectionHeader align="left" eyebrow="Messages" title="Conversations" />

      <ul className="divide-y divide-border overflow-hidden rounded-card border border-border">
        {threads.map((thread) => (
          <li key={thread.conversationId}>
            <Link
              href={`/messages/${thread.conversationId}`}
              className="flex items-center gap-4 bg-surface p-4 transition-colors duration-150 hover:bg-surface-2"
            >
              <Avatar
                name={thread.other?.display_name ?? "Unknown"}
                src={thread.other?.avatar_url ?? null}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate font-display font-semibold">
                  {thread.other?.display_name ?? "Unknown"}
                </p>
                <p className="truncate text-[13px] text-muted">
                  {thread.latest
                    ? `${thread.latest.fromMe ? "You: " : ""}${thread.latest.body}`
                    : "No messages yet"}
                </p>
              </div>
              {thread.latest && (
                <span className="shrink-0 text-[13px] text-muted">
                  {relativeTime(thread.latest.createdAt)}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
