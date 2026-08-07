"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export type MessageActionResult = { error: string } | undefined;

/**
 * Opens a conversation with someone, or returns the existing one.
 *
 * The `can_message` check here is a courtesy so the UI can explain *why* it
 * refused. The rule itself is enforced by the insert policy on
 * `conversation_members`, which re-runs the same function — bypassing this
 * action gets you a policy violation, not a conversation.
 */
export async function startConversationAction(
  recipientId: string,
): Promise<MessageActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in to send a message." };
  if (user.id === recipientId) return { error: "You cannot message yourself." };

  const { data: allowed, error: gateError } = await supabase.rpc("can_message", {
    sender: user.id,
    recipient: recipientId,
  });

  if (gateError) return { error: gateError.message };
  if (!allowed) {
    return {
      error:
        "You need an approved scout or organization verification before you can contact this player.",
    };
  }

  // Reuse an existing thread rather than stacking duplicates.
  const { data: mine } = await supabase
    .from("conversation_members")
    .select("conversation_id")
    .eq("profile_id", user.id);

  const myConversationIds = (mine ?? []).map((row) => row.conversation_id);

  if (myConversationIds.length > 0) {
    const { data: shared } = await supabase
      .from("conversation_members")
      .select("conversation_id")
      .eq("profile_id", recipientId)
      .in("conversation_id", myConversationIds)
      .limit(1);

    if (shared && shared.length > 0) {
      redirect(`/messages/${shared[0].conversation_id}`);
    }
  }

  const { data: conversation, error: createError } = await supabase
    .from("conversations")
    .insert({ created_by: user.id })
    .select("id")
    .single();

  if (createError) return { error: createError.message };

  const { error: membersError } = await supabase
    .from("conversation_members")
    .insert([
      { conversation_id: conversation.id, profile_id: user.id },
      { conversation_id: conversation.id, profile_id: recipientId },
    ]);

  if (membersError) return { error: membersError.message };

  revalidatePath("/messages");
  redirect(`/messages/${conversation.id}`);
}

export async function sendMessageAction(
  conversationId: string,
  body: string,
): Promise<MessageActionResult> {
  const trimmed = body.trim();
  if (!trimmed) return { error: "Write something first." };
  if (trimmed.length > 4000) return { error: "That message is too long." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Your session has expired." };

  const { error } = await supabase.from("messages").insert({
    conversation_id: conversationId,
    sender_id: user.id,
    body: trimmed,
  });

  if (error) {
    // The insert policy re-checks `can_message` on every send, so this is the
    // path a sender takes after being blocked or losing a verification.
    return {
      error:
        "That message could not be sent. You may have been blocked, or your verification may no longer be active.",
    };
  }

  revalidatePath(`/messages/${conversationId}`);
}
