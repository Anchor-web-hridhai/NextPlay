import type { Metadata } from "next";
import Link from "next/link";

import { markNotificationsReadAction } from "@/app/(app)/notifications/actions";
import { Chip } from "@/components/shared/chip";
import { EmptyState } from "@/components/shared/empty-state";
import { SectionHeader } from "@/components/shared/section-header";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { relativeTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Notifications" };

type Payload = {
  name?: string;
  handle?: string;
  role?: string;
  title?: string;
  status?: string;
  post_id?: string;
  conversation_id?: string;
  anonymous?: boolean;
};

/**
 * Notification copy is built here rather than stored, so wording can change
 * without a migration. The payload carries facts; this turns them into English.
 */
function describe(kind: string, payload: Payload): { text: string; href?: string } {
  const who = payload.name ?? "Someone";

  switch (kind) {
    case "new_follower":
      return {
        text: `${who} started following you.`,
        href: payload.handle ? `/p/${payload.handle}` : undefined,
      };
    case "post_liked":
      return { text: `${who} liked your post.`, href: "/home" };
    case "post_commented":
      return { text: `${who} commented on your post.`, href: "/home" };
    case "new_message":
      return {
        text: `${who} sent you a message.`,
        href: payload.conversation_id
          ? `/messages/${payload.conversation_id}`
          : "/messages",
      };
    case "new_application":
      return {
        text: `${who} applied to ${payload.title ?? "your listing"}.`,
        href: "/opportunities",
      };
    case "application_status":
      return {
        text: `Your application to ${payload.title ?? "a listing"} is now ${payload.status}.`,
        href: "/opportunities",
      };
    case "profile_saved":
      return payload.anonymous
        ? {
            // Deliberately unnamed: a young player is told there is interest,
            // not which adult is watching them.
            text: "A verified club or scout saved your profile.",
          }
        : { text: `${who} saved your profile.`, href: payload.handle ? `/p/${payload.handle}` : undefined };
    default:
      return { text: "Something happened." };
  }
}

export default async function NotificationsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: notifications } = await supabase
    .from("notifications")
    .select("id, kind, payload, read_at, created_at")
    .eq("recipient_id", user.id)
    .order("created_at", { ascending: false })
    .limit(60);

  const rows = notifications ?? [];
  const unread = rows.filter((row) => !row.read_at).length;

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <SectionHeader
        align="left"
        eyebrow="Activity"
        title="Notifications"
        action={
          unread > 0 ? (
            <form action={markNotificationsReadAction}>
              <Button type="submit" variant="secondary" size="sm">
                Mark all read
              </Button>
            </form>
          ) : undefined
        }
      />

      {rows.length === 0 ? (
        <EmptyState
          title="Nothing yet"
          description="Follows, likes, comments, messages and application updates land here."
        />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-card border border-border">
          {rows.map((notification) => {
            const { text, href } = describe(
              notification.kind,
              notification.payload as Payload,
            );

            const body = (
              <div className="flex items-start gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm">{text}</p>
                  <p className="mt-0.5 text-[13px] text-muted">
                    {relativeTime(notification.created_at)}
                  </p>
                </div>
                {!notification.read_at && <Chip tone="accent">New</Chip>}
              </div>
            );

            return (
              <li key={notification.id} className="bg-surface">
                {href ? (
                  <Link
                    href={href}
                    className="block transition-colors duration-150 hover:bg-surface-2"
                  >
                    {body}
                  </Link>
                ) : (
                  body
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
