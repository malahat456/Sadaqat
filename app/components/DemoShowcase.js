"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";

const DEMOS = [
  {
    label:      "Fake News Detection",
    labelColor: "text-amber-400 bg-amber-400/10 border-amber-400/25",
    badgeType:  "warning",
    claim:      "\"A new study found that drinking three cups of coffee a day extends lifespan by ten years.\"",
    verdict:    "MISLEADING",
    verdictColor: "text-amber-400 bg-amber-400/10 border-amber-400/30",
    verdictIcon:  "⚠",
    confidence: 82,
    time:       "1.8s",
    sources: [
      { icon: "▪", text: "Wikipedia · Coffee & health" },
      { icon: "▪", text: "Reuters · diet study coverage" },
      { icon: "▪", text: "Google News · 12 related articles" },
    ],
  },
  {
    label:      "Political Misinformation",
    labelColor: "text-rose-400 bg-rose-400/10 border-rose-400/25",
    badgeType:  "danger",
    claim:      "\"The Pakistani government has officially banned all major social media platforms indefinitely.\"",
    verdict:    "FAKE",
    verdictColor: "text-rose-400 bg-rose-400/10 border-rose-400/30",
    verdictIcon:  "✕",
    confidence: 91,
    time:       "2.1s",
    sources: [
      { icon: "▪", text: "Dawn · Pakistan social media" },
      { icon: "▪", text: "PTA official statement" },
      { icon: "▪", text: "Google News · 8 related articles" },
    ],
  },
  {
    label:      "Health Misinformation",
    labelColor: "text-rose-400 bg-rose-400/10 border-rose-400/25",
    badgeType:  "danger",
    claim:      "\"Scientists confirm COVID-19 vaccines contain 5G tracking microchips activated by smartphones.\"",
    verdict:    "FAKE",
    verdictColor: "text-rose-400 bg-rose-400/10 border-rose-400/30",
    verdictIcon:  "✕",
    confidence: 97,
    time:       "1.4s",
    sources: [
      { icon: "▪", text: "WHO · vaccine fact sheet" },
      { icon: "▪", text: "Reuters · fact check unit" },
      { icon: "▪", text: "Google News · 31 related articles" },
    ],
  },
  {
    label:      "Verified Real News",
    labelColor: "text-emerald-400 bg-emerald-400/10 border-emerald-400/25",
    badgeType:  "success",
    claim:      "\"Pakistan's IT exports reached a record $2.6 billion in FY2024, up 24% year-on-year.\"",
    verdict:    "REAL",
    verdictColor: "text-emerald-400 bg-emerald-400/10 border-emerald-400/30",
    verdictIcon:  "✓",
    confidence: 89,
    time:       "1.6s",
    sources: [
      { icon: "▪", text: "PSEB · official FY2024 report" },
      { icon: "▪", text: "Dawn Business · IT exports" },
      { icon: "▪", text: "Google News · 15 related articles" },
    ],
  },
];

export default function DemoShowcase() {
  const [active,   setActive]   = useState(0);
  const [animKey,  setAnimKey]  = useState(0);
  const [paused,   setPaused]   = useState(false);

  const goTo = useCallback((idx) => {
    setActive(idx);
    setAnimKey((k) => k + 1);
  }, []);

  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => {
      setActive((i) => {
        const next = (i + 1) % DEMOS.length;
        setAnimKey((k) => k + 1);
        return next;
      });
    }, 4000);
    return () => clearInterval(id);
  }, [paused]);

  const demo = DEMOS[active];

  return (
    <div
      className="w-full max-w-md mx-auto lg:mx-0 lg:ml-auto"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Card */}
      <div
        key={animKey}
        className="demo-enter demo-card glass rounded-2xl border border-[color:var(--glass-border)] p-6"
      >
        {/* Header row */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full demo-pulse animate-pulse shrink-0" />
            <span className="text-[10px] font-bold tracking-widest uppercase text-[color:var(--glass-muted)]">
              Live Verification
            </span>
          </div>
          <span className="text-[10px] font-bold tracking-widest uppercase text-[color:var(--glass-muted)]">
            Demo
          </span>
        </div>

        {/* Label badge */}
        <div className="mb-4">
          <span className={`demo-badge demo-badge-${demo.badgeType} inline-flex text-[10px] font-bold border rounded-full px-2.5 py-0.5 uppercase tracking-wide ${demo.labelColor}`}>
            {demo.label}
          </span>
        </div>

        {/* Claim */}
        <div className="mb-4">
          <p className="text-[10px] font-bold tracking-widest uppercase text-[color:var(--glass-muted)] mb-1.5">
            Claim
          </p>
          <p className="claim-editorial text-[color:var(--glass-text)] line-clamp-3">
            {demo.claim}
          </p>
        </div>

        {/* Scan bar */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-1.5">
            <p className="text-[10px] font-semibold demo-accent-muted uppercase tracking-widest">
              Analyzing
            </p>
            <p className="text-[10px] text-[color:var(--glass-muted)]">{demo.confidence}%</p>
          </div>
          <div className="h-1 rounded-full demo-scan-track overflow-hidden">
            <div
              key={`scan-${animKey}`}
              className="h-full rounded-full demo-scan-fill"
              style={{
                "--scan-target": `${demo.confidence}%`,
                animation: "scanFill 1.4s cubic-bezier(0.4,0,0.2,1) 0.2s both",
              }}
            />
          </div>
        </div>

        {/* Verdict */}
        <div className="flex items-center justify-between mb-4">
          <span className={`demo-badge demo-badge-${demo.badgeType} inline-flex items-center gap-1.5 text-xs font-bold border rounded-lg px-3 py-1.5 ${demo.verdictColor}`}>
            <span>{demo.verdictIcon}</span>
            {demo.verdict}
          </span>
          <span className="text-sm font-bold text-[color:var(--glass-text)]">
            confidence{" "}
            <span className="demo-accent">{demo.confidence}%</span>
          </span>
        </div>

        {/* Sources */}
        <div className="mb-5">
          <p className="text-[10px] font-bold tracking-widest uppercase text-[color:var(--glass-muted)] mb-2">
            Sources Cross-Checked
          </p>
          <div className="space-y-1.5">
            {demo.sources.map((s) => (
              <div key={s.text} className="flex items-center gap-2 text-xs text-[color:var(--glass-muted)]">
                <span className="shrink-0">{s.icon}</span>
                <span>{s.text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-4 border-t border-[color:var(--glass-border)]">
          <div className="flex items-center gap-1.5 text-xs text-[color:var(--glass-muted)]">
            <span>⏱</span>
            <span>Verified in {demo.time}</span>
          </div>
          <Link
            href="/upload/content/text"
            className="text-xs font-bold demo-accent demo-accent-link transition flex items-center gap-1"
          >
            Try it ↗
          </Link>
        </div>
      </div>

      {/* Tab dots */}
      <div className="flex items-center justify-center gap-2 mt-4">
        {DEMOS.map((_, i) => (
          <button
            key={i}
            onClick={() => goTo(i)}
            aria-label={`Demo ${i + 1}`}
            className={`rounded-full transition-all duration-300 ${
              i === active
                ? "w-6 h-2 demo-tab-active"
                : "w-2 h-2 demo-tab-inactive"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
