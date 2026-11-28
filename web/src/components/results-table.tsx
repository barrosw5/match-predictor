"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { num, pct } from "@/lib/format";
import { competitionName, LocalDate, T, tr } from "@/lib/i18n";
import type { Outcome, Result } from "@/lib/types";
import { useLang } from "@/lib/use-lang";

import { SourceTag, Verdict } from "./badges";
import { CompetitionPicker } from "./competition-picker";
import { TeamLogo } from "./team-logo";
import { Pager, Tabs } from "./ui";

const PAGE = 25;
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

const FILTERS = [
  { id: "all", en: "All", pt: "Todos" },
  { id: "correct", en: "Correct", pt: "Certos" },
  { id: "missed", en: "Missed", pt: "Errados" },
  { id: "exact", en: "Exact score", pt: "Resultado exato" },
] as const;

type Filter = (typeof FILTERS)[number]["id"];

/** Chance of one exact score under the two independent Poisson goal counts. */
const poisson = (k: number, l: number) => {
  let p = Math.exp(-l);
  for (let i = 1; i <= k; i++) p *= l / i;
  return p;
};

/** Chance the model gave the score it considered most likely. */
const scoreChance = (r: Result) => {
  const [home, away] = r.predScore.split("-").map(Number);
  return poisson(home, r.xg.home) * poisson(away, r.xg.away);
};

/** Every settled forecast, loaded on demand from the static results.json. */
export function ResultsTable({ days, generatedAt }: { days: number | null; generatedAt: string }) {
  const lang = useLang();
  const [results, setResults] = useState<Result[] | null>(null);
  const [error, setError] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [competition, setCompetition] = useState("");
  const [page, setPage] = useState(0);

  useEffect(() => {
    fetch(`${BASE}/data/results.json`)
      .then((r) => r.json())
      .then((d: { results: Result[] }) => setResults(d.results))
      .catch(() => setError(true));
  }, []);

  const inWindow = useMemo(() => {
    if (!results) return [];
    if (days === null) return results;
    // Same window definition as performance.json: relative to when the data was exported.
    const cutoff = Date.parse(generatedAt) - days * 864e5;
    return results.filter((r) => Date.parse(r.kickoff) >= cutoff);
  }, [results, days, generatedAt]);

  const competitions = useMemo(() => {
    const m = new Map<string, Result["competition"]>();
    inWindow.forEach((r) => m.set(r.competition.code, r.competition));
    return [...m.values()].sort((a, b) => a.country.localeCompare(b.country) || a.name.localeCompare(b.name));
  }, [inWindow]);

  const rows = useMemo(
    () =>
      inWindow.filter(
        (r) =>
          (filter === "all" || (filter === "exact" ? r.exactScore : filter === "correct" ? r.correct : !r.correct)) &&
          (!competition || r.competition.code === competition),
      ),
    [inWindow, filter, competition],
  );
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const current = Math.min(page, pages - 1);
  const shown = rows.slice(current * PAGE, current * PAGE + PAGE);

  if (error)
    return (
      <p className="text-sm text-ink-2">
        <T en="Could not load the results file." pt="Não foi possível carregar os resultados." />
      </p>
    );

  const pickName = (r: Result, o: Outcome) =>
    o === "D" ? tr(lang, "Draw", "Empate") : o === "H" ? r.home.name : r.away.name;
  const pickProb = (r: Result) => (r.pick === "H" ? r.probs.home : r.pick === "D" ? r.probs.draw : r.probs.away);
  const competitionText = (r: Result) => competitionName(r.competition.code, r.competition.name, lang);
  const score = (r: Result) => r.predScore.replace("-", "–");

  return (
    <div className={results ? "" : "opacity-60"}>
      <div className="mb-2 flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-line">
        <Tabs
          label={tr(lang, "Filter", "Filtro")}
          className="w-full sm:w-auto"
          options={FILTERS.map((f) => ({ id: f.id, label: <T en={f.en} pt={f.pt} /> }))}
          value={filter}
          onChange={(f) => {
            setFilter(f);
            setPage(0);
          }}
        />
        <div className="flex w-full pb-3 sm:ml-auto sm:w-auto sm:py-2">
          <CompetitionPicker
            className="w-full sm:w-auto"
            competitions={competitions}
            value={competition}
            onChange={(c) => {
              setCompetition(c);
              setPage(0);
            }}
          />
        </div>
      </div>
      <p className="tnum py-2 text-xs text-ink-3">
        {rows.length} <T en="forecasts" pt="previsões" />
      </p>

      {/* Phones: one block per match instead of a table. */}
      <ul className="border-t-2 border-rule sm:hidden">
        {!results && (
          <li className="py-4 text-sm text-ink-3">
            <T en="Loading…" pt="A carregar…" />
          </li>
        )}
        {shown.map((r) => (
          <li key={r.id} className="border-b border-line">
            <Link href={`/match/${r.id}/`} prefetch={false} className="block py-3 active:bg-surface-2">
              <span className="flex items-center justify-between gap-3 text-xs text-ink-3">
                <span className="min-w-0 truncate">
                  <LocalDate iso={r.kickoff} kind="dayMonth" /> · {competitionText(r)}
                </span>
                <SourceTag source={r.source} />
              </span>
              <Teams result={r} />
              <span className="mt-2 flex items-center justify-between gap-3 text-xs">
                <span className="min-w-0 truncate text-ink-2">
                  <T en="Model:" pt="Modelo:" /> <span className="font-medium text-ink">{pickName(r, r.pick)}</span>{" "}
                  {pct(pickProb(r), 0, lang)}
                </span>
                <Verdict correct={r.correct} />
              </span>
              <span className="mt-1 flex items-center justify-between gap-3 text-xs text-ink-2">
                <span className="tnum">
                  <T en="Likely score" pt="Resultado provável" /> {score(r)}
                  {r.exactScore && (
                    <span className="ml-2 font-medium text-good-ink">
                      <T en="exact" pt="exato" />
                    </span>
                  )}
                </span>
                {r.marketPick ? (
                  <span className={r.marketCorrect ? "text-good-ink" : "text-bad-ink"}>
                    <T en="Bookmakers" pt="Casas" /> {r.marketCorrect ? "✓" : "✗"}
                  </span>
                ) : null}
              </span>
            </Link>
          </li>
        ))}
        {results && shown.length === 0 && (
          <li className="py-8 text-center text-sm text-ink-2">
            <T en="Nothing matches these filters." pt="Nada corresponde a estes filtros." />
          </li>
        )}
      </ul>

      {/* On large screens the page itself scrolls the table, so the header can stay pinned. */}
      <div className="scroll-x hidden border-t-2 border-rule sm:block lg:overflow-visible">
        <table className="tnum w-full min-w-[48rem] table-fixed text-sm">
          <colgroup>
            <col className="w-32" />
            <col />
            <col className="w-48" />
            <col className="w-48" />
            <col className="w-28" />
            <col className="w-20" />
          </colgroup>
          <thead className="[&_th]:sticky [&_th]:top-0 [&_th]:z-10 [&_th]:bg-bg [&_th]:shadow-[inset_0_-1px_0_var(--line)]">
            <tr className="text-left">
              <th className="th py-2 pr-2">
                <T en="Date" pt="Data" />
              </th>
              <th className="th px-2 py-2">
                <T en="Match and final score" pt="Jogo e resultado final" />
              </th>
              <th className="th px-2 py-2">
                <T en="Model prediction" pt="Previsão do modelo" />
              </th>
              <th className="th px-2 py-2">
                <T en="Bookmakers' favourite" pt="Favorito das casas" />
              </th>
              <th className="th px-2 py-2">
                <T en="Likely score" pt="Resultado provável" />
              </th>
              <th className="th py-2 pl-2 text-right">
                <T en="Goal error" pt="Erro de golos" />
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {!results &&
              Array.from({ length: 6 }, (_, i) => (
                <tr key={i}>
                  <td colSpan={6} className="py-4 text-ink-3">
                    {i === 0 ? <T en="Loading…" pt="A carregar…" /> : " "}
                  </td>
                </tr>
              ))}
            {shown.map((r) => (
              <tr key={r.id} className="align-top hover:bg-surface-2">
                <td className="py-3 pr-2 text-ink-2">
                  <LocalDate iso={r.kickoff} kind="dayMonth" />
                  <span className="mt-1 block truncate text-xs text-ink-3" title={competitionText(r)}>
                    {competitionText(r)}
                  </span>
                </td>
                <td className="px-2 py-3">
                  <Link href={`/match/${r.id}/`} prefetch={false} className="block max-w-80 hover:underline">
                    <Teams result={r} tight />
                  </Link>
                </td>
                <td className="px-2 py-3">
                  <span className="block truncate font-medium">{pickName(r, r.pick)}</span>
                  <span className="mt-1 flex items-center gap-2 text-xs text-ink-3">
                    {pct(pickProb(r), 0, lang)}
                    <Verdict correct={r.correct} />
                    <SourceTag source={r.source} />
                  </span>
                </td>
                <td className="px-2 py-3">
                  {r.marketPick ? (
                    <>
                      <span className="block truncate text-ink-2">{pickName(r, r.marketPick)}</span>
                      <span className="mt-1 block">
                        <Verdict correct={!!r.marketCorrect} />
                      </span>
                    </>
                  ) : (
                    <span className="text-xs text-ink-3">
                      <T en="no odds" pt="sem odds" />
                    </span>
                  )}
                </td>
                <td className="px-2 py-3">
                  <span className={r.exactScore ? "font-semibold text-good-ink" : ""}>{score(r)}</span>
                  <span className="mt-1 block text-xs text-ink-3">
                    {r.exactScore ? <T en="exact" pt="exato" /> : pct(scoreChance(r), 0, lang)}
                  </span>
                </td>
                <td className="py-3 pl-2 text-right">{num(r.goalError, 1, lang)}</td>
              </tr>
            ))}
            {results && shown.length === 0 && (
              <tr>
                <td colSpan={6} className="py-8 text-center text-ink-2">
                  <T en="Nothing matches these filters." pt="Nada corresponde a estes filtros." />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-3 max-w-3xl text-xs leading-5 text-ink-3">
        <T
          en="Winner and exact score are judged separately. The most likely score can be a draw while a win is the most likely outcome: a draw needs one of few scores (1–1, 0–0), a win is spread over many (1–0, 2–1, 2–0…), so a single score rarely passes 15%. Goal error = distance between the expected goals and the real score, both teams added up."
          pt="Vencedor e resultado exato são avaliados em separado. O resultado mais provável pode ser um empate mesmo quando a vitória é o desfecho mais provável: o empate concentra-se em poucos resultados (1–1, 0–0) e a vitória divide-se por muitos (1–0, 2–1, 2–0…), por isso um único resultado raramente passa dos 15%. Erro de golos = diferença entre os golos esperados e o resultado real, somando as duas equipas."
        />
      </p>

      <Pager page={current} pages={pages} onPage={setPage} previous={<T en="Previous" pt="Anterior" />} next={<T en="Next" pt="Seguinte" />} />
    </div>
  );
}

/** Home over away, each with its goals: full names always fit. */
function Teams({ result: r, tight = false }: { result: Result; tight?: boolean }) {
  return (
    <span className={`grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 text-sm ${tight ? "" : "mt-2"}`}>
      {(["home", "away"] as const).map((side) => {
        const won = r.actual === (side === "home" ? "H" : "A");
        return (
          <span key={side} className="contents">
            <span className={`flex min-w-0 items-center gap-2 ${won ? "font-semibold" : ""}`}>
              <TeamLogo id={r[side].logo} name={r[side].name} size={16} />
              <span className="truncate">{r[side].name}</span>
            </span>
            <span className={`tnum text-right ${won ? "font-semibold" : ""}`}>{r.score[side]}</span>
          </span>
        );
      })}
    </span>
  );
}
