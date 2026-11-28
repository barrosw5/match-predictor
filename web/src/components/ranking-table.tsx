"use client";

import Link from "next/link";
import { useDeferredValue, useMemo, useState } from "react";

import { int, money, signed } from "@/lib/format";
import { competitionLabel, countryName, formatDate, T, tr } from "@/lib/i18n";
import { teamSlug } from "@/lib/slug";
import type { RankingClub } from "@/lib/types";
import { useLang } from "@/lib/use-lang";

import { Dropdown } from "./dropdown";
import { TeamLogo } from "./team-logo";
import { Pager, Tabs } from "./ui";

const PAGE = 50;

/** Places gained / lost, as an icon + number (colour is never the only cue). */
export function Movement({ change, lang }: { change: number | null; lang: "en" | "pt" }) {
  if (change === null) return <span className="text-[11px] text-ink-3">{tr(lang, "new", "novo")}</span>;
  if (change === 0)
    return (
      <span className="inline-flex items-center gap-1 text-xs text-ink-3" aria-label={tr(lang, "no change", "sem alteração")}>
        <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true">
          <rect x="0" y="3.5" width="8" height="1" fill="currentColor" />
        </svg>
      </span>
    );
  const up = change > 0;
  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-medium ${up ? "text-good-ink" : "text-bad-ink"}`}
      aria-label={up ? tr(lang, `up ${change}`, `subiu ${change}`) : tr(lang, `down ${-change}`, `desceu ${-change}`)}
    >
      <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true">
        {up ? <path d="M4 0.5 7.5 7H0.5z" fill="currentColor" /> : <path d="M4 7.5 0.5 1h7z" fill="currentColor" />}
      </svg>
      {Math.abs(change)}
    </span>
  );
}

function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return <span className="text-xs text-ink-3">–</span>;
  const w = 64;
  const h = 20;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * (w - 4) + 2},${h - 2 - ((v - min) / span) * (h - 4)}`);
  const last = pts[pts.length - 1].split(",");
  return (
    <svg width={w} height={h} aria-hidden="true" className="overflow-visible">
      <polyline points={pts.join(" ")} fill="none" stroke="var(--ink-2)" strokeWidth="1.25" strokeLinejoin="round" />
      <circle cx={last[0]} cy={last[1]} r="2" fill="var(--ink)" />
    </svg>
  );
}

export function RankingTable({ clubs, valueDate }: { clubs: RankingClub[]; valueDate: string | null }) {
  const lang = useLang();
  const [period, setPeriod] = useState<7 | 30>(7);
  const [country, setCountry] = useState("");
  const [query, setQuery] = useState("");
  const search = useDeferredValue(query);
  const [page, setPage] = useState(0);

  const countries = useMemo(
    () => [...new Set(clubs.map((c) => c.country).filter((c): c is string => !!c))].sort(),
    [clubs],
  );
  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clubs.filter((c) => (!country || c.country === country) && (!q || c.name.toLowerCase().includes(q)));
  }, [clubs, country, search]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const current = Math.min(page, pages - 1);
  const shown = rows.slice(current * PAGE, current * PAGE + PAGE);

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-line">
        <Tabs
          label={tr(lang, "Period", "Período")}
          className="w-full sm:w-auto"
          options={[
            { id: 7, label: tr(lang, "Last 7 days", "Últimos 7 dias") },
            { id: 30, label: tr(lang, "Last 30 days", "Últimos 30 dias") },
          ]}
          value={period}
          onChange={(p) => setPeriod(p as 7 | 30)}
        />
        <div className="flex w-full gap-2 pb-3 sm:ml-auto sm:w-auto sm:py-2">
          <Dropdown
            label={tr(lang, "Country", "País")}
            className="min-w-0 flex-1 sm:w-48 sm:flex-none"
            options={[
              { value: "", label: tr(lang, "Every country", "Todos os países") },
              ...countries
                .map((c) => ({ value: c, label: countryName(c, lang) }))
                .sort((a, b) => a.label.localeCompare(b.label, lang)),
            ]}
            value={country}
            onChange={(c) => {
              setCountry(c);
              setPage(0);
            }}
          />
          <input
            type="search"
            aria-label={tr(lang, "Search a club", "Procurar clube")}
            placeholder={tr(lang, "Search a club", "Procurar clube")}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(0);
            }}
            className="control w-0 min-w-0 flex-1 placeholder:text-ink-3 sm:w-56 sm:flex-none"
          />
        </div>
      </div>
      <p className="tnum py-2 text-xs text-ink-3">
        {rows.length} {tr(lang, "clubs", "clubes")}
      </p>

      <div className="scroll-x border-t-2 border-rule lg:overflow-visible">
        <table className="tnum w-full text-sm sm:min-w-[52rem]">
          <thead className="[&_th]:sticky [&_th]:top-0 [&_th]:z-20 [&_th]:bg-bg [&_th]:shadow-[inset_0_-1px_0_var(--line)]">
            <tr className="text-left">
              <th className="th w-10 py-2 pr-2 text-right sm:w-12">#</th>
              <th className="th hidden w-16 px-3 py-2 sm:table-cell">
                <T en="Move" pt="Mudança" />
              </th>
              <th className="th px-2 py-2">
                <T en="Club" pt="Clube" />
              </th>
              <th className="th px-2 py-2 text-right">Elo</th>
              <th className="th hidden px-2 py-2 text-right sm:table-cell">
                <T en="Elo, 30 days" pt="Elo, 30 dias" />
              </th>
              <th className="th hidden py-2 pl-8 pr-2 sm:table-cell">
                <T en="Last 10 matches" pt="Últimos 10 jogos" />
              </th>
              <th className="th py-2 pl-2 text-right">
                <T en="Squad value" pt="Valor do plantel" />
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {shown.map((c) => (
              <tr key={c.key} className="hover:bg-surface-2">
                <td className="figure py-2 pr-2 text-right text-lg">
                  {c.rank}
                  <span className="block text-[11px] sm:hidden">
                    <Movement change={period === 7 ? c.change7 : c.change30} lang={lang} />
                  </span>
                </td>
                <td className="hidden px-3 py-2 sm:table-cell">
                  <Movement change={period === 7 ? c.change7 : c.change30} lang={lang} />
                </td>
                <td className="max-w-44 px-2 py-2 sm:max-w-72">
                  <span className="flex min-w-0 items-center gap-3">
                    <TeamLogo id={c.logo} name={c.name} size={24} />
                    <span className="min-w-0">
                      <Link href={`/team/${teamSlug(c.key)}/`} prefetch={false} className="block truncate font-semibold hover:underline">
                        {c.name}
                      </Link>
                      <span className="block truncate text-xs text-ink-3">
                        {c.league ? competitionLabel(c.league, lang) : tr(lang, "UEFA only", "Só UEFA")}
                        {c.country ? ` · ${countryName(c.country, lang)}` : ""}
                      </span>
                    </span>
                  </span>
                </td>
                <td className="figure px-2 py-2 text-right text-lg">{Math.round(c.elo)}</td>
                <td
                  className={`hidden px-2 py-2 text-right sm:table-cell ${
                    c.elo30 === null || Math.round(c.elo30) === 0 ? "text-ink-3" : c.elo30 > 0 ? "text-good-ink" : "text-bad-ink"
                  }`}
                >
                  {signed(c.elo30 === null ? null : Math.round(c.elo30), 0)}
                </td>
                <td className="hidden py-2 pl-8 pr-2 sm:table-cell">
                  <span title={c.history.map((v) => int(v, lang)).join(" · ")}>
                    <Sparkline values={c.history} />
                  </span>
                </td>
                <td className="whitespace-nowrap py-2 pl-2 text-right">
                  <span className="font-medium">{money(c.value, lang)}</span>
                  {c.valueChange12m !== null && (
                    <span className={`block text-[11px] ${c.valueChange12m >= 0 ? "text-good-ink" : "text-bad-ink"}`}>
                      {c.valueChange12m >= 0 ? "+" : ""}
                      {money(Math.round(c.valueChange12m), lang)}
                      <span className="hidden sm:inline"> {tr(lang, "in 12 months", "em 12 meses")}</span>
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-ink-3">
        {tr(
          lang,
          "Movement = places gained or lost in the ranking over the selected period. Squad value: sum of the players' Transfermarkt market values",
          "Mudança = lugares ganhos ou perdidos no ranking no período escolhido. Valor do plantel: soma dos valores de mercado dos jogadores no Transfermarkt",
        )}
        {valueDate ? ` (${formatDate(`${valueDate}T12:00:00Z`, "full", lang)}).` : "."}
      </p>

      <Pager page={current} pages={pages} onPage={setPage} previous={<T en="Previous" pt="Anterior" />} next={<T en="Next" pt="Seguinte" />} />
    </div>
  );
}
