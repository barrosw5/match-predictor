import type { FormGame } from "./types";

/** Result letters in Portuguese: vitória, empate, derrota. */
export const RESULT_PT = { W: "V", D: "E", L: "D" } as const;

/** A filled square for a result: the latest match in a form guide, or a match list. */
export const FILLED: Record<FormGame["result"], string> = {
  W: "bg-[var(--good)] text-white",
  D: "bg-[var(--draw-fill)] text-white",
  L: "bg-[var(--bad)] text-white",
};
