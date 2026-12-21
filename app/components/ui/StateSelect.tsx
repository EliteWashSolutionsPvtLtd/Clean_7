"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

export const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka",
  "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram",
  "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
  "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
  // Union territories
  "Andaman and Nicobar Islands", "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Jammu and Kashmir",
  "Ladakh", "Lakshadweep", "Puducherry",
];

/** Searchable State dropdown: click to open, type to filter, arrows/Enter to pick. */
export default function StateSelect({
  id,
  value,
  onChange,
  className,
}: {
  id: string;
  value: string;
  onChange: (state: string) => void;
  className?: string;
}) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const options = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q
      ? INDIAN_STATES.filter((s) => s.toLowerCase().includes(q))
      : INDIAN_STATES;
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close();
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  function close() {
    setOpen(false);
    setQuery("");
  }

  function pick(s: string) {
    onChange(s);
    close();
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, options.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && open) {
      e.preventDefault();
      if (options[active]) pick(options[active]);
    } else if (e.key === "Escape" && open) {
      e.stopPropagation(); // don't close the surrounding modal
      close();
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <input
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        autoComplete="off"
        required
        placeholder="Select state"
        // while open, show what the user is typing; otherwise the chosen state
        value={open ? query : value}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onKeyDown={onKeyDown}
        className={`${className ?? ""} pr-10`}
      />
      <ChevronDown
        size={16}
        aria-hidden
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 opacity-60"
      />
      {open && (
        <ul
          id={listId}
          role="listbox"
          className="absolute left-0 right-0 z-50 mt-1 max-h-56 overflow-y-auto rounded-xl border border-[var(--line)] bg-[var(--card)] py-1 text-[14px] text-[var(--ink)] shadow-lg"
        >
          {options.length === 0 ? (
            <li className="px-3 py-2 opacity-60">No matching state</li>
          ) : (
            options.map((s, i) => (
              <li
                key={s}
                role="option"
                aria-selected={s === value}
                onMouseDown={(e) => {
                  e.preventDefault();
                  pick(s);
                }}
                onMouseEnter={() => setActive(i)}
                className={`cursor-pointer px-3 py-2 ${
                  i === active ? "bg-[var(--ink)]/10" : ""
                } ${s === value ? "font-semibold" : ""}`}
              >
                {s}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}

/** Map a provider's state spelling ("Jammu & Kashmir", "Orissa"…) to our list. */
export function normalizeState(raw: string): string {
  const n = raw.toLowerCase().replace(/&/g, "and").replace(/\s+/g, " ").trim();
  const alias: Record<string, string> = {
    orissa: "Odisha",
    uttaranchal: "Uttarakhand",
    "nct of delhi": "Delhi",
    "andaman and nicobar": "Andaman and Nicobar Islands",
    "dadra and nagar haveli": "Dadra and Nagar Haveli and Daman and Diu",
    "daman and diu": "Dadra and Nagar Haveli and Daman and Diu",
    pondicherry: "Puducherry",
  };
  return (
    INDIAN_STATES.find((s) => s.toLowerCase() === n) || alias[n] || raw.trim()
  );
}