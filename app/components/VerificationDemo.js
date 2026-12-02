"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

const DEMOS = [
  {
    claim: 'Scientists confirm COVID-19 vaccines contain 5G tracking microchips activated by smartphones.',
    verdict: "FAKE",
    verdictIcon: "✕",
    confidence: 97,
    color: "#ef4444",
    colorAlpha: "rgba(239,68,68,0.12)",
    sources: ["WHO · vaccine fact sheet", "Reuters · fact check unit", "Nature · peer-reviewed"],
    time: "1.4s",
  },
  {
    claim: "Pakistan's IT exports reached a record $2.6 billion in FY2024, up 24% year-on-year.",
    verdict: "REAL",
    verdictIcon: "✓",
    confidence: 89,
    color: "#22c55e",
    colorAlpha: "rgba(34,197,94,0.12)",
    sources: ["PSEB · official FY2024 report", "Dawn Business · IT exports", "PTA annual report"],
    time: "1.6s",
  },
  {
    claim: 'A new study found drinking three cups of coffee a day extends lifespan by ten years.',
    verdict: "MISLEADING",
    verdictIcon: "⚠",
    confidence: 82,
    color: "#f59e0b",
    colorAlpha: "rgba(245,158,11,0.12)",
    sources: ["Nature · Longevity research", "Harvard Health review", "WebMD fact-check"],
    time: "1.8s",
  },
];

const PIPELINE = [
  { label: "Content Received", icon: "📄" },
  { label: "AI Scanning",      icon: "🔍" },
  { label: "Cross-checking",   icon: "🌐" },
  { label: "Verdict Ready",    icon: "✅" },
];

export default function VerificationDemo() {
  const [demoIdx,       setDemoIdx]       = useState(0);
  const [phase,         setPhase]         = useState(0); // 0=typing 1=scanning 2=result
  const [typeCount,     setTypeCount]     = useState(0);
  const [pipeStep,      setPipeStep]      = useState(0);
  const [confidence,    setConfidence]    = useState(0);
  const [srcVisible,    setSrcVisible]    = useState([]);

  const demo = DEMOS[demoIdx];

  // Reset on demo change
  useEffect(() => {
    setPhase(0); setTypeCount(0); setPipeStep(0);
    setConfidence(0); setSrcVisible([]);
  }, [demoIdx]);

  // Typewriter
  useEffect(() => {
    if (phase !== 0) return;
    if (typeCount < demo.claim.length) {
      const t = setTimeout(() => setTypeCount(n => n + 1), 26);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setPhase(1), 500);
    return () => clearTimeout(t);
  }, [phase, typeCount, demo.claim]);

  // Pipeline steps lighting up
  useEffect(() => {
    if (phase !== 1) return;
    if (pipeStep < PIPELINE.length - 1) {
      const t = setTimeout(() => setPipeStep(s => s + 1), 520);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setPhase(2), 350);
    return () => clearTimeout(t);
  }, [phase, pipeStep]);

  // Confidence count-up + source reveal
  useEffect(() => {
    if (phase !== 2) return;
    if (confidence < demo.confidence) {
      const t = setTimeout(() => setConfidence(c => Math.min(c + 2, demo.confidence)), 14);
      return () => clearTimeout(t);
    }
    demo.sources.forEach((_, i) =>
      setTimeout(() => setSrcVisible(prev => prev.includes(i) ? prev : [...prev, i]), i * 180 + 80)
    );
  }, [phase, confidence, demo.confidence, demo.sources]);

  // Cycle to next
  useEffect(() => {
    if (phase !== 2 || confidence < demo.confidence) return;
    const t = setTimeout(() => setDemoIdx(i => (i + 1) % DEMOS.length), 3200);
    return () => clearTimeout(t);
  }, [phase, confidence, demo.confidence]);

  return (
    <div className="vdemo-card glass rounded-3xl border border-[color:var(--glass-border)] p-6 sm:p-8 w-full max-w-2xl mx-auto">

      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse shrink-0" />
          <span className="text-[10px] font-bold tracking-widest uppercase text-[color:var(--glass-muted)]">
            Live Verification Demo
          </span>
        </div>
        <div className="flex gap-1.5 items-center">
          {DEMOS.map((_, i) => (
            <span
              key={i}
              onClick={() => setDemoIdx(i)}
              className={`rounded-full cursor-pointer transition-all duration-300 ${
                i === demoIdx ? "w-5 h-1.5 bg-blue-400" : "w-1.5 h-1.5 bg-white/20 hover:bg-white/40"
              }`}
            />
          ))}
        </div>
      </div>

      {/* Input area */}
      <div className="rounded-xl border border-[color:var(--field-border)] bg-[color:var(--field-bg)] p-4 mb-5 min-h-[76px]">
        <p className="text-[10px] font-bold tracking-widest uppercase text-[color:var(--glass-muted)] mb-1.5">
          Claim to verify
        </p>
        <p className="claim-editorial text-[color:var(--glass-text)]">
          &ldquo;{demo.claim.slice(0, typeCount)}
          {phase === 0 && <span className="vdemo-cursor">|</span>}
          {phase > 0 && demo.claim.slice(typeCount)}&rdquo;
        </p>
      </div>

      {/* Pipeline */}
      <div className="flex items-start gap-0 mb-5">
        {PIPELINE.map((s, i) => (
          <div key={s.label} className="flex items-center flex-1 min-w-0">
            <div className="flex flex-col items-center flex-1">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm mb-1 border-2 transition-all duration-500 ${
                i <= pipeStep && phase >= 1
                  ? "border-blue-400 bg-blue-400/20 shadow-[0_0_12px_rgba(59,130,246,0.5)]"
                  : "border-white/10 bg-white/5"
              }`}>
                {s.icon}
              </div>
              <span className={`text-[9px] font-semibold text-center leading-tight px-0.5 transition-colors duration-300 ${
                i <= pipeStep && phase >= 1 ? "text-blue-300" : "text-[color:var(--glass-muted)]"
              }`}>
                {s.label}
              </span>
            </div>
            {i < PIPELINE.length - 1 && (
              <div className={`h-px w-full mb-4 transition-all duration-500 ${
                i < pipeStep && phase >= 1 ? "bg-blue-400/70" : "bg-white/10"
              }`} />
            )}
          </div>
        ))}
      </div>

      {/* Scanning bars — phase 1 */}
      {phase === 1 && (
        <div className="space-y-2 mb-2">
          {[55, 75, 40, 85, 60].map((w, i) => (
            <div key={i} className="h-1.5 rounded-full bg-white/6 overflow-hidden">
              <div
                className="h-full rounded-full vdemo-scan-bar"
                style={{ "--scan-w": `${w}%`, animationDelay: `${i * 0.12}s` }}
              />
            </div>
          ))}
          <p className="text-[10px] text-blue-300/70 text-center pt-1 animate-pulse tracking-widest uppercase">
            Analyzing content…
          </p>
        </div>
      )}

      {/* Result — phase 2 */}
      {phase === 2 && (
        <div className="vdemo-result-enter">
          <div className="flex items-center justify-between mb-3">
            <span
              className="inline-flex items-center gap-1.5 text-sm font-bold border rounded-xl px-4 py-1.5"
              style={{ color: demo.color, borderColor: demo.color + "55", backgroundColor: demo.colorAlpha }}
            >
              {demo.verdictIcon} {demo.verdict}
            </span>
            <div className="text-right">
              <span className="text-xs text-[color:var(--glass-muted)]">confidence </span>
              <span className="text-sm font-bold" style={{ color: demo.color }}>{confidence}%</span>
            </div>
          </div>

          {/* Confidence bar */}
          <div className="h-1.5 rounded-full bg-white/8 overflow-hidden mb-4">
            <div
              className="h-full rounded-full transition-all duration-75"
              style={{
                width: `${confidence}%`,
                background: `linear-gradient(to right, ${demo.color}88, ${demo.color})`,
              }}
            />
          </div>

          {/* Sources */}
          <div>
            <p className="text-[10px] font-bold tracking-widest uppercase text-[color:var(--glass-muted)] mb-2">
              Sources Cross-Checked
            </p>
            {demo.sources.map((src, i) => (
              <div
                key={src}
                className="flex items-center gap-2 text-xs text-[color:var(--glass-muted)] mb-1.5 transition-all duration-300"
                style={{
                  opacity: srcVisible.includes(i) ? 1 : 0,
                  transform: srcVisible.includes(i) ? "translateX(0)" : "translateX(-10px)",
                }}
              >
                <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: demo.color }} />
                {src}
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between mt-4 pt-3 border-t border-[color:var(--glass-border)]">
            <span className="text-xs text-[color:var(--glass-muted)]">⏱ Verified in {demo.time}</span>
            <Link href="/upload/content/text" className="text-xs font-bold demo-accent demo-accent-link transition">
              Try it ↗
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
