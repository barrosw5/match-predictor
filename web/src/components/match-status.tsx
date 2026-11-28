import { T } from "@/lib/i18n";
import type { LiveScore } from "@/lib/live";

/** "67'", "Half-time", "Full time"… for a match that has started. */
export function MatchStatus({ score }: { score: LiveScore }) {
  if (score.phase === "playing" || score.phase === "halftime")
    return (
      <span className="inline-flex items-center gap-1 font-semibold text-bad-ink">
        <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
        {score.phase === "halftime" ? <T en="HT" pt="Int." /> : <span className="tnum">{score.clock || <T en="Live" pt="Direto" />}</span>}
      </span>
    );
  if (score.phase === "off")
    return (
      <span className="text-ink-3">
        <T en="Postponed" pt="Adiado" />
      </span>
    );
  return (
    <span className="text-ink-2">
      <T en="Final" pt="Final" />
      {score.phase === "extra" && (
        <span className="block text-[11px] text-ink-3">
          <T en="after extra time" pt="após prolong." />
        </span>
      )}
    </span>
  );
}
