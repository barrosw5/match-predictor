import Link from "next/link";
import { memo } from "react";

import { formatTime, num, pct } from "@/lib/format";
import { L, T } from "@/lib/i18n";
import type { LiveScore } from "@/lib/live";
import type { ListFixture, ListTeam } from "@/lib/types";

import { Verdict } from "./badges";
import { FormPills } from "./form-pills";
import { MatchStatus } from "./match-status";
import { ProbabilityBar } from "./probability-bar";
import { TeamLogo } from "./team-logo";

/** Shared by the rows and the column headings above them. */
export const FIXTURE_COLUMNS = "md:grid-cols-[4rem_minmax(0,1fr)_minmax(0,20rem)_4.5rem] md:gap-x-6";

export const FixtureRow = memo(function FixtureRow({ fixture: f, live }: { fixture: ListFixture; live?: LiveScore }) {
  const likely = `${Math.floor(f.xg.home)}–${Math.floor(f.xg.away)}`;
  const market = f.market;
  const marketName = market && (market.pick === "H" ? f.home.name : market.pick === "A" ? f.away.name : null);
  const marketProb = market && market.probs[market.pick === "H" ? "home" : market.pick === "D" ? "draw" : "away"];
  const disagrees = market && market.pick !== f.pick;
  // The published result wins; until the pipeline has it, ESPN's live one is shown.
  const score: LiveScore | undefined = f.score ? { ...f.score, phase: "finished", clock: "" } : live;
  const goals = score && score.phase !== "off" ? score : undefined;
  const correct =
    score?.phase === "finished" ? f.pick === (score.home > score.away ? "H" : score.home < score.away ? "A" : "D") : null;
  const href = `/match/${f.id}/`;

  return (
    <li className="relative border-t border-line">
      <div className={`grid grid-cols-1 gap-y-3 py-3 ${FIXTURE_COLUMNS} md:items-center`}>
        <div className="tnum text-xs text-ink-2 md:text-sm">
          {score ? (
            <MatchStatus score={score} />
          ) : f.status === "awaiting_result" ? (
            <span className="text-xs text-ink-3">
              <T en="awaiting result" pt="a aguardar" />
            </span>
          ) : (
            formatTime(f.kickoff)
          )}
        </div>

        <div className="min-w-0">
          <TeamLine team={f.home} bold={f.pick === "H"} goals={goals?.home} href={href} />
          <TeamLine team={f.away} bold={f.pick === "A"} goals={goals?.away} href={href} />
        </div>

        <div className="min-w-0">
          <ProbabilityBar probs={f.probs} pick={f.pick} />
          <div className="mt-1 flex items-center justify-between gap-3">
            <span className={`min-w-0 truncate text-xs ${disagrees ? "font-medium text-ink" : "text-ink-3"}`}>
              {market && (
                <>
                  {disagrees ? <T en="Bookmakers disagree: " pt="Casas discordam: " /> : <T en="Bookmakers: " pt="Casas: " />}
                  {marketName ?? <T en="draw" pt="empate" />} <L f={(l) => pct(marketProb, 0, l)} />
                </>
              )}
            </span>
            {correct !== null && (
              <span className="shrink-0">
                <Verdict correct={correct} />
              </span>
            )}
          </div>
        </div>

        <div className="flex items-baseline gap-3 md:flex-col md:items-end md:gap-1">
          <span className="text-xs text-ink-3 md:hidden">
            <T en="Likely score" pt="Resultado provável" />
          </span>
          <span className={`figure text-2xl ${goals ? "text-ink-3" : ""}`}>{likely}</span>
          <span className="tnum text-[11px] text-ink-3">
            xG <L f={(l) => `${num(f.xg.home, 1, l)} · ${num(f.xg.away, 1, l)}`} />
          </span>
        </div>
      </div>
      {/* The whole row opens the match; the form letters sit above the link to stay hoverable. */}
      <Link
        href={href}
        prefetch={false}
        className="absolute inset-0 transition-colors hover:bg-ink/[0.03] active:bg-ink/[0.06]"
        aria-label={`${f.home.name} vs ${f.away.name}`}
      />
    </li>
  );
});

function TeamLine({ team, bold, goals, href }: { team: ListTeam; bold: boolean; goals?: number; href: string }) {
  return (
    <div className="flex h-7 items-center gap-3">
      <span className="flex min-w-0 flex-1 items-center gap-2">
        <TeamLogo id={team.logo} name={team.name} size={20} />
        <span className={`truncate ${bold ? "font-semibold" : ""}`}>{team.name}</span>
      </span>
      {/* above the row link for the tooltips, and itself a link so clicks behave the same */}
      <Link href={href} prefetch={false} tabIndex={-1} className="relative z-10 inline-flex shrink-0">
        <FormPills games={team.form} />
      </Link>
      {goals !== undefined && <span className="figure w-6 shrink-0 text-right text-2xl">{goals}</span>}
    </div>
  );
}
