"use client";

import { competitionLabel, countryName, tr } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";

import { Dropdown } from "./dropdown";
import { ThemedLogo } from "./team-logo";

export type PickerCompetition = { code: string; country: string; logo?: string | null };

export function CompetitionLogo({ src: raw, size = 16 }: { src?: string | null; size?: number }) {
  const src = raw?.replace(/^http:/, "https:");
  if (!src) return <span className="inline-block shrink-0" style={{ width: size, height: size }} aria-hidden="true" />;
  if (src.startsWith("https://a.espncdn.com/i/")) return <ThemedLogo path={src.slice("https://a.espncdn.com".length)} size={size} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- static export, remote CDN image
    <img src={src} alt="" width={size} height={size} loading="lazy" className="shrink-0 object-contain" style={{ width: size, height: size }} />
  );
}

/** Competition menu with logos, by default with an "every competition" choice. */
export function CompetitionPicker({
  competitions,
  value,
  onChange,
  className = "",
  allowAll = true,
}: {
  competitions: PickerCompetition[];
  value: string;
  onChange: (code: string) => void;
  className?: string;
  allowAll?: boolean;
}) {
  const lang = useLang();
  const options = competitions.map((c) => ({
    value: c.code,
    label: `${countryName(c.country, lang)} · ${competitionLabel(c.code, lang)}`,
    icon: <CompetitionLogo src={c.logo} />,
  }));
  return (
    <Dropdown
      label={tr(lang, "Competition", "Competição")}
      className={`sm:min-w-56 ${className}`}
      options={allowAll ? [{ value: "", label: tr(lang, "Every competition", "Todas as competições"), icon: null }, ...options] : options}
      value={value}
      onChange={onChange}
    />
  );
}
