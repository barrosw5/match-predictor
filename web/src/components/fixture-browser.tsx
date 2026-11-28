"use client";

import { memo, useDeferredValue, useMemo, useState } from "react";

import { dateKey } from "@/lib/format";
import { competitionName, countryName, LocalDate, T, tr } from "@/lib/i18n";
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

export function FixtureBrowser({ fixtures }: { fixtures: ListFixture[] }) {
  const lang = useLang();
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
    <section aria-label={tr(lang, "Upcoming fixtures", "Próximos jogos")}>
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
          {total} <T en="matches" pt="jogos" />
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
      <DayList key={`${group}|${competition}|${search.trim() ? "q" : ""}`} days={days} filtering={filtering} />
    </section>
  );
}

const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

const DayList = memo(function DayList({ days, filtering }: { days: Day[]; filtering: boolean }) {
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [all, setAll] = useState<Record<string, boolean>>({});
  // matches in the days above each one
  const before = days.map((_, i) => days.slice(0, i).reduce((n, d) => n + d.list.length, 0));

  return (
    <div>
      {days.map(({ key, list }, index) => {
        // By default only the first day is drawn; while filtering, enough days to fill a screen.
        const expanded = open[key] ?? (filtering ? before[index] < PER_DAY : index === 0);
        const shown = all[key] ? list : list.slice(0, PER_DAY);
        return (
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
                  {list.length} <T en="matches" pt="jogos" />
                </span>
                <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" className={expanded ? "rotate-180" : ""}>
                  <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
                </svg>
              </button>
            </h2>
            {expanded && (
              <>
                <Matches list={shown} />
                {shown.length < list.length && (
                  <button type="button" className="control mt-3 w-full" onClick={() => setAll((a) => ({ ...a, [key]: true }))}>
                    <T en={`Show all ${list.length} matches`} pt={`Mostrar os ${list.length} jogos`} />
                  </button>
                )}
              </>
            )}
          </div>
        );
      })}
    </div>
  );
});

/** A day's matches under one heading per competition. */
function Matches({ list }: { list: ListFixture[] }) {
  const groups: ListFixture[][] = [];
  for (const f of list) {
    const last = groups[groups.length - 1];
    if (last && last[0].competition.code === f.competition.code) last.push(f);
    else groups.push([f]);
  }
  return (
    <>
      {groups.map((matches) => {
        const c = matches[0].competition;
        return (
          <div key={c.code} className="mb-2">
            <div className={`grid grid-cols-1 items-center rounded-sm bg-surface-2 px-2 py-2 ${FIXTURE_COLUMNS} md:px-0`}>
              <h3 className="flex min-w-0 items-center gap-2 text-sm md:col-span-2 md:pl-2">
                <CompetitionLogo src={c.logo} size={20} />
                <span className="truncate font-semibold">
                  <T en={competitionName(c.code, c.name, "en")} pt={competitionName(c.code, c.name, "pt")} />
                </span>
                {c.country !== "Europe" && (
                  <span className="shrink-0 text-xs text-ink-3">
                    <T en={countryName(c.country, "en")} pt={countryName(c.country, "pt")} />
                  </span>
                )}
              </h3>
              <span className="th hidden md:block">
                <T en="Model: home · draw · away" pt="Modelo: casa · empate · fora" />
              </span>
              <span className="th hidden pr-2 text-right leading-4 md:block">
                <T en="Likely" pt="Provável" />
              </span>
            </div>
            <ul>
              {matches.map((f) => (
                <FixtureRow key={f.id} fixture={f} />
              ))}
            </ul>
          </div>
        );
      })}
    </>
  );
}
