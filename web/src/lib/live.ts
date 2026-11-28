"use client";

// Scores while matches are played, read by the visitor's browser straight from ESPN's
// public scoreboard. Display only: forecasts are made before kick-off and never see them.

import { useEffect, useState } from "react";

// The "web" host: the one the pipeline uses refuses requests made from other sites' pages.
const BASE_URL = "https://site.web.api.espn.com/apis/site/v2/sports/soccer";

// Same slugs as football_predictor/config.py
const SLUGS: Record<string, string> = {
  E0: "eng.1",
  E1: "eng.2",
  SP1: "esp.1",
  SP2: "esp.2",
  D1: "ger.1",
  D2: "ger.2",
  I1: "ita.1",
  I2: "ita.2",
  F1: "fra.1",
  F2: "fra.2",
  P1: "por.1",
  N1: "ned.1",
  B1: "bel.1",
  T1: "tur.1",
  G1: "gre.1",
  SC0: "sco.1",
  AUT: "aut.1",
  SWZ: "sui.1",
  DNK: "den.1",
  NOR: "nor.1",
  SWE: "swe.1",
  CL: "uefa.champions",
  EL: "uefa.europa",
  ECL: "uefa.europa.conf",
  PTC: "por.taca.portugal",
  FAC: "eng.fa",
  EFLC: "eng.league_cup",
  CDR: "esp.copa_del_rey",
  DFBP: "ger.dfb_pokal",
  CI: "ita.coppa_italia",
  CDF: "fra.coupe_de_france",
  KNVB: "ned.cup",
  SCC: "sco.tennents",
  SLC: "sco.cis",
};

const REFRESH_MS = 30_000;
/** A match can be asked about from a little before kick-off. */
const EARLY_MS = 5 * 60_000;
/** Older matches are left to the daily pipeline. */
const OLDEST_MS = 10 * 864e5;

export interface LiveQuery {
  id: string;
  competition: string; // code
  kickoff: string; // ISO
  homeId?: string | null; // ESPN team ids
  awayId?: string | null;
}

export interface LiveScore {
  /** "playing", "halftime", "finished" (90 minutes), "extra" (decided after them) or "off". */
  phase: "playing" | "halftime" | "finished" | "extra" | "off";
  home: number;
  away: number;
  clock: string;
}

interface Event {
  status?: { displayClock?: string; type?: { name?: string; state?: string } };
  competitions?: { competitors?: { homeAway?: string; score?: string; team?: { id?: string } }[] }[];
}

function read(event: Event): LiveScore | null {
  const type = event.status?.type;
  const teams = event.competitions?.[0]?.competitors ?? [];
  const home = Number(teams.find((t) => t.homeAway === "home")?.score);
  const away = Number(teams.find((t) => t.homeAway === "away")?.score);
  const name = type?.name ?? "";
  let phase: LiveScore["phase"];
  if (["STATUS_POSTPONED", "STATUS_CANCELED", "STATUS_ABANDONED", "STATUS_SUSPENDED"].includes(name)) phase = "off";
  else if (type?.state === "in") phase = name === "STATUS_HALFTIME" ? "halftime" : "playing";
  else if (type?.state === "post") phase = name === "STATUS_FINAL_AET" || name === "STATUS_FINAL_PEN" ? "extra" : "finished";
  else return null; // not started
  if (phase !== "off" && (!Number.isFinite(home) || !Number.isFinite(away))) return null;
  return { phase, home, away, clock: event.status?.displayClock ?? "" };
}

/** Finished matches never change again: remembered for the whole visit. */
const settled = new Map<string, LiveScore>();

const day = (iso: string) => iso.slice(0, 10).replace(/-/g, "");

async function fetchScores(wanted: LiveQuery[]): Promise<Record<string, LiveScore>> {
  // one request per competition and day covers all of its matches
  const groups = new Map<string, LiveQuery[]>();
  for (const q of wanted) {
    const url = `${BASE_URL}/${SLUGS[q.competition]}/scoreboard?dates=${day(q.kickoff)}`;
    groups.set(url, [...(groups.get(url) ?? []), q]);
  }
  const found: Record<string, LiveScore> = {};
  await Promise.all(
    [...groups].map(async ([url, queries]) => {
      try {
        const response = await fetch(url);
        if (!response.ok) return;
        const { events = [] } = (await response.json()) as { events?: Event[] };
        for (const q of queries) {
          const event = events.find((e) => {
            const teams = e.competitions?.[0]?.competitors ?? [];
            return (
              teams.some((t) => t.homeAway === "home" && t.team?.id === q.homeId) &&
              teams.some((t) => t.homeAway === "away" && t.team?.id === q.awayId)
            );
          });
          const score = event && read(event);
          if (!score) continue;
          found[q.id] = score;
          if (score.phase === "finished" || score.phase === "extra") settled.set(q.id, score);
        }
      } catch {
        // offline or ESPN unavailable: the page simply shows no live score
      }
    }),
  );
  return found;
}

/**
 * Live and just-finished scores of the given matches, refreshed every 30 seconds while the
 * tab is visible. Matches that have not started cost nothing: no request is made for them.
 */
export function useLiveScores(matches: LiveQuery[]): Record<string, LiveScore> {
  const [scores, setScores] = useState<Record<string, LiveScore>>({});
  // a string, so the effect restarts only when the set of matches changes
  const key = JSON.stringify(matches.filter((m) => m.homeId && m.awayId && SLUGS[m.competition]));

  useEffect(() => {
    const queries = JSON.parse(key) as LiveQuery[];
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const refresh = async () => {
      clearTimeout(timer);
      if (document.hidden) return;
      const now = Date.now();
      const known = Object.fromEntries(queries.filter((q) => settled.has(q.id)).map((q) => [q.id, settled.get(q.id)!]));
      const due = queries.filter((q) => {
        const since = now - Date.parse(q.kickoff);
        return !settled.has(q.id) && since > -EARLY_MS && since < OLDEST_MS;
      });
      const fresh = due.length ? await fetchScores(due) : {};
      if (!alive) return;
      if (due.length || Object.keys(known).length) setScores((s) => ({ ...s, ...known, ...fresh }));
      // wait for the next kick-off, or refresh soon while something may be in play
      const waits = queries
        .filter((q) => !settled.has(q.id))
        .map((q) => Date.parse(q.kickoff) - EARLY_MS - Date.now())
        .filter((ms) => ms > -OLDEST_MS);
      if (!waits.length) return;
      // fast while a recent match may be in play, otherwise until the next kick-off
      const inPlay = waits.some((ms) => ms <= 0 && ms > -4 * 3600e3);
      const next = Math.min(10 * 60_000, ...waits.filter((ms) => ms > 0));
      timer = setTimeout(refresh, inPlay ? REFRESH_MS : Math.max(REFRESH_MS, next));
    };

    refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => {
      alive = false;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [key]);

  return scores;
}
