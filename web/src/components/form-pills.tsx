"use client";

import { useState } from "react";

import { FILLED, RESULT_PT } from "@/lib/form";
import { competitionLabel, formatDate, T } from "@/lib/i18n";
import type { FormGame } from "@/lib/types";
import { TeamLogo } from "./team-logo";

const RESULT_WORD = {
  W: { en: "win", pt: "vitória" },
  D: { en: "draw", pt: "empate" },
  L: { en: "loss", pt: "derrota" },
} as const;

const OUTLINE: Record<FormGame["result"], string> = {
  W: "text-good-ink",
  D: "text-ink-3",
  L: "text-bad-ink",
};
const noon = (date: string) => `${date}T12:00:00Z`;

/** Text description of a match, e.g. "24 Nov · away vs Molde · 4-2 win". */
function describe(g: FormGame, lang: "en" | "pt"): string {
  const day = formatDate(noon(g.date), "dayMonth", lang);
  const venue = lang === "pt" ? (g.home ? "casa" : "fora") : g.home ? "home" : "away";
  const word = RESULT_WORD[g.result][lang];
  return `${day} · ${venue} vs ${g.opponent} · ${g.goalsFor}-${g.goalsAgainst} ${word}`;
}

/**
 * Last results as letters, oldest on the left and the latest (filled) on the right.
 * Hovering a letter shows the match: date, venue, opponent and score. The tooltip is only
 * built while hovered: a fixture list holds thousands of these letters.
 */
export function FormPills({ games }: { games?: FormGame[] }) {
  const [hover, setHover] = useState<number | null>(null);
  if (!games || games.length === 0)
    return (
      <span className="text-xs text-ink-3">
        <T en="no recent games" pt="sem jogos recentes" />
      </span>
    );
  return (
    <span className="inline-flex items-center" onPointerLeave={() => setHover(null)}>
      {games.map((g, i) => {
        const latest = i === games.length - 1;
        return (
          <span key={`${g.date}-${i}`} className="relative" onPointerEnter={() => setHover(i)}>
            <span
              aria-label={describe(g, "en")}
              className={`inline-flex h-4 w-4 items-center justify-center rounded-[2px] text-[11px] font-semibold ${
                latest ? FILLED[g.result] : OUTLINE[g.result]
              }`}
            >
              <T en={g.result} pt={RESULT_PT[g.result]} />
            </span>
            {hover === i && <FormTooltip game={g} latest={latest} />}
          </span>
        );
      })}
    </span>
  );
}

function FormTooltip({ game: g, latest }: { game: FormGame; latest: boolean }) {
  return (
    <span
      role="tooltip"
      className="pop-in pointer-events-none absolute bottom-full right-0 z-30 mb-2 block w-max max-w-64 rounded border border-line bg-surface px-3 py-2 text-left text-xs font-normal shadow-md"
    >
      <span className="block text-ink-3">
        <T
          en={`${formatDate(noon(g.date), "short", "en")} · ${competitionLabel(g.competition, "en")}`}
          pt={`${formatDate(noon(g.date), "short", "pt")} · ${competitionLabel(g.competition, "pt")}`}
        />
        {latest && (
          <>
            {" · "}
            <T en="latest" pt="mais recente" />
          </>
        )}
      </span>
      <span className="tnum block text-ink">
        <span className="font-semibold">
          {g.goalsFor}–{g.goalsAgainst}
        </span>{" "}
        <T en={RESULT_WORD[g.result].en} pt={RESULT_WORD[g.result].pt} />{" "}
        <span className="text-ink-2">
          <T en={g.home ? "at home vs" : "away at"} pt={g.home ? "em casa vs" : "fora vs"} />{" "}
          <span className="inline-flex items-center gap-1 align-middle">
            <TeamLogo id={g.opponentLogo} name={g.opponent} size={14} />
            {g.opponent}
          </span>
        </span>
      </span>
    </span>
  );
}
