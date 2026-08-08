import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BadgeCheck } from "lucide-react";

import { MessageComposer } from "@/components/features/messaging/message-composer";
import { SafetyBanner } from "@/components/features/messaging/safety-banner";
import { Avatar } from "@/components/shared/avatar";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { cn, isMinor, relativeTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Conversation" };

export default async function ConversationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  // Membership is enforced by RLS: a non-member simply gets nothing back.
  const { data: members } = await supabase
    .from("conversation_members")
    .select("profile_id")
    .eq("conversation_id", id);

  if (!members || members.length === 0) notFound();
  if (!members.some((member) => member.profile_id === user.id)) notFound();

  const otherId = members.find((member) => member.profile_id !== user.id)
    ?.profile_id;

  const [{ data: messages }, { data: profiles }, { data: me }] =
    await Promise.all([
      supabase
        .from("messages")
        .select("id, sender_id, body, created_at")
        .eq("conversation_id", id)
        .order("created_at"),
      supabase
        .from("profiles")
        .select("id, handle, display_name, avatar_url, role, date_of_birth")
        .in("id", members.map((member) => member.profile_id)),
      supabase
        .from("profiles")
        .select("date_of_birth, role")
        .eq("id", user.id)
        .maybeSingle(),
    ]);

  const other = (profiles ?? []).find((profile) => profile.id === otherId);

  const { data: verified } = other
    ? await supabase
        .from("verifications")
        .select("type")
        .eq("subject_profile_id", other.id)
        .eq("status", "approved")
        .eq("type", "identity")
        .maybeSingle()
    : { data: null };

  // `date_of_birth` is only readable for your own row and — through the
  // read-public-profiles policy — for people you are in a thread with. The
  // banner needs to know which side of the conversation is the young one.
  const viewerIsMinor = isMinor(me?.date_of_birth ?? null);
  const otherIsMinor = isMinor(other?.date_of_birth ?? null);

  // Opening a thread is what marks it read. The top-bar badge counts from the
  // same column, so it clears on the next navigation.
  await supabase.rpc("mark_conversation_read", { p_conversation: id });

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-2xl flex-col">
      <header className="flex items-center gap-3 border-b border-border pb-4">
        <Button asChild variant="ghost" size="icon" aria-label="Back to messages">
          <Link href="/messages">
            <ArrowLeft aria-hidden />
          </Link>
        </Button>

        {other && (
          <>
            <Avatar name={other.display_name} src={other.avatar_url} size="sm" />
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 truncate font-display font-semibold">
                <Link href={`/p/${other.handle}`} className="hover:underline">
                  {other.display_name}
                </Link>
                {verified && (
                  <BadgeCheck className="size-4 text-accent" aria-label="Verified" />
                )}
              </p>
              <p className="truncate text-[13px] text-muted">{other.role}</p>
            </div>
          </>
        )}
      </header>

      {(otherIsMinor || viewerIsMinor) && (
        <div className="pt-4">
          <SafetyBanner audience={viewerIsMinor ? "minor" : "adult"} />
        </div>
      )}

      <ol className="flex-1 space-y-3 py-6">
        {(messages ?? []).length === 0 && (
          <li className="text-sm text-muted">
            No messages yet. Say why you are getting in touch.
          </li>
        )}

        {(messages ?? []).map((message) => {
          const fromMe = message.sender_id === user.id;
          return (
            <li
              key={message.id}
              className={cn("flex", fromMe ? "justify-end" : "justify-start")}
            >
              <div
                className={cn(
                  "max-w-[80%] rounded-card px-4 py-2.5",
                  fromMe
                    ? "bg-accent text-accent-foreground"
                    : "border border-border bg-surface",
                )}
              >
                <p className="whitespace-pre-line text-sm leading-relaxed">
                  {message.body}
                </p>
                <p
                  className={cn(
                    "mt-1 text-[11px]",
                    fromMe ? "text-accent-foreground/70" : "text-muted",
                  )}
                >
                  {relativeTime(message.created_at)}
                </p>
              </div>
            </li>
          );
        })}
      </ol>

      <MessageComposer conversationId={id} />
    </div>
  );
}
