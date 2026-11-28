import Link from "next/link";
import { memo } from "react";

import { formatTime, num, pct } from "@/lib/format";
import { L, T } from "@/lib/i18n";
import type { ListFixture, ListTeam } from "@/lib/types";

import { FormPills } from "./form-pills";
import { ProbabilityBar } from "./probability-bar";
import { TeamLogo } from "./team-logo";

/** Shared by the rows and the column headings above them. */
export const FIXTURE_COLUMNS = "md:grid-cols-[3rem_minmax(0,1fr)_minmax(0,20rem)_4.5rem] md:gap-x-6";

export const FixtureRow = memo(function FixtureRow({ fixture: f }: { fixture: ListFixture }) {
  const likely = `${Math.floor(f.xg.home)}–${Math.floor(f.xg.away)}`;
  const market = f.market;
  const marketName = market && (market.pick === "H" ? f.home.name : market.pick === "A" ? f.away.name : null);
  const marketProb = market && market.probs[market.pick === "H" ? "home" : market.pick === "D" ? "draw" : "away"];
  const disagrees = market && market.pick !== f.pick;
  const when =
    f.status === "awaiting_result" ? (
      <span className="text-xs text-ink-3">
        <T en="played" pt="jogado" />
      </span>
    ) : (
      formatTime(f.kickoff)
    );
  return (
    <li className="relative border-t border-line">
      <div className={`grid grid-cols-1 gap-y-3 py-3 ${FIXTURE_COLUMNS} md:items-center`}>
        <div className="tnum text-xs text-ink-2 md:text-sm">{when}</div>

        <div className="min-w-0">
          <TeamLine team={f.home} bold={f.pick === "H"} />
          <TeamLine team={f.away} bold={f.pick === "A"} />
        </div>

        <div className="min-w-0">
          <ProbabilityBar probs={f.probs} pick={f.pick} />
          {market && (
            <div className={`mt-1 truncate text-xs ${disagrees ? "font-medium text-ink" : "text-ink-3"}`}>
              {disagrees ? <T en="Bookmakers disagree: " pt="Casas discordam: " /> : <T en="Bookmakers: " pt="Casas: " />}
              {marketName ?? <T en="draw" pt="empate" />} <L f={(l) => pct(marketProb, 0, l)} />
            </div>
          )}
        </div>

        <div className="flex items-baseline gap-3 md:flex-col md:items-end md:gap-1">
          <span className="text-xs text-ink-3 md:hidden">
            <T en="Likely score" pt="Resultado provável" />
          </span>
          <span className="figure text-2xl">{likely}</span>
          <span className="tnum text-[11px] text-ink-3">
            xG <L f={(l) => `${num(f.xg.home, 1, l)} · ${num(f.xg.away, 1, l)}`} />
          </span>
        </div>
      </div>
      {/* The whole row opens the match; the form letters sit above the link to stay hoverable. */}
      <Link
        href={`/match/${f.id}/`}
        prefetch={false}
        className="absolute inset-0 transition-colors hover:bg-ink/[0.03] active:bg-ink/[0.06]"
        aria-label={`${f.home.name} vs ${f.away.name}`}
      />
    </li>
  );
});

function TeamLine({ team, bold }: { team: ListTeam; bold: boolean }) {
  return (
    <div className="flex h-7 items-center justify-between gap-3">
      <span className="flex min-w-0 items-center gap-2">
        <TeamLogo id={team.logo} name={team.name} size={20} />
        <span className={`truncate ${bold ? "font-semibold" : ""}`}>{team.name}</span>
      </span>
      <span className="relative z-10 inline-flex shrink-0">
        <FormPills games={team.form} />
      </span>
    </div>
  );
}
