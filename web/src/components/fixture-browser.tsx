"use client";

import { memo, useDeferredValue, useMemo, useState, useSyncExternalStore } from "react";

import { dateKey } from "@/lib/format";
import { competitionName, countryName, LocalDate, T, tr } from "@/lib/i18n";
import { useLiveScores, type LiveScore } from "@/lib/live";
import type { ListFixture } from "@/lib/types";
import { useLang } from "@/lib/use-lang";

import { CompetitionLogo, CompetitionPicker } from "./competition-picker";
import { FIXTURE_COLUMNS, FixtureRow } from "./fixture-row";
import { OutcomeLegend } from "./probability-bar";
import { Tabs } from "./ui";

type Group = { id: string; en: string; pt: string; codes: string[] | null };

const GROUPS: Group[] = [
  { id: "all", en: "All", pt: "Todos", codes: null },
  { id: "uefa", en: "UEFA", pt: "UEFA", codes: ["CL", "EL", "ECL"] },
  { id: "top5", en: "Big five", pt: "Top 5", codes: ["E0", "SP1", "D1", "I1", "F1"] },
  { id: "cups", en: "Cups", pt: "Taças", codes: ["PTC", "FAC", "EFLC", "CDR", "DFBP", "CI", "CDF", "KNVB", "SCC", "SLC"] },
  { id: "pt", en: "Portugal", pt: "Portugal", codes: ["P1", "PTC"] },
];

/** Competitions listed first within a day; the rest follow by country. */
const FIRST = ["CL", "EL", "ECL", "E0", "SP1", "I1", "D1", "F1", "P1", "PTC"];
const rank = (code: string) => {
  const i = FIRST.indexOf(code);
  return i < 0 ? FIRST.length : i;
};

/** Matches drawn per day before "show all": keeps typing and opening days instant. */
const PER_DAY = 24;

type Day = { key: string; list: ListFixture[] };

/** One competition's matches within a day: how many there are and which are drawn. */
type CompetitionDay = {
  id: string;
  competition: ListFixture["competition"];
  total: number;
  closed: boolean;
  matches: ListFixture[];
};

const never = () => () => {};

export function FixtureBrowser({ fixtures, exportedDay }: { fixtures: ListFixture[]; exportedDay: string }) {
  const lang = useLang();
  // The visitor's today (the export day while pre-rendering): the day opened first.
  const today = useSyncExternalStore(
    never,
    () => dateKey(new Date().toISOString()),
    () => exportedDay,
  );
  const [group, setGroup] = useState("all");
  const [competition, setCompetition] = useState("");
  const [query, setQuery] = useState("");
  // The field updates at once; the list follows when the browser has a moment.
  const search = useDeferredValue(query);

  const competitions = useMemo(() => {
    const seen = new Map<string, ListFixture["competition"]>();
    fixtures.forEach((f) => seen.set(f.competition.code, f.competition));
    return [...seen.values()].sort((a, b) => a.country.localeCompare(b.country) || a.name.localeCompare(b.name));
  }, [fixtures]);

  // Lower-cased once, without accents, so "atletico" finds "Atlético".
  const names = useMemo(
    () => new Map(fixtures.map((f) => [f.id, fold(`${f.home.name}\n${f.away.name}`)])),
    [fixtures],
  );

  const days = useMemo(() => {
    const codes = GROUPS.find((g) => g.id === group)?.codes;
    const q = fold(search.trim());
    const map = new Map<string, ListFixture[]>();
    for (const f of fixtures) {
      if (codes && !codes.includes(f.competition.code)) continue;
      if (competition && f.competition.code !== competition) continue;
      if (q && !names.get(f.id)!.includes(q)) continue;
      const key = dateKey(f.kickoff);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(f);
    }
    return [...map.entries()].map(([key, list]) => ({
      key,
      list: list.sort(
        (a, b) =>
          rank(a.competition.code) - rank(b.competition.code) ||
          a.competition.country.localeCompare(b.competition.country) ||
          a.competition.code.localeCompare(b.competition.code) ||
          a.kickoff.localeCompare(b.kickoff),
      ),
    }));
  }, [fixtures, names, group, competition, search]);

  const total = days.reduce((n, d) => n + d.list.length, 0);
  const filtering = !!search.trim() || !!competition || group !== "all";

  return (
    <section aria-label={tr(lang, "Fixtures", "Jogos")}>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-line">
        <Tabs
          label={tr(lang, "Competitions", "Competições")}
          className="w-full sm:w-auto"
          options={GROUPS.map((g) => ({ id: g.id, label: <T en={g.en} pt={g.pt} /> }))}
          value={competition ? null : group}
          onChange={(id) => {
            setGroup(id);
            setCompetition("");
          }}
        />
        <div className="flex w-full gap-2 pb-3 sm:ml-auto sm:w-auto sm:py-2">
          <CompetitionPicker
            className="min-w-0 flex-1 sm:flex-none"
            competitions={competitions}
            value={competition}
            onChange={(c) => {
              setCompetition(c);
              setGroup("all");
            }}
          />
          <input
            type="search"
            aria-label={tr(lang, "Search a team", "Procurar equipa")}
            placeholder={tr(lang, "Search a team", "Procurar equipa")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="control w-0 min-w-0 flex-1 placeholder:text-ink-3 sm:w-56 sm:flex-none"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
        <OutcomeLegend />
        <p className="tnum text-xs text-ink-3">
          <T en={count(total, "en")} pt={count(total, "pt")} />
          <span className="hidden sm:inline">
            {" · "}
            <T en="form: last 5, latest filled" pt="forma: últimos 5, o mais recente preenchido" />
          </span>
        </p>
      </div>

      {total === 0 && (
        <p className="border-t border-line py-12 text-center text-ink-2">
          <T en="No fixtures match these filters." pt="Nenhum jogo corresponde a estes filtros." />
        </p>
      )}

      {/* a new filter starts from the default open days again */}
      <DayList key={`${group}|${competition}|${search.trim() ? "q" : ""}`} days={days} filtering={filtering} today={today} />
    </section>
  );
}

const count = (n: number, lang: "en" | "pt") =>
  lang === "pt" ? `${n} ${n === 1 ? "jogo" : "jogos"}` : `${n} ${n === 1 ? "match" : "matches"}`;

const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

const DayList = memo(function DayList({ days, filtering, today }: { days: Day[]; filtering: boolean; today: string }) {
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [all, setAll] = useState<Record<string, boolean>>({});
  const [earlier, setEarlier] = useState(false);
  // Competitions folded away, per day.
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  // Today, or the next day with matches; the last one when everything is in the past.
  const upcoming = days.findIndex((d) => d.key >= today);
  const first = upcoming < 0 ? days.length - 1 : upcoming;
  // matches between the first open day and each later one
  const before = days.map((_, i) => days.slice(first, i).reduce((n, d) => n + d.list.length, 0));

  const view = days.map(({ key, list }, index) => ({
    key,
    list,
    // By default one day is drawn; while filtering, enough days to fill a screen.
    expanded: open[key] ?? (filtering ? index >= first && before[index] < PER_DAY : index === first),
    ...byCompetition(key, list, closed, all[key] ? Infinity : PER_DAY),
  }));

  // Past days stay folded away so that today's matches come first.
  const past = days.slice(0, first).reduce((n, d) => n + d.list.length, 0);
  const listed = earlier ? view : view.slice(first);

  // Only the matches on screen without a published result are looked up.
  const scores = useLiveScores(
    listed
      .filter((d) => d.expanded)
      .flatMap((d) => d.groups)
      .flatMap((g) => g.matches)
      .filter((f) => !f.score)
      .map((f) => ({
        id: f.id,
        competition: f.competition.code,
        kickoff: f.kickoff,
        homeId: f.home.logo,
        awayId: f.away.logo,
      })),
  );

  return (
    <div>
      {Object.keys(scores).length > 0 && (
        <p className="text-xs text-ink-3">
          <T
            en="Live scores come from ESPN and refresh every 30 seconds. Forecasts are made before kick-off and do not change."
            pt="Os resultados em direto vêm da ESPN e atualizam a cada 30 segundos. As previsões são feitas antes do jogo e não mudam."
          />
        </p>
      )}
      {past > 0 && (
        <button type="button" aria-expanded={earlier} className="control mt-3" onClick={() => setEarlier((v) => !v)}>
          {earlier ? (
            <T en="Hide earlier days" pt="Esconder dias anteriores" />
          ) : (
            <T en={`Earlier days: ${count(past, "en")}`} pt={`Dias anteriores: ${count(past, "pt")}`} />
          )}
        </button>
      )}
      {listed.map(({ key, list, expanded, groups, cut }) => (
        <div key={key} className="block-rule mt-6 !pt-0">
          <h2>
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setOpen((o) => ({ ...o, [key]: !expanded }))}
              className="flex h-12 w-full items-center gap-3 text-left"
            >
              <span className="display text-2xl">
                <LocalDate iso={list[0].kickoff} kind="day" />
              </span>
              <span className="tnum ml-auto text-xs text-ink-3">
                <T en={count(list.length, "en")} pt={count(list.length, "pt")} />
              </span>
              <Chevron open={expanded} />
            </button>
          </h2>
          {expanded && (
            <>
              <Matches
                groups={groups}
                scores={scores}
                onToggle={(g) => setClosed((c) => ({ ...c, [g.id]: !g.closed }))}
              />
              {cut && (
                <button type="button" className="control mt-3 w-full" onClick={() => setAll((a) => ({ ...a, [key]: true }))}>
                  <T en={`Show all ${list.length} matches`} pt={`Mostrar os ${list.length} jogos`} />
                </button>
              )}
            </>
          )}
        </div>
      ))}
    </div>
  );
});

/**
 * Splits a day (already sorted by competition) and shares out the matches to draw.
 * Folded competitions take none of the limit, so folding one brings later ones into view.
 */
function byCompetition(day: string, list: ListFixture[], closed: Record<string, boolean>, limit: number) {
  const all: ListFixture[][] = [];
  for (const f of list) {
    const last = all[all.length - 1];
    if (last && last[0].competition.code === f.competition.code) last.push(f);
    else all.push([f]);
  }
  const groups: CompetitionDay[] = [];
  let left = limit;
  let cut = false;
  for (const matches of all) {
    const { competition } = matches[0];
    const id = `${day}|${competition.code}`;
    const folded = !!closed[id];
    if (!folded && left <= 0) {
      cut = true;
      break;
    }
    const drawn = folded ? [] : matches.slice(0, left);
    left -= drawn.length;
    if (!folded && drawn.length < matches.length) cut = true;
    groups.push({ id, competition, total: matches.length, closed: folded, matches: drawn });
  }
  return { groups, cut };
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" className={`shrink-0 ${open ? "rotate-180" : ""}`}>
      <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

/** A day's matches under one heading per competition; each heading folds its matches. */
function Matches({
  groups,
  scores,
  onToggle,
}: {
  groups: CompetitionDay[];
  scores: Record<string, LiveScore>;
  onToggle: (group: CompetitionDay) => void;
}) {
  return (
    <>
      {groups.map((group) => {
        const { id, competition: c, total, closed, matches } = group;
        return (
          <div key={id} className="mb-2">
            <div
              className={`relative grid grid-cols-1 items-center rounded-sm bg-surface-2 px-2 py-2 ${FIXTURE_COLUMNS} md:px-0`}
            >
              <h3 className="min-w-0 text-sm md:col-span-2 md:pl-2">
                {/* the ::after stretches the click target over the whole bar */}
                <button
                  type="button"
                  aria-expanded={!closed}
                  onClick={() => onToggle(group)}
                  className="flex w-full min-w-0 items-center gap-2 text-left after:absolute after:inset-0"
                >
                  <CompetitionLogo src={c.logo} size={20} />
                  <span className="truncate font-semibold">
                    <T en={competitionName(c.code, c.name, "en")} pt={competitionName(c.code, c.name, "pt")} />
                  </span>
                  {c.country !== "Europe" && (
                    <span className="shrink-0 text-xs text-ink-3">
                      <T en={countryName(c.country, "en")} pt={countryName(c.country, "pt")} />
                    </span>
                  )}
                  <Chevron open={!closed} />
                  {closed && (
                    <span className="tnum ml-auto shrink-0 text-xs text-ink-3 md:ml-2">
                      <T en={count(total, "en")} pt={count(total, "pt")} />
                    </span>
                  )}
                </button>
              </h3>
              {!closed && (
                <>
                  <span className="th hidden md:block">
                    <T en="Model: home · draw · away" pt="Modelo: casa · empate · fora" />
                  </span>
                  <span className="th hidden pr-2 text-right leading-4 md:block">
                    <T en="Likely" pt="Provável" />
                  </span>
                </>
              )}
            </div>
            {!closed && (
              <ul>
                {matches.map((f) => (
                  <FixtureRow key={f.id} fixture={f} live={scores[f.id]} />
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </>
  );
}
