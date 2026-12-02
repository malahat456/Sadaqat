"use client";

import { useState, useRef, useEffect, useCallback } from "react";

const DOMAINS = ["gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "icloud.com", "live.com"];

export default function EmailInput({ value, onChange, className, labelClassName, label = "Email", id, ...props }) {
  const [suggestions, setSuggestions] = useState([]);
  const [activeIdx, setActiveIdx]     = useState(-1);
  const [open, setOpen]               = useState(false);
  const containerRef                  = useRef(null);
  const inputRef                      = useRef(null);

  // Compute suggestions whenever value changes
  useEffect(() => {
    const atIdx = value.indexOf("@");
    if (atIdx === -1) { setSuggestions([]); setOpen(false); return; }

    const prefix = value.slice(0, atIdx + 1);     // everything up to and incl. @
    const typed  = value.slice(atIdx + 1).toLowerCase(); // what's after @

    const filtered = DOMAINS
      .filter((d) => d.startsWith(typed))
      .map((d) => prefix + d);

    setSuggestions(filtered);
    setOpen(filtered.length > 0);
    setActiveIdx(-1);
  }, [value]);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const pick = useCallback((suggestion) => {
    onChange({ target: { value: suggestion } });
    setOpen(false);
    inputRef.current?.focus();
  }, [onChange]);

  const handleKeyDown = (e) => {
    if (!open || suggestions.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => Math.min(i + 1, suggestions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => Math.max(i - 1, -1));
    } else if (e.key === "Enter" || e.key === "Tab") {
      if (activeIdx >= 0) {
        e.preventDefault();
        pick(suggestions[activeIdx]);
      }
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  const inputClass = className ||
    "peer w-full p-4 pt-6 rounded-lg border border-[color:var(--field-border)] bg-[color:var(--field-bg)] focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition duration-300 placeholder-transparent text-[color:var(--glass-text)]";

  const lblClass = labelClassName ||
    "absolute left-3 top-2 text-[color:var(--glass-muted)] text-sm transition-all peer-placeholder-shown:top-4 peer-placeholder-shown:text-base peer-placeholder-shown:text-[color:var(--glass-muted)] peer-focus:top-2 peer-focus:text-sm peer-focus:text-cyan-400";

  return (
    <div ref={containerRef} className="relative">
      <input
        ref={inputRef}
        id={id}
        type="email"
        placeholder={label}
        value={value}
        onChange={onChange}
        onKeyDown={handleKeyDown}
        autoComplete="off"
        className={inputClass}
        {...props}
      />
      <label htmlFor={id} className={lblClass}>
        {label}
      </label>

      {open && (
        <ul
          role="listbox"
          className="absolute left-0 right-0 top-full mt-1 z-50 glass rounded-xl border border-[color:var(--glass-border)] shadow-xl overflow-hidden"
        >
          {suggestions.map((s, idx) => {
            const atIdx  = s.indexOf("@");
            const local  = s.slice(0, atIdx + 1);
            const domain = s.slice(atIdx + 1);
            return (
              <li
                key={s}
                role="option"
                aria-selected={idx === activeIdx}
                onMouseDown={(e) => { e.preventDefault(); pick(s); }}
                onMouseEnter={() => setActiveIdx(idx)}
                className={`flex items-center gap-1.5 px-4 py-2.5 cursor-pointer text-sm transition-colors ${
                  idx === activeIdx
                    ? "bg-cyan-500/20 text-cyan-400"
                    : "text-[color:var(--glass-text)] hover:bg-cyan-500/10 hover:text-cyan-400"
                }`}
              >
                <span className="text-[color:var(--glass-muted)]">{local}</span>
                <span className="font-semibold">{domain}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
