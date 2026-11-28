// Number, money and time helpers. Language-dependent text lives in i18n.tsx.

export type Lang = "en" | "pt";

const TIME_ZONE = "Europe/Lisbon";

type Maybe = number | null | undefined;

const missing = (x: Maybe): x is null | undefined => x === null || x === undefined || Number.isNaN(x);

/** Fixed decimals, with a decimal comma in Portuguese. */
const fixed = (x: number, digits: number, lang: Lang) => {
  const text = x.toFixed(digits);
  return lang === "pt" ? text.replace(".", ",") : text;
};

export function pct(x: Maybe, digits = 0, lang: Lang = "en"): string {
  return missing(x) ? "–" : `${fixed(x * 100, digits, lang)}%`;
}

export function num(x: Maybe, digits = 2, lang: Lang = "en"): string {
  return missing(x) ? "–" : fixed(x, digits, lang);
}

/** "+12", "−3" or "0": a value that rounds to zero carries no sign. */
export function signed(x: Maybe, digits = 1, suffix = "", lang: Lang = "en"): string {
  if (missing(x)) return "–";
  const v = Math.abs(x).toFixed(digits);
  const sign = Number(v) === 0 ? "" : x > 0 ? "+" : "−";
  return `${sign}${lang === "pt" ? v.replace(".", ",") : v}${suffix}`;
}

export function int(x: Maybe, lang: Lang = "en"): string {
  if (missing(x)) return "–";
  const grouped = Math.round(x).toLocaleString("en-GB");
  // Portuguese groups thousands with a thin no-break space.
  return lang === "pt" ? grouped.replace(/,/g, " ") : grouped;
}

/** A market value given in millions of euros: "€963m" / "963 M€", "€1.25bn" / "1,25 mil M€". */
export function money(millions: Maybe, lang: Lang = "en"): string {
  if (missing(millions)) return "–";
  const abs = Math.abs(millions);
  const sign = millions < 0 ? "−" : "";
  if (abs >= 1000) {
    const v = fixed(abs / 1000, 2, lang);
    return lang === "pt" ? `${sign}${v} mil M€` : `${sign}€${v}bn`;
  }
  if (abs > 0 && abs < 1) {
    const v = Math.round(abs * 1000);
    return lang === "pt" ? `${sign}${v} mil €` : `${sign}€${v}k`;
  }
  const v = abs >= 10 || abs % 1 === 0 ? String(Math.round(abs)) : fixed(abs, 1, lang);
  return lang === "pt" ? `${sign}${v} M€` : `${sign}€${v}m`;
}

const timeFmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: TIME_ZONE });
const dateKeyFmt = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: TIME_ZONE,
});

export const formatTime = (iso: string) => timeFmt.format(new Date(iso));
export const dateKey = (iso: string) => dateKeyFmt.format(new Date(iso));
