"use client";

import { T } from "@/lib/i18n";
import { useLiveScores, type LiveQuery } from "@/lib/live";

import { MatchStatus } from "./match-status";

/** The middle of a match page before its result is published: "vs", then the live score. */
export function LiveScoreboard({ match, awaiting }: { match: LiveQuery & { time: string }; awaiting: boolean }) {
  const score = useLiveScores([match])[match.id];
  if (!score)
    return (
      <>
        <div className="text-lg text-ink-3">vs</div>
        <div className="mt-1 text-xs text-ink-2">
          {awaiting ? (
            <T en="awaiting result" pt="a aguardar resultado" />
          ) : (
            <T en={`kick-off ${match.time}`} pt={`início ${match.time}`} />
          )}
        </div>
      </>
    );
  return (
    <div aria-live="polite">
      {score.phase !== "off" && (
        <div className="figure whitespace-nowrap text-5xl sm:text-8xl">
          {score.home}
          <span className="px-1 text-ink-3 sm:px-2">–</span>
          {score.away}
        </div>
      )}
      <div className="mt-1 text-xs">
        <MatchStatus score={score} />
      </div>
      <div className="mt-1 text-[11px] text-ink-3">
        <T en="score from ESPN" pt="resultado da ESPN" />
      </div>
    </div>
  );
}
