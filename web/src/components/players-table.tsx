"use client";

import Link from "next/link";
import { useDeferredValue, useEffect, useMemo, useState } from "react";

import { money } from "@/lib/format";
import { T, tr } from "@/lib/i18n";
import type { PlayersTable as Data, TableRow } from "@/lib/types";
import { useLang } from "@/lib/use-lang";

import { CompetitionPicker, type PickerCompetition } from "./competition-picker";
import { TeamLogo } from "./team-logo";
import { Pager, Tabs } from "./ui";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
const PAGE = 50;

type Key = keyof Pick<
  TableRow,
  "value" | "apps" | "starts" | "goals" | "assists" | "shots" | "sot" | "fouls" | "fouled" | "yellow" | "red"
>;

const COLUMNS: { key: Key; en: string; pt: string; title?: [string, string] }[] = [
  { key: "value", en: "Value", pt: "Valor", title: ["Transfermarkt market value", "Valor de mercado (Transfermarkt)"] },
  { key: "apps", en: "Apps", pt: "Jogos" },
  { key: "starts", en: "Starts", pt: "Titular" },
  { key: "goals", en: "Goals", pt: "Golos" },
  { key: "assists", en: "Assists", pt: "Assist." },
  { key: "shots", en: "Shots", pt: "Remates" },
  { key: "sot", en: "On target", pt: "À baliza" },
  { key: "fouls", en: "Fouls", pt: "Faltas", title: ["Fouls committed", "Faltas cometidas"] },
  { key: "fouled", en: "Fouled", pt: "Sofridas", title: ["Fouls suffered", "Faltas sofridas"] },
  { key: "yellow", en: "Yellow", pt: "Amarelos" },
  { key: "red", en: "Red", pt: "Vermelhos" },
];

const POSITIONS = [
  { id: "", en: "All", pt: "Todos" },
  { id: "G", en: "GK", pt: "GR" },
  { id: "D", en: "DEF", pt: "DEF" },
  { id: "M", en: "MID", pt: "MÉD" },
  { id: "F", en: "FWD", pt: "AV" },
];

function posGroup(pos: string | null): string {
  const base = (pos ?? "").split("-")[0].toUpperCase();
  if (base.startsWith("G")) return "G";
  if (["D", "CD", "LB", "RB", "LWB", "RWB", "SW", "CB"].includes(base)) return "D";
  if (["F", "CF", "ST", "LF", "RF"].includes(base)) return "F";
  return "M";
}

const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

export function PlayersTable({ competitions }: { competitions: PickerCompetition[] }) {
  const lang = useLang();
  const [data, setData] = useState<Data | null>(null);
  const [competition, setCompetition] = useState("P1");
  const [position, setPosition] = useState("");
  const [query, setQuery] = useState("");
  const search = useDeferredValue(query);
  const [sort, setSort] = useState<{ key: Key; desc: boolean }>({ key: "goals", desc: true });
  const [page, setPage] = useState(0);

  useEffect(() => {
    fetch(`${BASE}/data/players-table.json`)
      .then((r) => r.json())
      .then(setData)
      .catch(() => setData({ generatedAt: "", season: null, competitions: {} }));
  }, []);

  const available = useMemo(() => competitions.filter((c) => data?.competitions[c.code]?.length), [competitions, data]);

  // The pool of players and their searchable text change with the competition, not per key.
  const pool = useMemo(() => {
    if (!data) return [];
    let list: TableRow[];
    if (competition) list = data.competitions[competition] ?? [];
    else {
      // every competition: add up each player's rows
      const merged = new Map<string, TableRow>();
      for (const comp of Object.values(data.competitions))
        for (const r of comp) {
          const m = merged.get(r.id);
          if (!m) merged.set(r.id, { ...r });
          else
            for (const k of ["apps", "starts", "goals", "assists", "shots", "sot", "fouls", "fouled", "offsides", "yellow", "red", "saves"] as const)
              m[k] += r[k];
        }
      list = [...merged.values()];
    }
    return list.map((row) => ({ row, text: fold(`${row.name}\n${row.team}`) }));
  }, [data, competition]);

  const sorted = useMemo(() => {
    const dir = sort.desc ? -1 : 1;
    return [...pool].sort(
      ({ row: a }, { row: b }) =>
        ((a[sort.key] ?? -1) - (b[sort.key] ?? -1)) * dir || b.goals - a.goals || a.name.localeCompare(b.name),
    );
  }, [pool, sort]);

  const rows = useMemo(() => {
    const q = fold(search.trim());
    return sorted.filter((p) => (!position || posGroup(p.row.pos) === position) && (!q || p.text.includes(q)));
  }, [sorted, position, search]);

  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const current = Math.min(page, pages - 1);
  const shown = rows.slice(current * PAGE, current * PAGE + PAGE);
  const sortBy = (key: Key) => {
    setSort((s) => (s.key === key ? { key, desc: !s.desc } : { key, desc: true }));
    setPage(0);
  };

  return (
    <div className={data ? "" : "opacity-60"}>
      <div className="mb-2 flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-line">
        <Tabs
          label={tr(lang, "Position", "Posição")}
          className="w-full sm:w-auto"
          options={POSITIONS.map((p) => ({ id: p.id, label: lang === "pt" ? p.pt : p.en }))}
          value={position}
          onChange={(p) => {
            setPosition(p);
            setPage(0);
          }}
        />
        <div className="flex w-full flex-col gap-2 pb-3 sm:ml-auto sm:w-auto sm:flex-row sm:py-2">
          <CompetitionPicker
            className="w-full sm:w-auto"
            competitions={available}
            value={competition}
            onChange={(c) => {
              setCompetition(c);
              setPage(0);
            }}
          />
          <input
            type="search"
            aria-label={tr(lang, "Search a player or team", "Procurar jogador ou equipa")}
            placeholder={tr(lang, "Search a player or team", "Procurar jogador ou equipa")}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(0);
            }}
            className="control w-full min-w-0 placeholder:text-ink-3 sm:w-64"
          />
        </div>
      </div>
      <p className="tnum py-2 text-xs text-ink-3">
        {rows.length} {tr(lang, "players", "jogadores")}
        {data?.season ? ` · ${data.season}` : ""}
      </p>

      <div className="scroll-x border-t-2 border-rule lg:overflow-visible">
        <table className="tnum w-full min-w-[46rem] text-sm lg:min-w-[60rem]">
          <thead className="[&_th]:sticky [&_th]:top-0 [&_th]:z-10 [&_th]:bg-bg [&_th]:shadow-[inset_0_-1px_0_var(--line)]">
            <tr>
              <th className="th hidden w-10 py-2 pr-2 text-right sm:table-cell">#</th>
              <th className="th py-2 pr-3 text-left max-sm:left-0 max-sm:!z-20 sm:px-3">{tr(lang, "Player", "Jogador")}</th>
              {COLUMNS.map((c) => {
                const active = sort.key === c.key;
                return (
                  <th key={c.key} className="th px-1 py-2 text-right last:pr-0" aria-sort={active ? (sort.desc ? "descending" : "ascending") : undefined}>
                    <button
                      type="button"
                      onClick={() => sortBy(c.key)}
                      title={c.title ? (lang === "pt" ? c.title[1] : c.title[0]) : undefined}
                      className={`inline-flex items-center gap-1 px-1 py-1 hover:text-ink ${active ? "font-semibold text-ink" : ""}`}
                    >
                      {lang === "pt" ? c.pt : c.en}
                      <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true" className={active ? "" : "invisible"}>
                        {active && !sort.desc ? <path d="M4 1 7 6H1z" fill="currentColor" /> : <path d="M4 7 1 2h6z" fill="currentColor" />}
                      </svg>
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {!data && (
              <tr>
                <td colSpan={COLUMNS.length + 2} className="py-6 text-ink-3">
                  {tr(lang, "Loading…", "A carregar…")}
                </td>
              </tr>
            )}
            {shown.map(({ row: r }, i) => (
              <tr key={r.id} className="group/p hover:bg-surface-2">
                <td className="hidden py-2 pr-2 text-right text-ink-3 sm:table-cell">{current * PAGE + i + 1}</td>
                <td className="max-w-40 py-2 pr-3 max-sm:sticky max-sm:left-0 max-sm:z-[1] max-sm:bg-bg max-sm:shadow-[inset_-1px_0_0_var(--line)] max-sm:group-hover/p:bg-surface-2 sm:max-w-72 sm:px-3">
                  <Link href={`/player/?id=${r.id}`} prefetch={false} className="block truncate font-semibold hover:underline">
                    {r.name}
                  </Link>
                  <span className="flex items-center gap-2 text-xs text-ink-3">
                    <TeamLogo id={r.teamLogo} name={r.team} size={16} />
                    {r.teamSlug ? (
                      <Link href={`/team/${r.teamSlug}/`} prefetch={false} className="truncate hover:underline">
                        {r.team}
                      </Link>
                    ) : (
                      <span className="truncate">{r.team}</span>
                    )}
                  </span>
                </td>
                {COLUMNS.map((c) => (
                  <td
                    key={c.key}
                    className={`whitespace-nowrap px-2 py-2 text-right last:pr-0 ${sort.key === c.key ? "figure text-lg text-ink" : "text-ink-2"}`}
                  >
                    {c.key === "value" ? money(r.value, lang) : r[c.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-ink-3">
        {tr(
          lang,
          "Totals from the published line-ups of this season (main leagues and UEFA). Market values: Transfermarkt open data. Photos, minutes, dribbles or pass accuracy are not available from free sources.",
          "Totais das escalações publicadas desta época (ligas principais e UEFA). Valores de mercado: dados abertos do Transfermarkt. Fotos, minutos, dribles ou % de passe não existem em fontes gratuitas.",
        )}
      </p>

      <Pager page={current} pages={pages} onPage={setPage} previous={<T en="Previous" pt="Anterior" />} next={<T en="Next" pt="Seguinte" />} />
    </div>
  );
}
