"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

export type DropdownOption = { value: string; label: string; icon?: ReactNode };

const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

/**
 * The site's own select menu (a native one cannot be styled or show logos). It behaves
 * like one: arrows, Home / End, Enter, Escape and typing the start of an option all work,
 * and focus stays on the button while the list is open.
 */
export function Dropdown({
  label,
  options,
  value,
  onChange,
  className = "",
}: {
  /** Accessible name, e.g. "Country". */
  label: string;
  options: DropdownOption[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
}) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [alignRight, setAlignRight] = useState(false);
  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  // keep the highlighted option in view
  useEffect(() => {
    if (open) list.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const show = () => {
    // open towards the left when the menu would leave the screen on the right
    const box = root.current?.getBoundingClientRect();
    setAlignRight(!!box && box.left + 288 > window.innerWidth);
    setActive(selectedIndex);
    setOpen(true);
  };

  const pick = (index: number) => {
    const option = options[index];
    if (option) onChange(option.value);
    setOpen(false);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Tab") return setOpen(false);
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        show();
      }
      return;
    }
    const last = options.length - 1;
    const move: Record<string, number> = {
      ArrowDown: Math.min(last, active + 1),
      ArrowUp: Math.max(0, active - 1),
      Home: 0,
      End: last,
    };
    if (e.key in move) {
      e.preventDefault();
      setActive(move[e.key]);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      pick(active);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    } else if (e.key.length === 1) {
      const now = e.timeStamp;
      const text = (now - typed.current.at < 700 ? typed.current.text : "") + fold(e.key);
      typed.current = { text, at: now };
      // match the start of any word: options often read "Country · Competition"
      const found = options.findIndex((o) => ` ${fold(o.label)}`.includes(` ${text}`));
      if (found >= 0) setActive(found);
    }
  };

  return (
    <div ref={root} className={`relative ${className}`}>
      <button
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        className={`control flex w-full min-w-0 items-center gap-2 text-left ${open ? "!border-rule" : ""}`}
      >
        {selected?.icon}
        <span className="flex-1 truncate">{selected?.label}</span>
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" className={`shrink-0 text-ink-3 ${open ? "rotate-180" : ""}`}>
          <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>
      {open && (
        <ul
          ref={list}
          id={`${id}-list`}
          role="listbox"
          aria-label={label}
          className={`pop-in absolute z-40 mt-1 max-h-80 w-max min-w-full max-w-[min(20rem,calc(100vw-2rem))] overflow-y-auto overscroll-contain rounded border border-rule bg-surface py-1 shadow-lg ${
            alignRight ? "right-0" : "left-0"
          }`}
        >
          {options.map((o, i) => (
            <li
              key={o.value}
              id={`${id}-${i}`}
              role="option"
              aria-selected={o.value === value}
              onPointerMove={() => setActive(i)}
              // keep the focus on the button
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => pick(i)}
              className={`flex h-9 items-center gap-2 px-3 text-sm ${i === active ? "bg-surface-2" : ""} ${
                o.value === value ? "font-semibold" : ""
              }`}
            >
              {o.icon}
              <span className="flex-1 truncate">{o.label}</span>
              {o.value === value && (
                <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" className="ml-2 shrink-0">
                  <path d="M2.5 6.2 5 8.6l4.5-5" fill="none" stroke="currentColor" strokeWidth="1.8" />
                </svg>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
