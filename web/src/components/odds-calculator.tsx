"use client";

import { useState } from "react";

import { num, pct, signed } from "@/lib/format";
import { L, T } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";
import type { Odds, Probs } from "@/lib/types";

const ROWS = [
  { key: "home", label: "1" },
  { key: "draw", label: "X" },
  { key: "away", label: "2" },
] as const;

/**
 * Expected value of a 1-unit stake at the reader's own bookmaker odds:
 * EV = model probability x decimal odds - 1.
 */
export function OddsCalculator({ probs, odds, names }: { probs: Probs; odds: Odds | null; names: [string, string] }) {
  const lang = useLang();
  // What the reader typed; untouched fields show the published odds in their language.
  const [typed, setValues] = useState<Record<string, string>>({});
  const published = (key: "home" | "draw" | "away") => (odds ? String(odds[key]).replace(".", lang === "pt" ? "," : ".") : "");
  const values = {
    home: typed.home ?? published("home"),
    draw: typed.draw ?? published("draw"),
    away: typed.away ?? published("away"),
  };

  return (
    <div>
      <div className="grid grid-cols-[1fr_6rem_5rem] items-center gap-x-3 gap-y-2 text-sm">
        <span className="text-xs text-ink-3">
          <T en="Outcome" pt="Resultado" />
        </span>
        <span className="text-xs text-ink-3">
          <T en="Your odds" pt="As tuas odds" />
        </span>
        <span className="text-right text-xs text-ink-3">
          <T en="Exp. value" pt="Valor esperado" />
        </span>
        {ROWS.map(({ key, label }) => {
          const o = Number.parseFloat(values[key].replace(",", "."));
          const valid = Number.isFinite(o) && o > 1;
          const ev = valid ? probs[key] * o - 1 : null;
          return (
            <div key={key} className="contents">
              <label htmlFor={`odds-${key}`} className="truncate">
                <span className="tnum mr-2 text-ink-3">{label}</span>
                {key === "home" ? names[0] : key === "away" ? names[1] : <T en="Draw" pt="Empate" />}
              </label>
              <input
                id={`odds-${key}`}
                inputMode="decimal"
                value={values[key]}
                onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
                placeholder={lang === "pt" ? "2,10" : "2.10"}
                className="control tnum w-full !px-2 text-right"
              />
              <span
                className={`tnum text-right font-medium ${ev === null ? "text-ink-3" : ev > 0 ? "text-good-ink" : "text-ink-2"}`}
              >
                <L f={(l) => (ev === null ? "–" : signed(ev * 100, 1, "%", l))} />
              </span>
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-xs leading-5 text-ink-2">
        <T
          en="Positive values mean the odds pay more than the model thinks the outcome is worth. Break-even odds:"
          pt="Valores positivos significam que as odds pagam mais do que o modelo acha que o resultado vale. Odds mínimas para compensar:"
        />{" "}
        <span className="tnum">
          <L f={(l) => ROWS.map(({ key }) => num(1 / probs[key], 2, l)).join(" / ")} />
        </span>{" "}
        (<T en="model" pt="modelo" /> <L f={(l) => ROWS.map(({ key }) => pct(probs[key], 0, l)).join(" / ")} />).
      </p>
    </div>
  );
}
