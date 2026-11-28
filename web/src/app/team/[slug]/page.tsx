import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Verdict } from "@/components/badges";
import { ProbabilityBar } from "@/components/probability-bar";
import { Movement } from "@/components/ranking-table";
import { TeamHistory } from "@/components/team-history";
import { EloChart, ValueChart } from "@/components/team-charts";
import { TeamLogo } from "@/components/team-logo";
import { Block, Figure } from "@/components/ui";
import { getTeams } from "@/lib/data";
import { formatTime, money, pct } from "@/lib/format";
import { competitionLabel, countryName, L, LocalDate, T } from "@/lib/i18n";
import type { SquadPlayer } from "@/lib/types";

export const dynamicParams = false;

export function generateStaticParams() {
  const slugs = Object.keys(getTeams());
  // Static export needs at least one path even before the pipeline has produced data.
  return slugs.length ? slugs.map((slug) => ({ slug })) : [{ slug: "none" }];
}

export async function generateMetadata({ params }: PageProps<"/team/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const team = getTeams()[slug];
  return team ? { title: team.name, description: `${team.name}: Elo, forecasts, squad and full match history.` } : {};
}

const GROUPS: { en: string; pt: string; test: (p: SquadPlayer) => boolean }[] = [
  { en: "Goalkeepers", pt: "Guarda-redes", test: (p) => (p.pos ?? "").startsWith("G") },
  { en: "Defenders", pt: "Defesas", test: (p) => (p.pos ?? "").startsWith("D") },
  { en: "Midfielders", pt: "Médios", test: (p) => (p.pos ?? "").startsWith("M") },
  { en: "Forwards", pt: "Avançados", test: (p) => (p.pos ?? "").startsWith("F") },
];

export default async function TeamPage({ params }: PageProps<"/team/[slug]">) {
  const { slug } = await params;
  const team = getTeams()[slug];
  if (!team) notFound();
  const correct = team.record.filter((r) => r.correct).length;
  const grouped = GROUPS.map((g) => ({ ...g, players: team.squad.filter(g.test) }));
  const other = team.squad.filter((p) => !GROUPS.some((g) => g.test(p)));

  return (
    <article className="py-6">
      <Link href="/ranking/" className="text-sm text-ink-2 hover:text-ink">
        <T en="Back to the ranking" pt="Voltar ao ranking" />
      </Link>

      <header className="block-rule mt-4 flex flex-wrap items-center gap-x-6 gap-y-6">
        <TeamLogo id={team.logo} name={team.name} size={72} />
        <div className="min-w-0 flex-1">
          <h1 className="display text-4xl sm:text-6xl">{team.name}</h1>
          <p className="mt-1 text-sm text-ink-2">
            {team.league ? (
              <T en={competitionLabel(team.league, "en")} pt={competitionLabel(team.league, "pt")} />
            ) : (
              <T en="UEFA competitions" pt="Competições UEFA" />
            )}
            {team.country && (
              <>
                {" · "}
                <T en={countryName(team.country, "en")} pt={countryName(team.country, "pt")} />
              </>
            )}
          </p>
        </div>
        <dl className="grid w-full grid-cols-3 gap-3 sm:gap-6 lg:w-auto lg:min-w-[28rem]">
          <Figure
            size="md"
            label={<T en="Elo ranking" pt="Ranking Elo" />}
            value={`#${team.rank}`}
            detail={
              <span className="inline-flex items-center gap-1.5">
                Elo {Math.round(team.elo)}
                <span className="i18n-en">
                  <Movement change={team.change30} lang="en" />
                </span>
                <span className="i18n-pt">
                  <Movement change={team.change30} lang="pt" />
                </span>
              </span>
            }
          />
          <Figure
            size="md"
            label={<T en="Squad value" pt="Valor do plantel" />}
            value={<L f={(l) => money(team.value, l)} />}
            detail={
              team.valueDate ? (
                <>
                  Transfermarkt, <LocalDate iso={`${team.valueDate.slice(0, 10)}T12:00:00Z`} kind="monthYear" />
                </>
              ) : undefined
            }
          />
          <Figure
            size="md"
            label={<T en="Forecasts right" pt="Previsões certas" />}
            value={<L f={(l) => (team.record.length ? pct(correct / team.record.length, 0, l) : "–")} />}
            detail={<T en={`${correct} of ${team.record.length}`} pt={`${correct} de ${team.record.length}`} />}
          />
        </dl>
      </header>

      <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Block title={<T en="Elo over the last year" pt="Elo no último ano" />}>
          <EloChart points={team.eloHistory} />
        </Block>
        <Block
          title={<T en="Squad value over time" pt="Valor do plantel ao longo do tempo" />}
          intro={<T en="Sum of player market values, every 6 months." pt="Soma dos valores de mercado dos jogadores, a cada 6 meses." />}
        >
          <ValueChart history={team.valueHistory} />
        </Block>
      </div>

      {team.upcoming.length > 0 && (
        <Block className="mt-12" title={<T en="Next matches" pt="Próximos jogos" />}>
          <ul className="divide-y divide-line border-t border-line">
            {team.upcoming.map((m) => (
              <li key={m.id}>
                <Link href={`/match/${m.id}/`} prefetch={false} className="grid grid-cols-1 gap-2 py-3 hover:bg-surface-2 sm:grid-cols-[10rem_minmax(0,1fr)_minmax(0,1fr)] sm:items-center">
                  <span className="text-sm text-ink-2">
                    <LocalDate iso={m.kickoff} kind="short" /> · {formatTime(m.kickoff)}
                    <span className="block text-xs text-ink-3">
                      <T en={competitionLabel(m.competition, "en")} pt={competitionLabel(m.competition, "pt")} />
                    </span>
                  </span>
                  <span className="flex min-w-0 items-center gap-2 font-medium">
                    <span className="text-xs font-normal text-ink-3">{m.home ? "vs" : <T en="at" pt="em" />}</span>
                    <TeamLogo id={m.opponentLogo} name={m.opponent} size={20} />
                    <span className="truncate">{m.opponent}</span>
                  </span>
                  <span>
                    <ProbabilityBar
                      probs={{ home: m.win, draw: m.draw, away: m.loss }}
                      labels={[<T key="w" en="Win" pt="Vitória" />, <T key="d" en="Draw" pt="Empate" />, <T key="l" en="Loss" pt="Derrota" />]}
                    />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-ink-3">
            <T en="Bars from this team's point of view: win, draw, loss." pt="Barras do ponto de vista desta equipa: vitória, empate, derrota." />
          </p>
        </Block>
      )}

      {team.record.length > 0 && (
        <Block className="mt-12" title={<T en="Recent forecasts" pt="Previsões recentes" />}>
          <ul className="grid grid-cols-1 gap-x-12 sm:grid-cols-2">
            {team.record.slice(0, 12).map((r, i) => {
              const pickText =
                r.pick === "D" ? { en: "draw", pt: "empate" } : (r.pick === "H") === r.home ? { en: "win", pt: "vitória" } : { en: "loss", pt: "derrota" };
              const row = (
                <span className="flex items-center gap-3 border-b border-line py-2 text-sm">
                  <span className="w-11 shrink-0 text-xs text-ink-3 sm:w-14">
                    <LocalDate iso={`${r.date}T12:00:00Z`} kind="dayMonth" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span className="shrink-0 text-xs text-ink-3">{r.home ? "vs" : <T en="at" pt="em" />}</span>
                      <TeamLogo id={r.opponentLogo} name={r.opponent} size={16} />
                      <span className="truncate">{r.opponent}</span>
                    </span>
                    <span className="block text-xs text-ink-2">
                      <T en={`pick: ${pickText.en}`} pt={`previsão: ${pickText.pt}`} />
                    </span>
                  </span>
                  <span className="tnum shrink-0 font-semibold">
                    {r.goalsFor}–{r.goalsAgainst}
                  </span>
                  <Verdict correct={r.correct} />
                </span>
              );
              return (
                <li key={`${r.date}-${i}`}>
                  {r.id ? (
                    <Link href={`/match/${r.id}/`} prefetch={false} className="block hover:bg-surface-2">
                      {row}
                    </Link>
                  ) : (
                    row
                  )}
                </li>
              );
            })}
          </ul>
        </Block>
      )}

      <Block className="mt-12" title={<T en="Squad" pt="Plantel" />}>
        {team.squad.length === 0 ? (
          <p className="mt-2 text-sm text-ink-3">
            <T en="Squad not available." pt="Plantel não disponível." />
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-x-12 gap-y-6 md:grid-cols-2">
            {[...grouped, { en: "Others", pt: "Outros", players: other }]
              .filter((g) => g.players.length > 0)
              .map((g) => (
                <div key={g.en}>
                  <h3 className="border-b border-line pb-2 text-sm font-semibold">
                    <T en={g.en} pt={g.pt} />
                  </h3>
                  <SquadList players={g.players} />
                </div>
              ))}
          </div>
        )}
        <p className="mt-3 text-xs text-ink-3">
          <T
            en="Current squad from ESPN. Goals and assists: this season, all covered competitions; appearances: matches with published line-ups."
            pt="Plantel atual (ESPN). Golos e assistências: esta época, em todas as competições cobertas; jogos: partidas com escalação publicada."
          />
        </p>
      </Block>

      <Block className="mt-12" title={<T en="Every match" pt="Todos os jogos" />}>
        <TeamHistory rows={team.history} />
      </Block>
    </article>
  );
}

function SquadList({ players }: { players: SquadPlayer[] }) {
  return (
    <ul className="divide-y divide-line">
      {players.map((p) => (
        <li key={p.id}>
          <Link href={`/player/?id=${p.id}`} prefetch={false} className="tnum flex h-9 items-center gap-3 text-sm hover:bg-surface-2">
            <span className="tnum w-6 shrink-0 text-right text-xs text-ink-3">{p.jersey ?? "–"}</span>
            <span className="min-w-0 flex-1 truncate">{p.name}</span>
            <span className="hidden shrink-0 text-xs text-ink-3 sm:inline">{p.nationality ?? ""}</span>
            <span className="w-10 shrink-0 text-right text-xs text-ink-2">{p.age ?? ""}</span>
            <span className="w-14 shrink-0 text-right text-xs text-ink-2">
              {p.goals ? `${p.goals} G` : ""}
              {p.assists ? ` ${p.assists} A` : ""}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

