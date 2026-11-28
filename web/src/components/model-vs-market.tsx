import { int, num, pct } from "@/lib/format";
import { L, T } from "@/lib/i18n";
import type { WindowStats } from "@/lib/types";

import { Block, Figure } from "./ui";

type Market = NonNullable<WindowStats["market"]>;

/** Head-to-head on the same matches: the model's pick vs the bookmakers' favourite. */
export function ModelVsMarket({ m }: { m: Market }) {
  if (!m.n || m.accuracy === null || m.modelAccuracy === null) return null;
  const d = m.disagree;
  const rows = [
    {
      en: "Correct picks",
      pt: "Previsões certas",
      format: (v: number | undefined, l: "en" | "pt") => pct(v, 1, l),
      model: m.modelAccuracy,
      market: m.accuracy,
      lower: false,
    },
    {
      en: "Probability given to the real result",
      pt: "Probabilidade dada ao resultado real",
      format: (v: number | undefined, l: "en" | "pt") => pct(v, 1, l),
      model: m.modelPActual,
      market: m.pActual,
      lower: false,
    },
    {
      en: "Brier score (lower is better)",
      pt: "Brier score (menor é melhor)",
      format: (v: number | undefined, l: "en" | "pt") => num(v, 3, l),
      model: m.modelBrier,
      market: m.brier,
      lower: true,
    },
  ];

  return (
    <Block
      title={<T en="Model vs bookmakers" pt="Modelo vs casas de apostas" />}
      intro={
        <T
          en={`Same ${int(m.n)} matches. The bookmakers' pick is the favourite in the odds.`}
          pt={`Os mesmos ${int(m.n, "pt")} jogos. A escolha das casas é o favorito nas odds.`}
        />
      }
    >
      <table className="tnum w-full table-fixed text-sm">
        <colgroup>
          <col />
          <col className="w-24" />
          <col className="w-24" />
        </colgroup>
        <thead>
          <tr className="border-b border-line text-left">
            <th className="th pb-2" />
            <th className="th pb-2 text-right">
              <span className="mr-2 inline-block h-2 w-2 bg-rule" aria-hidden="true" />
              <T en="Model" pt="Modelo" />
            </th>
            <th className="th pb-2 text-right">
              <span className="mr-2 inline-block h-2 w-2 bg-draw" aria-hidden="true" />
              <T en="Bookies" pt="Casas" />
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((r) => {
            const known = r.model !== undefined && r.market !== undefined && r.model !== r.market;
            const better = known ? (r.model! > r.market! !== r.lower ? "model" : "market") : null;
            return (
              <tr key={r.en}>
                <td className="py-2 pr-3 text-ink-2">
                  <T en={r.en} pt={r.pt} />
                </td>
                {(["model", "market"] as const).map((side) => (
                  <td key={side} className={`py-2 text-right align-top ${better === side ? "font-semibold" : "text-ink-3"}`}>
                    <L f={(l) => r.format(r[side], l)} />
                    {better === side && (
                      <span className="block text-[11px] font-normal leading-4 text-ink-3">
                        <T en="better" pt="melhor" />
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="mt-4 space-y-2">
        <Bar className="bg-rule" value={m.modelAccuracy} label={<T en="Model" pt="Modelo" />} />
        <Bar className="bg-draw" value={m.accuracy} label={<T en="Bookmakers" pt="Casas" />} />
      </div>

      {d && d.n > 0 && (
        <div className="mt-6 border-t border-line pt-4">
          <h3 className="mb-4 text-sm font-semibold">
            <T en={`When they disagreed (${int(d.n)} matches)`} pt={`Quando discordaram (${int(d.n, "pt")} jogos)`} />
          </h3>
          <dl className="grid grid-cols-3 gap-4">
            <Figure size="md" label={<T en="Model was right" pt="Modelo acertou" />} value={<L f={(l) => int(d.model, l)} />} />
            <Figure size="md" label={<T en="Bookmakers were right" pt="Casas acertaram" />} value={<L f={(l) => int(d.market, l)} />} />
            <Figure size="md" label={<T en="Neither" pt="Nenhum" />} value={<L f={(l) => int(d.neither, l)} />} />
          </dl>
          <p className="mt-3 text-xs text-ink-3">
            <T
              en={`They picked the same outcome in the other ${int(m.agree)} matches.`}
              pt={`Escolheram o mesmo resultado nos outros ${int(m.agree, "pt")} jogos.`}
            />
          </p>
        </div>
      )}
    </Block>
  );
}

function Bar({ className, value, label }: { className: string; value: number; label: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[5rem_minmax(0,1fr)_3.5rem] items-center gap-3 text-sm">
      <span className="text-xs text-ink-2">{label}</span>
      <span className="relative h-3">
        <span className={`grow-x absolute inset-y-0 left-0 ${className}`} style={{ width: `${value * 100}%` }} />
      </span>
      <span className="figure text-right text-lg">
        <L f={(l) => pct(value, 1, l)} />
      </span>
    </div>
  );
}
