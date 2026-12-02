"use client";

import { useEffect, useState } from "react";
import { m } from "../../components/MotionProvider";
import { ChatBubbleLeftRightIcon } from "@heroicons/react/24/outline";

function Stars({ rating, size = "sm" }) {
  const s = size === "lg" ? "text-xl" : "text-sm";
  return (
    <span className={s}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={n <= rating ? "text-amber-400" : "text-[color:var(--glass-muted)] opacity-30"}>★</span>
      ))}
    </span>
  );
}

const TYPE_CFG = {
  text:  { label: "Text",  cls: "bg-cyan-500/10 text-cyan-400 border-cyan-500/20" },
  image: { label: "Image", cls: "bg-sky-500/10 text-sky-400 border-sky-500/20" },
  video: { label: "Video", cls: "bg-pink-500/10 text-pink-400 border-pink-500/20" },
};
const LABEL_CFG = {
  REAL:       { cls: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" },
  FAKE:       { cls: "bg-rose-500/10 text-rose-400 border-rose-500/20" },
  MISLEADING: { cls: "bg-amber-500/10 text-amber-400 border-amber-500/20" },
  UNCERTAIN:  { cls: "bg-gray-500/10 text-gray-400 border-gray-500/20" },
};

function fmt(date) {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("en-PK", { day: "2-digit", month: "short", year: "numeric" });
}

export default function FeedbackTab() {
  const [feedbacks, setFeedbacks] = useState([]);
  const [avgRating, setAvgRating] = useState("0.0");
  const [total, setTotal]         = useState(0);
  const [loading, setLoading]     = useState(true);
  const [filterRating, setFilterRating] = useState("all");
  const [filterType, setFilterType]     = useState("all");
  const [sort, setSort]                 = useState("newest");
  const [page, setPage]                 = useState(1);
  const pages = Math.ceil(total / 20);

  const fetchFeedback = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ rating: filterRating, type: filterType, sort, page });
      const res  = await fetch(`/api/admin/feedback?${params}`);
      const data = await res.json();
      if (res.ok) {
        setFeedbacks(data.feedbacks || []);
        setTotal(data.total || 0);
        setAvgRating(data.avgRating || "0.0");
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchFeedback(); }, [filterRating, filterType, sort, page]);

  return (
    <m.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mt-6 space-y-5">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[color:var(--glass-text)]">User Feedback</h2>
          <p className="text-xs text-[color:var(--glass-muted)] mt-0.5">Ratings and comments from verified users</p>
        </div>
        <button
          onClick={fetchFeedback}
          className="self-start sm:self-auto px-4 py-2 rounded-xl nav-accent-bg hover:opacity-90 text-white text-xs font-semibold transition"
        >
          Refresh
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="glass rounded-xl border border-[color:var(--glass-border)] p-4 col-span-2 sm:col-span-1 flex items-center gap-4">
          <div>
            <p className="text-[10px] text-[color:var(--glass-muted)] font-medium uppercase tracking-wide">Average Rating</p>
            <p className="text-3xl font-extrabold text-[color:var(--glass-text)] mt-0.5">{avgRating}</p>
            <Stars rating={Math.round(parseFloat(avgRating))} size="lg" />
          </div>
        </div>
        <div className="glass rounded-xl border border-[color:var(--glass-border)] p-4 flex items-center gap-3">
          <div className="bg-gradient-to-br from-[#E53935] to-rose-500 w-9 h-9 rounded-lg flex items-center justify-center shrink-0">
            <ChatBubbleLeftRightIcon className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="text-[10px] text-[color:var(--glass-muted)] font-medium">Total Reviews</p>
            <p className="text-xl font-bold text-[color:var(--glass-text)]">{total}</p>
          </div>
        </div>
        {[5, 4, 3, 2, 1].slice(0, 1).map((r) => (
          <div key={r} className="glass rounded-xl border border-[color:var(--glass-border)] p-4 flex items-center gap-3">
            <Stars rating={r} />
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="glass rounded-xl border border-[color:var(--glass-border)] p-4 flex flex-wrap gap-3 items-center">
        {/* Rating filter: star buttons */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => { setFilterRating("all"); setPage(1); }}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${filterRating === "all" ? "nav-accent-bg border-transparent text-white" : "border-[color:var(--glass-border)] text-[color:var(--glass-muted)] hover:bg-white/10"}`}
          >
            All
          </button>
          {[5, 4, 3, 2, 1].map((r) => (
            <button
              key={r}
              onClick={() => { setFilterRating(String(r)); setPage(1); }}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${filterRating === String(r) ? "bg-amber-500/20 border-amber-500/40 text-amber-400" : "border-[color:var(--glass-border)] text-[color:var(--glass-muted)] hover:bg-white/10"}`}
            >
              {r}★
            </button>
          ))}
        </div>

        <select
          value={filterType}
          onChange={(e) => { setFilterType(e.target.value); setPage(1); }}
          className="text-sm border border-[color:var(--field-border)] rounded-lg px-3 py-1.5 bg-[color:var(--field-bg)] text-[color:var(--glass-text)] focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
        >
          <option value="all">All Types</option>
          <option value="text">Text</option>
          <option value="image">Image</option>
          <option value="video">Video</option>
        </select>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="text-sm border border-[color:var(--field-border)] rounded-lg px-3 py-1.5 bg-[color:var(--field-bg)] text-[color:var(--glass-text)] focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
        >
          <option value="newest">Newest first</option>
          <option value="rating_high">Rating: High → Low</option>
          <option value="rating_low">Rating: Low → High</option>
        </select>

        <span className="ml-auto text-xs text-[color:var(--glass-muted)]">{total} reviews</span>
      </div>

      {/* Feedback cards */}
      {loading ? (
        <p className="text-center text-[color:var(--glass-muted)] py-10 text-sm">Loading…</p>
      ) : feedbacks.length === 0 ? (
        <div className="glass rounded-xl border border-[color:var(--glass-border)] flex flex-col items-center justify-center py-16 gap-3">
          <ChatBubbleLeftRightIcon className="w-10 h-10 text-[color:var(--glass-muted)] opacity-40" />
          <p className="text-sm text-[color:var(--glass-muted)]">No feedback found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {feedbacks.map((fb, idx) => {
            const tc = TYPE_CFG[fb.verificationType]  || TYPE_CFG.text;
            const lc = LABEL_CFG[fb.resultLabel]      || LABEL_CFG.UNCERTAIN;
            return (
              <m.div
                key={fb._id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                className="glass rounded-xl border border-[color:var(--glass-border)] p-4 flex flex-col gap-3"
              >
                {/* Top row */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#E53935] to-rose-500 flex items-center justify-center text-white font-bold text-sm shrink-0">
                      {fb.username?.[0]?.toUpperCase() || "U"}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[color:var(--glass-text)] leading-tight">{fb.username}</p>
                      <p className="text-[10px] text-[color:var(--glass-muted)]">{fb.email}</p>
                    </div>
                  </div>
                  <Stars rating={fb.rating} />
                </div>

                {/* Comment */}
                <p className={`text-sm leading-relaxed ${fb.comment ? "text-[color:var(--glass-text)]" : "text-[color:var(--glass-muted)] italic"}`}>
                  {fb.comment || "No comment provided."}
                </p>

                {/* Meta row */}
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[color:var(--glass-border)]">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${tc.cls}`}>{tc.label}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${lc.cls}`}>{fb.resultLabel}</span>
                  <span className="text-[10px] text-[color:var(--glass-muted)]">{fb.confidence}% confidence</span>
                  <span className="ml-auto text-[10px] text-[color:var(--glass-muted)]">{fmt(fb.createdAt)}</span>
                </div>
              </m.div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {pages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[color:var(--glass-border)] text-[color:var(--glass-text)] hover:bg-white/10 disabled:opacity-40 transition"
          >
            ← Prev
          </button>
          <span className="text-xs text-[color:var(--glass-muted)]">Page {page} of {pages}</span>
          <button
            onClick={() => setPage((p) => Math.min(pages, p + 1))}
            disabled={page === pages}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[color:var(--glass-border)] text-[color:var(--glass-text)] hover:bg-white/10 disabled:opacity-40 transition"
          >
            Next →
          </button>
        </div>
      )}

    </m.div>
  );
}
