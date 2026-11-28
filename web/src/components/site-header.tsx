import Link from "next/link";

import { LanguageToggle } from "./language-toggle";
import { MobileMenu, NavLinks } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";

export function SiteHeader() {
  return (
    // Sticky on phones and tablets, where the menu button should stay in reach.
    <header className="sticky top-0 z-40 border-b-2 border-rule bg-bg lg:static">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-x-6 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <PitchMark />
          <span className="display text-xl">Match Predictor</span>
        </Link>
        <div className="hidden h-full items-center gap-6 lg:flex">
          <NavLinks />
          <LanguageToggle />
          <ThemeToggle />
        </div>
        <div className="flex items-center gap-2 lg:hidden">
          <ThemeToggle />
          <MobileMenu />
        </div>
      </div>
    </header>
  );
}

/** A pitch seen from above, its two goals in the home and away colours. */
function PitchMark() {
  return (
    <svg width="28" height="20" viewBox="0 0 28 20" aria-hidden="true" className="text-ink">
      <rect x="1" y="1" width="26" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <line x1="14" y1="1" x2="14" y2="19" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="14" cy="10" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <rect x="1" y="6" width="4" height="8" fill="var(--home)" />
      <rect x="23" y="6" width="4" height="8" fill="var(--away)" />
    </svg>
  );
}
