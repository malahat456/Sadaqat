"use client";

import { useState } from "react";
import MotionProvider, { m } from "../components/MotionProvider";
import { useSession } from "../components/SessionProvider";
import {
  CheckCircleIcon,
  ChatBubbleBottomCenterTextIcon,
  SparklesIcon,
} from "@heroicons/react/24/outline";

const CATEGORIES = [
  { value: "text",    label: "Text Verification" },
  { value: "image",   label: "Image Verification" },
  { value: "video",   label: "Video Verification" },
  { value: "chatbot", label: "AI Chatbot" },
  { value: "general", label: "General App" },
];

function StarPicker({ value, onChange }) {
  const [hovered, setHovered] = useState(0);
  const labels = ["", "Poor", "Fair", "Good", "Great", "Excellent"];
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex gap-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onMouseEnter={() => setHovered(n)}
            onMouseLeave={() => setHovered(0)}
            onClick={() => onChange(n)}
            className="text-4xl transition-all duration-100 hover:scale-110 focus:outline-none leading-none"
          >
            <span className={(hovered || value) >= n ? "text-amber-400 drop-shadow-sm" : "text-[color:var(--glass-muted)] opacity-25"}>
              ★
            </span>
          </button>
        ))}
      </div>
      <p className={`text-sm font-bold transition-all ${(hovered || value) ? "text-amber-400" : "text-[color:var(--glass-muted)] opacity-0"}`}>
        {labels[hovered || value] || "—"}
      </p>
    </div>
  );
}

export default function FeedbackPage() {
  const { user } = useSession();
  const [rating,    setRating]    = useState(0);
  const [category,  setCategory]  = useState("general");
  const [comment,   setComment]   = useState("");
  const [loading,   setLoading]   = useState(false);
  const [done,      setDone]      = useState(false);
  const [error,     setError]     = useState("");

  const handleSubmit = async () => {
    if (!rating) { setError("Please select a star rating."); return; }
    setError(""); setLoading(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating,
          comment,
          verificationType: category,
          resultLabel:      "UNCERTAIN",
          confidence:       0,
        }),
      });
      if (res.ok) { setDone(true); }
      else { const d = await res.json(); setError(d.error || "Failed to submit. Please try again."); }
    } catch { setError("Network error. Please try again."); }
    finally { setLoading(false); }
  };

  return (
    <MotionProvider>
      <div className="p-4 sm:p-6 max-w-2xl mx-auto w-full">

        {/* Header */}
        <m.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 flex items-center gap-3"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#E53935] to-rose-500 flex items-center justify-center shadow-lg shadow-[#E53935]/25">
            <ChatBubbleBottomCenterTextIcon className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[color:var(--glass-text)]">
              Share Feedback
            </h1>
            <p className="text-sm text-[color:var(--glass-muted)] mt-0.5">
              Help us improve Sadaqat — your input matters.
            </p>
          </div>
        </m.div>

        {done ? (
          <m.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 120 }}
            className="glass rounded-3xl border border-emerald-500/30 bg-emerald-500/5 p-10 flex flex-col items-center text-center gap-4"
          >
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 flex items-center justify-center">
              <CheckCircleIcon className="w-8 h-8 text-emerald-400" />
            </div>
            <h2 className="text-xl font-extrabold text-[color:var(--glass-text)]">Thank you, {user?.username}!</h2>
            <p className="text-sm text-[color:var(--glass-muted)] max-w-xs leading-relaxed">
              Your feedback has been recorded. We read every submission and use it to make Sadaqat better.
            </p>
            <button
              onClick={() => { setDone(false); setRating(0); setComment(""); setCategory("general"); }}
              className="mt-2 px-6 py-2.5 rounded-xl border border-[color:var(--glass-border)] text-sm font-semibold text-[color:var(--glass-text)] hover:bg-white/10 transition"
            >
              Submit another
            </button>
          </m.div>
        ) : (
          <m.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="space-y-5"
          >

            {/* Rating card */}
            <div className="glass rounded-2xl border border-[color:var(--glass-border)] p-6 text-center">
              <p className="text-sm font-bold text-[color:var(--glass-text)] mb-5">
                How would you rate your overall experience?
              </p>
              <StarPicker value={rating} onChange={setRating} />
            </div>

            {/* Category + comment */}
            <div className="glass rounded-2xl border border-[color:var(--glass-border)] p-6 space-y-5">

              <div>
                <p className="text-[10px] font-bold text-[color:var(--glass-muted)] mb-2.5 uppercase tracking-widest">
                  What are you rating?
                </p>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => setCategory(c.value)}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition ${
                        category === c.value
                          ? "nav-accent-bg border-[#E53935] text-white shadow-md shadow-[#E53935]/20"
                          : "border-[color:var(--field-border)] bg-[color:var(--field-bg)] text-[color:var(--glass-text)] hover:bg-white/10"
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-[color:var(--glass-muted)] mb-2 uppercase tracking-widest block">
                  Comments <span className="normal-case font-normal">(optional)</span>
                </label>
                <textarea
                  rows={4}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  maxLength={1000}
                  placeholder="Tell us what you liked, what could be better, or anything else on your mind…"
                  className="w-full rounded-xl border border-[color:var(--field-border)] bg-[color:var(--field-bg)] text-[color:var(--glass-text)] text-sm p-3 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 resize-none placeholder:text-[color:var(--glass-muted)]"
                />
                <p className="text-[10px] text-[color:var(--glass-muted)] mt-1 text-right">{comment.length} / 1000</p>
              </div>

            </div>

            {error && (
              <m.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-sm text-rose-400 text-center"
              >
                {error}
              </m.p>
            )}

            <button
              onClick={handleSubmit}
              disabled={loading || !rating}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-[#E53935] to-rose-500 hover:opacity-90 text-white font-bold text-sm shadow-lg shadow-[#E53935]/25 transition-all duration-300 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {loading ? "Submitting…" : "Submit Feedback"}
            </button>

            {/* Pro tip */}
            <div className="glass rounded-2xl border border-[color:var(--glass-border)] p-4 flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#E53935] to-rose-500 flex items-center justify-center shrink-0">
                <SparklesIcon className="w-4 h-4 text-white" />
              </div>
              <p className="text-xs text-[color:var(--glass-muted)] leading-relaxed">
                You can also leave feedback directly on the verification result screen after each check —
                it automatically attaches the result for richer context.
              </p>
            </div>

          </m.div>
        )}
      </div>
    </MotionProvider>
  );
}
