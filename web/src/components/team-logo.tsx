"use client";

import { useState, type SyntheticEvent } from "react";

const CDN = "https://a.espncdn.com";

/** ESPN's resizing proxy, so a 20px crest does not download a 500px file. */
const resized = (path: string, px: number) => `${CDN}/combiner/i?img=${path}&w=${px}&h=${px}`;

/**
 * One CDN image with a second chance: the resizing proxy first, then the original file.
 * It reports failure only when both are gone. The ref also covers images that broke
 * before React attached its handlers (the pages are pre-rendered).
 */
function CdnImage({
  path,
  size,
  className,
  onFail,
}: {
  path: string;
  size: number;
  className: string;
  onFail: () => void;
}) {
  const sources = [resized(path, size <= 24 ? 48 : 96), `${CDN}${path}`];
  const [attempt, setAttempt] = useState(0);

  const next = (img: HTMLImageElement) => {
    if (Number(img.dataset.attempt) !== attempt || img.dataset.handled === String(attempt)) return;
    img.dataset.handled = String(attempt); // the same failure must not count twice
    if (attempt + 1 < sources.length) setAttempt(attempt + 1);
    else onFail();
  };

  return (
    // eslint-disable-next-line @next/next/no-img-element -- static export, remote CDN image
    <img
      alt=""
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      data-attempt={attempt}
      src={sources[attempt]}
      ref={(img) => {
        // "complete" with no pixels, on a visible image that has a URL: it already failed
        if (img && img.complete && img.naturalWidth === 0 && img.currentSrc && img.offsetParent) next(img);
      }}
      onError={(e: SyntheticEvent<HTMLImageElement>) => next(e.currentTarget)}
      className={`shrink-0 object-contain ${className}`}
      style={{ width: size, height: size }}
    />
  );
}

/**
 * A logo with ESPN's dark-background variant ("500-dark") in the dark theme. Many crests
 * are black or navy and vanish on a dark surface. Both images are in the markup and CSS
 * shows the one for the current theme (lazy images that are hidden are never fetched).
 * When a club has no dark variant, the regular one is used in both themes.
 */
export function ThemedLogo({ path, size, onFail }: { path: string; size: number; onFail?: () => void }) {
  const [noDark, setNoDark] = useState(false);
  const darkPath = !noDark && path.includes("/500/") ? path.replace("/500/", "/500-dark/") : null;
  return (
    <>
      <CdnImage path={path} size={size} onFail={() => onFail?.()} className={darkPath ? "logo-light" : ""} />
      {darkPath && <CdnImage path={darkPath} size={size} onFail={() => setNoDark(true)} className="logo-dark" />}
    </>
  );
}

function Initials({ name, size }: { name: string; size: number }) {
  const initials = name
    .replace(/[^\p{L}\p{N} ]/gu, "")
    .split(" ")
    .filter(Boolean)
    .slice(0, size >= 20 ? 2 : 1)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-surface-2 font-semibold text-ink-3"
      style={{ width: size, height: size, fontSize: Math.max(9, size * 0.38) }}
    >
      {initials}
    </span>
  );
}

function Crest({ id, name, size }: { id: string; name: string; size: number }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <Initials name={name} size={size} />;
  return <ThemedLogo path={`/i/teamlogos/soccer/500/${id}.png`} size={size} onFail={() => setFailed(true)} />;
}

/**
 * Club crest from ESPN's CDN, with an initials fallback when a club has no ESPN id or the
 * image fails to load. Crests belong to their clubs.
 */
export function TeamLogo({ id, name, size = 20 }: { id?: string | null; name: string; size?: number }) {
  // keyed by id: a row reused for another club must not inherit its failed state
  return id ? <Crest key={id} id={id} name={name} size={size} /> : <Initials name={name} size={size} />;
}
