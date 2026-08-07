import { Callout } from "@/components/shared/callout";
import { BRAND } from "@/lib/brand";

/**
 * Shown at the top of any thread involving an under-18 player.
 *
 * Wording differs by side: the adult is told what is expected of them, the
 * young player is told what to do if something is wrong. A single neutral
 * notice would serve neither.
 */
export function SafetyBanner({
  audience,
}: {
  audience: "adult" | "minor";
}) {
  if (audience === "adult") {
    return (
      <Callout tone="warning" title="This player is under 18">
        <p>
          Keep the conversation about football and about the club you represent.
          Do not ask for a home address, a personal phone number, or to meet
          without a parent or guardian present. Messages here can be reported and
          reviewed.
        </p>
      </Callout>
    );
  }

  return (
    <Callout tone="warning" title="Talking to an adult">
      <p>
        This person has a verified scout or club account, but you should still
        tell a parent, guardian or coach about this conversation. Never share your
        home address or agree to meet alone. If anything feels wrong, block and
        report them, or write to{" "}
        <a href={`mailto:${BRAND.support.email}`}>{BRAND.support.email}</a>.
      </p>
    </Callout>
  );
}
