import type { ReactNode } from "react";

/** A page's title and what the page is for. */
export function PageTitle({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <section className="py-8 sm:py-10">
      <h1 className="display text-4xl text-balance sm:text-6xl">{title}</h1>
      {children && <p className="mt-3 max-w-2xl text-pretty text-ink-2">{children}</p>}
    </section>
  );
}

/** A section: an ink rule, a heading, an optional line of explanation. */
export function Block({
  title,
  intro,
  aside,
  className = "",
  children,
}: {
  title: ReactNode;
  intro?: ReactNode;
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`block-rule min-w-0 ${className}`}>
      <div className="mb-4">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h2 className="display text-2xl">{title}</h2>
          {aside}
        </div>
        {intro && <p className="mt-1 max-w-2xl text-sm text-ink-2">{intro}</p>}
      </div>
      {children}
    </section>
  );
}

/** A labelled number. Rows of them are separated by hairlines, not boxed. */
export function Figure({
  label,
  value,
  detail,
  size = "lg",
}: {
  label: ReactNode;
  value: ReactNode;
  detail?: ReactNode;
  size?: "md" | "lg";
}) {
  return (
    <div className="min-w-0 border-l border-line pl-3 sm:pl-4">
      <dt className="text-xs leading-4 text-ink-2">{label}</dt>
      <dd className={`figure mt-2 ${size === "lg" ? "text-4xl sm:text-5xl" : "text-2xl"}`}>{value}</dd>
      {detail && <dd className="tnum mt-2 text-xs leading-4 text-ink-3">{detail}</dd>}
    </div>
  );
}

/** Text tabs for a small set of choices. Use only from client components. */
export function Tabs<V extends string | number>({
  options,
  value,
  onChange,
  label,
  className = "",
}: {
  options: { id: V; label: ReactNode }[];
  value: V | null;
  onChange: (v: V) => void;
  label: string;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={`tabs ${className}`}>
      {options.map((o) => (
        <button key={String(o.id)} type="button" aria-pressed={o.id === value} onClick={() => onChange(o.id)} className="tab">
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Previous / next under a long table. Use only from client components. */
export function Pager({
  page,
  pages,
  onPage,
  previous,
  next,
}: {
  page: number;
  pages: number;
  onPage: (page: number) => void;
  previous: ReactNode;
  next: ReactNode;
}) {
  if (pages <= 1) return null;
  return (
    <div className="mt-4 flex items-center justify-end gap-3 text-sm">
      <button type="button" disabled={page === 0} onClick={() => onPage(page - 1)} className="control">
        {previous}
      </button>
      <span className="tnum text-ink-2">
        {page + 1} / {pages}
      </span>
      <button type="button" disabled={page >= pages - 1} onClick={() => onPage(page + 1)} className="control">
        {next}
      </button>
    </div>
  );
}
