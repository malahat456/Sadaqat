"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import MotionProvider, { m } from "../components/MotionProvider";
import {
  CheckCircle2, XCircle, AlertTriangle, HelpCircle,
  ExternalLink, MessageSquare, Send, ChevronDown, ChevronUp,
  ArrowLeft, Sparkles,
} from "lucide-react";
import { useSession } from "../components/SessionProvider";
import { consumeVerificationPending } from "../lib/verificationBridge";

/* ─── Constants ─────────────────────────────────────────────── */

const LOADING_STAGES = ["Checking sources…", "Analyzing claims…", "Cross-referencing data…"];

const LABEL_CONFIG = {
  REAL:       { gradient: "linear-gradient(135deg,#10b981,#059669)", ring: "bg-emerald-500/10 border-emerald-500/30", score: "text-emerald-400", bullet: "text-emerald-400", Icon: CheckCircle2 },
  FAKE:       { gradient: "linear-gradient(135deg,#f43f5e,#dc2626)", ring: "bg-rose-500/10 border-rose-500/30",       score: "text-rose-400",    bullet: "text-rose-400",    Icon: XCircle        },
  MISLEADING: { gradient: "linear-gradient(135deg,#f59e0b,#d97706)", ring: "bg-amber-500/10 border-amber-500/30",     score: "text-amber-400",   bullet: "text-amber-400",   Icon: AlertTriangle  },
  UNCERTAIN:  { gradient: "linear-gradient(135deg,#6b7280,#4b5563)", ring: "bg-gray-500/10 border-gray-500/30",       score: "text-gray-400",    bullet: "text-gray-400",    Icon: HelpCircle     },
};

const LABEL_COLOR = {
  REAL: "text-emerald-400 bg-emerald-500/15 border-emerald-500/30",
  FAKE: "text-rose-400 bg-rose-500/15 border-rose-500/30",
  MISLEADING: "text-amber-400 bg-amber-500/15 border-amber-500/30",
  UNCERTAIN: "text-gray-400 bg-gray-500/15 border-gray-500/30",
};

const RING_PALETTE = {
  REAL:       { stroke: "#10b981", glow: "rgba(16,185,129,0.45)",  text: "#10b981" },
  FAKE:       { stroke: "#f43f5e", glow: "rgba(244,63,94,0.45)",   text: "#f43f5e" },
  MISLEADING: { stroke: "#f59e0b", glow: "rgba(245,158,11,0.45)",  text: "#f59e0b" },
  UNCERTAIN:  { stroke: "#6b7280", glow: "rgba(107,114,128,0.35)", text: "#6b7280" },
};

const DEFAULT_ANALYSIS = [
  "The content has been analyzed by our ML model.",
  "Results are based on patterns learned from verified news datasets.",
  "For deeper insights, chat with VerifyBot below.",
];

/* ─── Sub-components ─────────────────────────────────────────── */

function StarRating({ value, onChange }) {
  const [hovered, setHovered] = useState(0);
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button"
          onMouseEnter={() => setHovered(n)} onMouseLeave={() => setHovered(0)}
          onClick={() => onChange(n)}
          className="text-2xl transition-transform hover:scale-110 focus:outline-none leading-none"
        >
          <span className={(hovered || value) >= n ? "text-amber-400" : "text-[color:var(--glass-muted)] opacity-30"}>★</span>
        </button>
      ))}
    </div>
  );
}

function InlineChat({ verificationResult }) {
  const initMsg = `Explainer mode — result is **${verificationResult?.label ?? "UNKNOWN"}** at ${verificationResult?.confidence ?? "?"}%.\n\nAsk me anything about this verification.`;
  const [messages, setMessages] = useState([{ role: "bot", text: initMsg }]);
  const [input, setInput]       = useState("");
  const [sending, setSending]   = useState(false);
  const [chatId, setChatId]     = useState(null);
  const bottomRef               = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const send = useCallback(async () => {
    if (!input.trim() || sending) return;
    const text = input.trim();
    setInput("");
    setMessages((p) => [...p, { role: "user", text }]);
    setSending(true);
    try {
      const res  = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, verification: verificationResult || undefined, chatId }),
      });
      const data = await res.json().catch(() => ({}));
      if (data.chatId) setChatId(data.chatId);
      setMessages((p) => [...p, { role: "bot", text: data.reply || "I couldn't process that." }]);
    } catch {
      setMessages((p) => [...p, { role: "bot", text: "Connection error. Please try again." }]);
    }
    setSending(false);
  }, [input, sending, chatId, verificationResult]);

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-3 py-2.5 text-xs leading-relaxed shadow-sm ${
              msg.role === "user"
                ? "bg-gradient-to-r from-[#E53935] to-rose-500 text-white"
                : "bg-[color:var(--field-bg)] border border-[color:var(--field-border)] text-[color:var(--glass-text)]"
            }`}>
              {msg.text}
            </div>
          </div>
        ))}
        {sending && (
          <div className="flex justify-start">
            <div className="bg-[color:var(--field-bg)] border border-[color:var(--field-border)] rounded-2xl px-4 py-2.5">
              <span className="text-[color:var(--glass-muted)] text-xs animate-pulse">Thinking…</span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="p-3 border-t border-[color:var(--glass-border)] flex gap-2 flex-shrink-0">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && send()}
          placeholder="Ask about this result…"
          className="flex-1 rounded-xl border border-[color:var(--field-border)] bg-[color:var(--field-bg)] text-[color:var(--glass-text)] text-xs px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 placeholder:text-[color:var(--glass-muted)]"
        />
        <button
          onClick={send}
          disabled={sending || !input.trim()}
          className="rounded-xl bg-gradient-to-r from-[#E53935] to-rose-500 px-3 py-2 text-white disabled:opacity-40 transition hover:opacity-90"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

/* ─── Main page ──────────────────────────────────────────────── */

export default function VerificationResult() {
  const router     = useRouter();
  const { user }   = useSession();

  const [result,       setResult]       = useState(null);
  const [isLoading,    setIsLoading]    = useState(false);
  const [loadingStage, setLoadingStage] = useState(0);
  const [loadError,    setLoadError]    = useState(null);

  // Right panel: "sources" | "chat"
  const [rightView,    setRightView]    = useState("sources");
  const [isDesktop,    setIsDesktop]    = useState(false);

  // Mobile-only source toggle
  const [showSources,  setShowSources]  = useState(false);

  // Recent verifications (right panel bottom)
  const [recentVerifs,  setRecentVerifs]  = useState([]);

  // Feedback
  const [fbRating,     setFbRating]     = useState(0);
  const [fbComment,    setFbComment]    = useState("");
  const [fbSubmitting, setFbSubmitting] = useState(false);
  const [fbDone,       setFbDone]       = useState(false);
  const [fbError,      setFbError]      = useState("");

  // Detect desktop
  useEffect(() => {
    const check = () => setIsDesktop(window.innerWidth >= 1024);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // Consume bridge promise or sessionStorage
  useEffect(() => {
    const pending = consumeVerificationPending();
    if (pending) {
      setIsLoading(true);
      pending.then(({ ok, data, error, status }) => {
        if (ok) setResult(data);
        else setLoadError({ error, status, data });
        setIsLoading(false);
      }).catch(() => {
        setLoadError({ error: "Could not connect to the verification service." });
        setIsLoading(false);
      });
    } else {
      const raw = sessionStorage.getItem("verificationResult");
      if (raw) { try { setResult(JSON.parse(raw)); } catch {} }
    }
  }, []);

  // Cycle loading stage
  useEffect(() => {
    if (!isLoading) return;
    const id = setInterval(() => setLoadingStage((s) => (s + 1) % LOADING_STAGES.length), 1800);
    return () => clearInterval(id);
  }, [isLoading]);

  // Fetch recent verifications for right panel
  useEffect(() => {
    if (!user) return;
    fetch("/api/user/verifications")
      .then((r) => r.ok ? r.json() : [])
      .then(setRecentVerifs)
      .catch(() => {});
  }, [user, result]);

  const submitFeedback = async () => {
    if (!fbRating) { setFbError("Please select a star rating."); return; }
    setFbError(""); setFbSubmitting(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating: fbRating, comment: fbComment,
          verificationType: result?.kind === "image" ? "image" : "text",
          resultLabel: result?.label || "UNCERTAIN",
          confidence: result?.confidence ?? 0,
        }),
      });
      if (res.ok) setFbDone(true);
      else { const d = await res.json(); setFbError(d.error || "Failed to submit."); }
    } catch { setFbError("Network error."); }
    finally { setFbSubmitting(false); }
  };

  const handleRecentClick = async (id) => {
    const res = await fetch(`/api/user/verifications?id=${id}`);
    if (res.ok) {
      const data = await res.json();
      sessionStorage.setItem("verificationResult", JSON.stringify(data));
      setResult(data);
      setRightView("sources");
      setFbDone(false); setFbRating(0); setFbComment("");
    }
  };

  /* ── Loading screen ── */
  if (isLoading) {
    return (
      <MotionProvider>
        <div className="flex flex-1 items-center justify-center min-h-[60vh] px-4 py-12">
          <m.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-sm glass rounded-2xl border border-[color:var(--glass-border)] shadow-2xl p-8 text-center"
          >
            <div className="relative w-20 h-20 mx-auto mb-6">
              <div className="absolute inset-0 rounded-full border-4 border-[color:var(--glass-border)]" />
              <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-blue-500 animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center text-2xl select-none">🔍</div>
            </div>
            <m.p key={loadingStage} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
              className="text-sm font-semibold text-[color:var(--glass-text)] mb-3"
            >
              {LOADING_STAGES[loadingStage]}
            </m.p>
            <div className="flex justify-center gap-2 mb-5">
              {LOADING_STAGES.map((_, i) => (
                <div key={i} className={`w-2 h-2 rounded-full transition-all duration-500 ${i === loadingStage ? "bg-blue-500 scale-125" : "bg-[color:var(--glass-border)]"}`} />
              ))}
            </div>
            <p className="text-xs text-[color:var(--glass-muted)]">AI is analyzing your content…</p>
          </m.div>
        </div>
      </MotionProvider>
    );
  }

  /* ── Error screen ── */
  if (loadError) {
    return (
      <MotionProvider>
        <div className="flex flex-1 items-center justify-center min-h-[60vh] px-4 py-12">
          <m.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-sm glass rounded-2xl border border-rose-500/30 shadow-2xl p-8 text-center"
          >
            <div className="text-4xl mb-4">⚠️</div>
            <h2 className="font-bold text-rose-400 text-base mb-2">{loadError.status === 429 ? "Limit Reached" : "Verification Failed"}</h2>
            <p className="text-sm text-[color:var(--glass-muted)] mb-6 leading-relaxed">{loadError.error}</p>
            <div className="flex flex-col gap-2">
              {loadError.status === 429 && loadError.data?.needSignup && (
                <a href="/signup" className="w-full inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-[#E53935] to-rose-500 px-4 py-2.5 text-sm font-bold text-white">
                  Create free account ↗
                </a>
              )}
              <button onClick={() => router.push("/upload/content")}
                className="w-full rounded-xl border border-[color:var(--glass-border)] px-4 py-2.5 text-sm font-semibold text-[color:var(--glass-text)] hover:bg-white/10 transition">
                ← Try again
              </button>
            </div>
          </m.div>
        </div>
      </MotionProvider>
    );
  }

  /* ── Derive display values ── */
  const isImage     = result?.kind === "image";
  const status      = result?.label       || "UNCERTAIN";
  const confidence  = result?.confidence  ?? 0;
  const analysis    = result?.analysis?.length ? result.analysis : DEFAULT_ANALYSIS;
  const entities    = result?.entities    || [];
  const sources     = result?.sources     || [];
  const factVerdict = result?.fact_verdict || "unverified";
  const imageDetail = result?.imageDetail || null;
  const cfg         = LABEL_CONFIG[status] || LABEL_CONFIG.UNCERTAIN;
  const { Icon }    = cfg;

  const chatPayload = {
    label: status, confidence,
    explanation: analysis,
    signals: isImage && imageDetail?.factor_scores ? imageDetail.factor_scores : {},
    sources, entities,
  };

  /* ── Shared feedback form ── */
  const FeedbackForm = () => (
    <div className="rounded-2xl border border-[color:var(--glass-border)] bg-[color:var(--glass-bg)] p-4">
      <p className="text-xs font-bold text-[color:var(--glass-text)] mb-1">Feedback</p>
      <p className="text-[10px] text-[color:var(--glass-muted)] mb-3">How accurate was this result?</p>
      {fbDone ? (
        <div className="flex items-center gap-2 py-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <p className="text-sm font-bold text-emerald-400">Thanks for your feedback!</p>
        </div>
      ) : (
        <>
          <div className="flex mb-3"><StarRating value={fbRating} onChange={setFbRating} /></div>
          <textarea value={fbComment} onChange={(e) => setFbComment(e.target.value)} rows={2}
            placeholder="Share your feedback (optional)"
            className="w-full rounded-xl border border-[color:var(--field-border)] bg-[color:var(--field-bg)] text-[color:var(--glass-text)] text-xs p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 resize-none placeholder:text-[color:var(--glass-muted)]"
          />
          {fbError && <p className="text-[11px] text-rose-400 mt-1 text-center">{fbError}</p>}
          <button onClick={submitFeedback} disabled={fbSubmitting}
            className="mt-3 w-full py-2 rounded-xl bg-gradient-to-r from-[#E53935] to-rose-500 text-white text-xs font-bold transition disabled:opacity-50">
            {fbSubmitting ? "Submitting…" : "Submit Feedback"}
          </button>
        </>
      )}
    </div>
  );

  return (
    <MotionProvider>
      <div className="flex flex-1 flex-col w-full min-h-0 overflow-x-hidden">
        <m.div
          initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="flex flex-1 w-full justify-center px-4 py-8"
        >
          {/* ── Two-column wrapper ── */}
          <div className="flex flex-col lg:flex-row gap-6 w-full max-w-5xl items-start">

            {/* ══════════════════════════════
                LEFT  — main result card
               ══════════════════════════════ */}
            <div className="w-full lg:max-w-[420px] flex-shrink-0">
              <div className="glass rounded-2xl sm:rounded-3xl border border-[color:var(--glass-border)] shadow-2xl p-5 sm:p-7">

                {/* Header */}
                <div className="flex items-center mb-5 relative">
                  <button onClick={() => router.push("/upload/content")}
                    className="text-[color:var(--glass-muted)] text-xs sm:text-sm hover:text-[color:var(--glass-text)] transition flex items-center gap-1">
                    <ArrowLeft className="w-3.5 h-3.5" /> Verify New
                  </button>
                  <h1 className="font-bold absolute left-1/2 -translate-x-1/2 text-base sm:text-lg text-[color:var(--glass-text)] whitespace-nowrap">
                    Verification Result
                  </h1>
                </div>

                {/* Fact-check verdict banners */}
                {!isImage && factVerdict === "contradicted" && (
                  <m.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
                    className="mb-4 flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2.5">
                    <XCircle className="w-4 h-4 text-rose-400 mt-0.5 shrink-0" />
                    <p className="text-xs text-rose-300 leading-relaxed">
                      <span className="font-bold">Fact check failed —</span> Recent Google News headlines contradict this claim.
                    </p>
                  </m.div>
                )}
                {!isImage && factVerdict === "supported" && (
                  <m.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
                    className="mb-4 flex items-start gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                    <p className="text-xs text-emerald-300 leading-relaxed">
                      <span className="font-bold">Fact check passed —</span> Recent Google News headlines support this claim.
                    </p>
                  </m.div>
                )}

                {/* Status badge + confidence ring */}
                <m.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.55, delay: 0.15, type: "spring", stiffness: 120 }}
                  className="text-center mb-6"
                >
                  <div className="inline-flex items-center gap-2 px-5 py-2 rounded-xl shadow-lg text-white font-bold text-lg"
                    style={{ background: cfg.gradient }}>
                    <Icon className="w-5 h-5" /> {status}
                  </div>
                  {/* SVG confidence ring */}
                  {(() => {
                    const palette = RING_PALETTE[status] || RING_PALETTE.UNCERTAIN;
                    const r = 52;
                    const circ = 2 * Math.PI * r;
                    const offset = circ * (1 - Math.min(100, confidence) / 100);
                    return (
                      <m.div initial={{ scale: 0 }} animate={{ scale: 1 }}
                        transition={{ delay: 0.35, type: "spring", stiffness: 100 }}
                        className="relative w-40 h-40 mx-auto mt-5"
                        style={{ filter: `drop-shadow(0 0 18px ${palette.glow})` }}
                      >
                        <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                          {/* Track */}
                          <circle cx="60" cy="60" r={r} fill="none"
                            stroke="rgba(255,255,255,0.07)" strokeWidth="9" />
                          {/* Progress arc */}
                          <m.circle
                            cx="60" cy="60" r={r} fill="none"
                            stroke={palette.stroke}
                            strokeWidth="9"
                            strokeLinecap="round"
                            strokeDasharray={circ}
                            initial={{ strokeDashoffset: circ }}
                            animate={{ strokeDashoffset: offset }}
                            transition={{ duration: 1.2, delay: 0.5, ease: "easeOut" }}
                          />
                        </svg>
                        {/* Center value */}
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                          <m.span
                            animate={{ scale: [1, 1.04, 1] }}
                            transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
                            className="text-3xl font-extrabold leading-none"
                            style={{ color: palette.text }}
                          >
                            {confidence}%
                          </m.span>
                        </div>
                      </m.div>
                    );
                  })()}
                  <p className="mt-3 text-xs text-[color:var(--glass-muted)]">
                    {isImage ? (status === "REAL" ? "Authenticity score (ensemble ML)" : "AI / manipulation signal") : "Confidence Level"}
                  </p>
                </m.div>

                {/* Image factor scores */}
                {isImage && imageDetail?.factor_scores && (
                  <m.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3, duration: 0.45 }} className="mb-5 space-y-3">
                    <h2 className="font-bold text-sm text-[color:var(--glass-text)]">Detection signals</h2>
                    <p className="text-[10px] text-[color:var(--glass-muted)] leading-relaxed">
                      Cyan bars: estimated <span className="text-cyan-400/90 font-semibold">AI-like</span> signal.
                      Green bar: <span className="text-emerald-400/90 font-semibold">natural camera</span> alignment.
                    </p>
                    {Object.entries(imageDetail.factor_scores).map(([key, block]) => {
                      const raw = typeof block?.score === "number" ? block.score : 0;
                      const isMeta = key === "metadata_analysis";
                      const pct = isMeta ? Math.round((1 - raw) * 100) : Math.round(raw * 100);
                      return (
                        <div key={key} className="rounded-xl bg-white/5 border border-[color:var(--glass-border)] p-3">
                          <div className="flex justify-between gap-2 mb-1">
                            <span className="text-xs font-semibold text-[color:var(--glass-text)]">{block?.label || key}</span>
                            <span className="text-xs text-cyan-400 font-mono">{pct}%</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                            <div className={`h-full rounded-full ${isMeta ? "bg-gradient-to-r from-emerald-500 to-teal-400" : "bg-gradient-to-r from-cyan-500 to-sky-400"}`}
                              style={{ width: `${Math.min(100, pct)}%` }} />
                          </div>
                          {block?.description && !isMeta && (
                            <p className="mt-1.5 text-[10px] text-[color:var(--glass-muted)] leading-relaxed">{block.description}</p>
                          )}
                        </div>
                      );
                    })}
                  </m.div>
                )}

                {/* Detected entities */}
                {entities.length > 0 && (
                  <m.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.35, duration: 0.4 }} className="mb-5">
                    <h2 className="font-bold text-sm text-[color:var(--glass-text)] mb-2">Detected Entities</h2>
                    <div className="flex flex-wrap gap-2">
                      {entities.map((ent, i) => (
                        <span key={i} className="px-2 py-0.5 rounded-lg text-xs font-semibold bg-white/10 border border-[color:var(--glass-border)] text-[color:var(--glass-text)]">
                          {ent.text}<span className="ml-1 text-[color:var(--glass-muted)] font-normal">{ent.type}</span>
                        </span>
                      ))}
                    </div>
                  </m.div>
                )}

                {/* Detailed analysis */}
                <m.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5, duration: 0.5 }}>
                  <h2 className="font-bold text-sm text-[color:var(--glass-text)] mb-3 text-center">Detailed Analysis</h2>
                  <ul className="space-y-2.5">
                    {analysis.map((item, idx) => (
                      <m.li key={idx} initial={{ x: -16, opacity: 0 }} animate={{ x: 0, opacity: 1 }}
                        transition={{ delay: 0.6 + idx * 0.12, duration: 0.4 }}
                        className="flex items-start gap-3 rounded-xl bg-white/5 border border-[color:var(--glass-border)] p-3">
                        <span className={`text-sm mt-0.5 shrink-0 ${cfg.bullet}`}>✔</span>
                        <span className="text-xs text-[color:var(--glass-muted)] leading-relaxed">{item}</span>
                      </m.li>
                    ))}
                  </ul>
                </m.div>

                {/* ── Mobile-only: sources toggle ── */}
                {sources.length > 0 && (
                  <div className="lg:hidden mt-5">
                    <button onClick={() => setShowSources((v) => !v)}
                      className="flex items-center justify-between w-full rounded-xl bg-white/5 border border-[color:var(--glass-border)] px-3 py-2.5 hover:bg-white/10 transition text-left">
                      <div className="flex items-center gap-2">
                        <span className="text-sm">📰</span>
                        <span className="text-sm font-bold text-[color:var(--glass-text)]">Show Sources / Links</span>
                        <span className="text-[10px] text-[color:var(--glass-muted)] bg-white/10 rounded-full px-1.5 py-0.5">{sources.length}</span>
                      </div>
                      {showSources ? <ChevronUp className="w-4 h-4 text-[color:var(--glass-muted)]" /> : <ChevronDown className="w-4 h-4 text-[color:var(--glass-muted)]" />}
                    </button>
                    {showSources && (
                      <div className="space-y-2 mt-2">
                        {sources.map((src, i) => (
                          <a key={i} href={src.link} target="_blank" rel="noopener noreferrer"
                            className="flex items-start justify-between gap-2 rounded-xl bg-white/5 border border-[color:var(--glass-border)] p-3 hover:bg-white/10 transition group">
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-[color:var(--glass-text)] leading-snug line-clamp-2 group-hover:text-cyan-400 transition">{src.title}</p>
                              <p className="text-[10px] text-[color:var(--glass-muted)] mt-0.5">{src.source}</p>
                            </div>
                            <ExternalLink className="w-3.5 h-3.5 text-[color:var(--glass-muted)] shrink-0 mt-0.5" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Chatbot CTA */}
                <m.div initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 1.0, duration: 0.45 }} className="mt-6">
                  <button
                    onClick={() => isDesktop ? setRightView("chat") : router.push("/chatbot")}
                    className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-[#E53935] to-rose-500 hover:from-red-500 hover:to-rose-400 text-white font-semibold py-3 rounded-xl transition-all duration-300 shadow-md hover:shadow-lg text-sm"
                  >
                    <MessageSquare className="w-4 h-4" />
                    {isDesktop && rightView === "chat" ? "Chatbot is Open →" : "Open AI Chatbot →"}
                  </button>
                </m.div>

                <p className="text-[10px] text-[color:var(--glass-muted)] mt-4 text-center">
                  {new Date().toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}
                </p>

                {/* ── Mobile-only: feedback ── */}
                {user && (
                  <div className="lg:hidden mt-5"><FeedbackForm /></div>
                )}
              </div>
            </div>

            {/* ══════════════════════════════
                RIGHT — utility panel (desktop)
               ══════════════════════════════ */}
            <div className="hidden lg:flex flex-col flex-1 min-w-0 gap-4 sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto">

              {rightView === "chat" ? (
                /* ── Chat view ── */
                <div className="glass rounded-2xl border border-[color:var(--glass-border)] shadow-xl flex flex-col" style={{ height: "calc(100vh - 8rem)" }}>
                  {/* Chat header */}
                  <div className="flex items-center justify-between px-4 py-3.5 border-b border-[color:var(--glass-border)] flex-shrink-0">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-rose-500/15 border border-rose-500/30 flex items-center justify-center">
                        <MessageSquare className="w-4 h-4 text-rose-400" />
                      </div>
                      <span className="text-sm font-bold text-[color:var(--glass-text)]">AI Chatbot</span>
                      <span className="text-[10px] text-emerald-400 font-semibold bg-emerald-500/10 border border-emerald-500/20 rounded-full px-2 py-0.5">Live</span>
                    </div>
                    <button onClick={() => setRightView("sources")}
                      className="flex items-center gap-1 text-xs text-[color:var(--glass-muted)] hover:text-[color:var(--glass-text)] transition rounded-lg px-2 py-1 hover:bg-white/10">
                      <ArrowLeft className="w-3.5 h-3.5" /> Back
                    </button>
                  </div>
                  <InlineChat verificationResult={chatPayload} />
                </div>

              ) : (
                /* ── Sources + Feedback + Recent view ── */
                <>
                  {/* Sources card */}
                  <div className="glass rounded-2xl border border-[color:var(--glass-border)] shadow-xl p-5">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <span className="text-base">📡</span>
                        <h2 className="text-sm font-bold text-[color:var(--glass-text)]">Sources / Links</h2>
                        {sources.length > 0 && (
                          <span className="text-[10px] text-[color:var(--glass-muted)] bg-white/10 border border-[color:var(--glass-border)] rounded-full px-2 py-0.5 font-semibold">
                            {sources.length}
                          </span>
                        )}
                      </div>
                    </div>

                    {sources.length === 0 ? (
                      <div className="flex flex-col items-center py-8 gap-2 text-center">
                        <div className="text-3xl opacity-40">📰</div>
                        <p className="text-xs text-[color:var(--glass-muted)]">No news sources found for this content.</p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {sources.map((src, i) => (
                          <a key={i} href={src.link} target="_blank" rel="noopener noreferrer"
                            className="flex items-start justify-between gap-3 rounded-xl bg-white/5 border border-[color:var(--glass-border)] p-3 hover:bg-white/10 transition group">
                            {/* Favicon */}
                            <div className="w-8 h-8 rounded-lg bg-white/10 border border-[color:var(--glass-border)] flex items-center justify-center shrink-0 overflow-hidden">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={`https://www.google.com/s2/favicons?domain=${src.source || src.link}&sz=32`}
                                alt=""
                                className="w-5 h-5 object-contain"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold text-[color:var(--glass-text)] line-clamp-2 group-hover:text-cyan-400 transition leading-snug">{src.title}</p>
                              <p className="text-[10px] text-[color:var(--glass-muted)] mt-0.5 truncate">{src.source}</p>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <span className="text-[10px] text-cyan-400 font-semibold hidden group-hover:block">Open</span>
                              <ExternalLink className="w-3.5 h-3.5 text-[color:var(--glass-muted)] group-hover:text-cyan-400 transition" />
                            </div>
                          </a>
                        ))}
                      </div>
                    )}

                    {/* AI Summary from analysis */}
                    {analysis.length > 0 && (
                      <div className="mt-4 pt-4 border-t border-[color:var(--glass-border)]">
                        <div className="flex items-center gap-2 mb-2">
                          <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                          <h3 className="text-xs font-bold text-[color:var(--glass-text)]">AI Summary</h3>
                        </div>
                        <p className="text-xs text-[color:var(--glass-muted)] leading-relaxed">
                          {analysis.slice(0, 2).join(" ")}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Feedback card (desktop) */}
                  {user && <FeedbackForm />}

                  {/* Recent Verifications */}
                  {recentVerifs.length > 1 && (
                    <div className="glass rounded-2xl border border-[color:var(--glass-border)] shadow-xl p-5">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-bold text-[color:var(--glass-text)]">Recent Verifications</h3>
                        <span className="text-[10px] text-[color:var(--glass-muted)]">Click to load</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {recentVerifs.slice(0, 4).map((v) => (
                          <button key={v._id} onClick={() => handleRecentClick(v._id)}
                            className="flex flex-col gap-1.5 rounded-xl bg-white/5 border border-[color:var(--glass-border)] p-3 text-left hover:bg-white/10 hover:border-cyan-500/30 transition group">
                            <p className="text-[11px] text-[color:var(--glass-text)] line-clamp-2 leading-snug group-hover:text-cyan-400 transition">
                              {v.kind === "image" ? "📷 Image" : (v.inputText || "").slice(0, 50)}
                            </p>
                            <div className="flex items-center justify-between mt-auto">
                              <span className={`text-[9px] font-black rounded px-1.5 py-0.5 border ${LABEL_COLOR[v.label] || LABEL_COLOR.UNCERTAIN}`}>
                                {v.label}
                              </span>
                              <span className="text-[10px] font-bold text-[color:var(--glass-muted)]">{v.confidence}%</span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

          </div>
        </m.div>
      </div>
    </MotionProvider>
  );
}
