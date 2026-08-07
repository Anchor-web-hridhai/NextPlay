import { Callout } from "@/components/shared/callout";
import { isSupabaseConfigured } from "@/lib/supabase/config";

/**
 * Shown on the auth screens when no Supabase project is attached.
 *
 * The alternative — letting the forms look functional and fail on submit — is
 * worse: a form that cannot possibly work should say so before it is filled in.
 */
export function SetupNotice() {
  if (isSupabaseConfigured()) return null;

  return (
    <Callout tone="warning" title="Backend not connected" className="mb-6">
      <p>
        Copy <code className="font-mono text-[12px]">.env.example</code> to{" "}
        <code className="font-mono text-[12px]">.env.local</code>, add your
        Supabase URL and anon key, then run the migrations in{" "}
        <code className="font-mono text-[12px]">supabase/migrations/</code>.
        Until then these forms cannot create an account.
      </p>
    </Callout>
  );
}
