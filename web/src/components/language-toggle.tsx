"use client";

import { setLang, useLang } from "@/lib/use-lang";

export function LanguageToggle() {
  const lang = useLang();
  return (
    <div role="group" aria-label="Language / Idioma" className="flex gap-2 text-xs">
      {(["en", "pt"] as const).map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={lang === l}
          onClick={() => setLang(l)}
          className={`py-1 uppercase transition-colors ${
            lang === l ? "font-semibold text-ink underline decoration-2 underline-offset-4" : "text-ink-3 hover:text-ink"
          }`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
