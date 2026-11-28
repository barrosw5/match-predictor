"use client";

import { useMemo, useState } from "react";

import { int, num, pct, signed } from "@/lib/format";
import { L, LocalDate, T, tr } from "@/lib/i18n";
import type { Outcome, Performance, WindowKey } from "@/lib/types";
import { useLang } from "@/lib/use-lang";

import { CalibrationChart } from "./charts/calibration-chart";
import { CompetitionBars } from "./charts/competition-bars";
import { DailyChart } from "./charts/daily-chart";
import { ModelVsMarket } from "./model-vs-market";
import { ResultsTable } from "./results-table";
import { Block, Figure, Tabs } from "./ui";

const WINDOWS: { key: WindowKey; en: string; pt: string; days: number | null }[] = [
  { key: "7d", en: "7 days", pt: "7 dias", days: 7 },
  { key: "30d", en: "30 days", pt: "30 dias", days: 30 },
  { key: "90d", en: "90 days", pt: "90 dias", days: 90 },
  { key: "all", en: "All time", pt: "Sempre", days: null },
];

const OUTCOME_NAMES: Record<Outcome, { en: string; pt: string }> = {
  H: { en: "Home win", pt: "Vitória da casa" },
  D: { en: "Draw", pt: "Empate" },
  A: { en: "Away win", pt: "Vitória de fora" },
};

export function PerformanceView({ perf, valueEdge }: { perf: Performance; valueEdge: number }) {
  const lang = useLang();
  const [windowKey, setWindowKey] = useState<WindowKey>("30d");
  const win = WINDOWS.find((w) => w.key === windowKey)!;
  const s = perf.windows[windowKey];

  const daily = useMemo(() => {
    const cutoff = win.days === null ? null : Date.parse(perf.generatedAt) - win.days * 864e5;
    return perf.daily.filter((d) => cutoff === null || Date.parse(`${d.date}T23:59:59Z`) >= cutoff);
  }, [perf, win]);

  const allTime = win.days === null && (perf.monthly?.length ?? 0) > 1;
  const live = s.sources?.live ?? 0;
  const backtest = s.sources?.backtest ?? 0;

  return (
    <div>
      <div className="mb-8">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line">
          <Tabs
            label={tr(lang, "Period", "Período")}
            options={WINDOWS.map((w) => ({ id: w.key, label: <T en={w.en} pt={w.pt} /> }))}
            value={windowKey}
            onChange={setWindowKey}
          />
          {s.n > 0 && (
            <span className="tnum pb-2 text-sm text-ink-2">
              <T
                en={`${int(s.n)} settled forecasts${backtest ? ` · ${int(live)} live, ${int(backtest)} from the backtest` : ""}`}
                pt={`${int(s.n, "pt")} previsões avaliadas${backtest ? ` · ${int(live, "pt")} em direto, ${int(backtest, "pt")} da simulação` : ""}`}
              />
            </span>
          )}
        </div>
        {backtest > 0 && s.since && (
          <p className="mt-2 max-w-3xl text-xs leading-5 text-ink-3">
            <T en="From" pt="Desde" /> <LocalDate iso={`${s.since}T12:00:00Z`} kind="full" />.{" "}
            <T
              en="Backtest: each week was predicted by a model trained only on the matches before it, as if it had been running then. Live: forecasts saved before kick-off."
              pt="Simulação: cada semana foi prevista por um modelo treinado só com os jogos anteriores, como se já estivesse a funcionar nessa altura. Em direto: previsões guardadas antes do apito inicial."
            />
          </p>
        )}
      </div>

      {s.n === 0 ? (
        <p className="border-t border-line py-12 text-center text-ink-2">
          <T en="No settled forecasts in this period yet." pt="Ainda não há previsões avaliadas neste período." />
        </p>
      ) : (
        <div className="space-y-12">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-4">
            <Figure
              label={<T en="Correct picks" pt="Previsões certas" />}
              value={<L f={(l) => pct(s.accuracy, 1, l)} />}
              detail={<T en={`${int(s.correct)} of ${int(s.n)} matches`} pt={`${int(s.correct, "pt")} de ${int(s.n, "pt")} jogos`} />}
            />
            <Figure
              label={<T en="Bookmakers' favourite" pt="Favorito das casas" />}
              value={<L f={(l) => pct(s.market?.accuracy, 1, l)} />}
              detail={
                <T
                  en={`model ${pct(s.market?.modelAccuracy, 1)} on the same ${int(s.market?.n)} games`}
                  pt={`modelo ${pct(s.market?.modelAccuracy, 1, "pt")} nos mesmos ${int(s.market?.n, "pt")} jogos`}
                />
              }
            />
            <Figure
              label={<T en="Goal error per team" pt="Erro de golos por equipa" />}
              value={<L f={(l) => num(s.goalMae, 2, l)} />}
              detail={
                <T
                  en={`exact score hit ${int(s.exactScores)} times (${pct((s.exactScores ?? 0) / s.n, 1)})`}
                  pt={`resultado exato ${int(s.exactScores, "pt")} vezes (${pct((s.exactScores ?? 0) / s.n, 1, "pt")})`}
                />
              }
            />
            <Figure
              label={<T en="Probability on the real result" pt="Probabilidade no resultado real" />}
              value={<L f={(l) => pct(s.avgPActual, 1, l)} />}
              detail={<L f={(l) => `Brier ${num(s.brier, 3, l)} · RPS ${num(s.rps, 3, l)}`} />}
            />
          </dl>

          <Block
            title={allTime ? <T en="Month by month" pt="Mês a mês" /> : <T en="Day by day" pt="Dia a dia" />}
            aside={
              <ul className="flex gap-4 text-xs text-ink-2">
                <li className="flex items-center gap-2">
                  <span className="inline-block h-3 w-3 bg-rule" aria-hidden="true" />
                  <T en="Correct" pt="Certos" />
                </li>
                <li className="flex items-center gap-2">
                  <span className="inline-block h-3 w-3 bg-draw" aria-hidden="true" />
                  <T en="Missed" pt="Errados" />
                </li>
              </ul>
            }
          >
            {allTime ? <DailyChart days={perf.monthly!} unit="month" /> : <DailyChart days={daily} />}
          </Block>

          <div className="grid grid-cols-1 items-start gap-x-12 gap-y-12 lg:grid-cols-2">
            <div className="grid min-w-0 grid-cols-1 content-start gap-12">
              {s.market && <ModelVsMarket m={s.market} />}
              <Block
                title={<T en="Value picks" pt="Apostas de valor" />}
                intro={
                  <T
                    en={`A 1-unit bet whenever the model's expected value beat ${pct(valueEdge)} at the quoted odds.`}
                    pt={`Aposta de 1 unidade sempre que o valor esperado do modelo superou ${pct(valueEdge)} às odds oferecidas.`}
                  />
                }
              >
                <dl className="grid grid-cols-3 gap-4">
                  <Figure size="md" label={<T en="Bets" pt="Apostas" />} value={<L f={(l) => int(s.value?.bets, l)} />} />
                  <Figure size="md" label={<T en="Won" pt="Ganhas" />} value={<L f={(l) => int(s.value?.won, l)} />} />
                  <Figure
                    size="md"
                    label={<T en="Return" pt="Retorno" />}
                    value={<L f={(l) => (s.value?.roi == null ? "–" : signed(s.value.roi * 100, 1, "%", l))} />}
                  />
                </dl>
                <p className="mt-4 text-xs leading-5 text-ink-2">
                  <T
                    en="Bookmaker prices are hard to beat: when the model disagrees strongly with them, the market is usually right. Reported as-is."
                    pt="É difícil bater as odds das casas: quando o modelo discorda muito delas, normalmente são as casas que têm razão. Mostrado tal como é."
                  />
                </p>
              </Block>
            </div>
            <div className="grid min-w-0 grid-cols-1 content-start gap-12">
              <Block
                title={<T en="What it picked" pt="O que escolheu" />}
                intro={
                  <T
                    en="Picks are the single most likely outcome, so draws are rarely chosen even though they happen in about a quarter of games."
                    pt="A previsão é o resultado mais provável, por isso o empate quase nunca é escolhido, apesar de acontecer em cerca de um quarto dos jogos."
                  />
                }
              >
                <div className="scroll-x">
                  <table className="tnum w-full text-sm">
                    <thead>
                      <tr className="border-b border-line text-left">
                        <th className="th pb-2">
                          <T en="Outcome" pt="Resultado" />
                        </th>
                        <th className="th pb-2 text-right">
                          <T en="Picked" pt="Escolhido" />
                        </th>
                        <th className="th pb-2 text-right">
                          <T en="Right" pt="Certo" />
                        </th>
                        <th className="th pb-2 text-right">
                          <T en="Happened" pt="Aconteceu" />
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {(["H", "D", "A"] as Outcome[]).map((o) => {
                        const b = s.byOutcome?.[o];
                        return (
                          <tr key={o}>
                            <td className="py-2">
                              <T en={OUTCOME_NAMES[o].en} pt={OUTCOME_NAMES[o].pt} />
                            </td>
                            <td className="py-2 text-right">
                              <L f={(l) => int(b?.predicted, l)} />
                            </td>
                            <td className="py-2 text-right">
                              <L f={(l) => (b && b.predicted ? pct(b.correct / b.predicted, 0, l) : "–")} />
                            </td>
                            <td className="py-2 text-right text-ink-2">
                              <L f={(l) => (b ? pct(b.actual / s.n, 0, l) : "–")} />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Block>
              <Block
                title={<T en="Are the probabilities honest?" pt="As probabilidades são fiáveis?" />}
                intro={
                  <T
                    en="Every home, draw and away probability, grouped in 10% bins."
                    pt="Todas as probabilidades de casa, empate e fora, agrupadas em intervalos de 10%."
                  />
                }
              >
                <CalibrationChart bins={s.calibration} />
              </Block>
            </div>
          </div>

          <Block title={<T en="By competition" pt="Por competição" />} intro={<T en="Share of correct picks." pt="Percentagem de previsões certas." />}>
            <CompetitionBars rows={s.byCompetition} overall={s.accuracy} />
          </Block>
        </div>
      )}

      <Block
        className="mt-12"
        title={<T en="Every forecast" pt="Todas as previsões" />}
        intro={
          <T
            en="The model's pick before kick-off, the bookmakers' favourite and the final score."
            pt="A previsão do modelo antes do jogo, o favorito das casas de apostas e o resultado final."
          />
        }
      >
        <ResultsTable days={win.days} generatedAt={perf.generatedAt} />
      </Block>
    </div>
  );
}
