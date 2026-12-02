"use client";

import { m } from "../../components/MotionProvider";
import { CheckCircleIcon, XCircleIcon, ClockIcon } from "@heroicons/react/24/outline";

export default function ModerationTab({
  fetchVerifications,
  loadingVerifications,
  verifications,
  handleVerificationStatusChange,
}) {
  const pending = verifications.filter((v) => v.status === "pending");

  return (
    <m.div
      id="moderation-section"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-6"
    >
      <div className="glass rounded-xl border border-[color:var(--glass-border)] p-5 sm:p-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-lg font-bold text-[color:var(--glass-text)]">Content Moderation</h2>
            <p className="text-xs text-[color:var(--glass-muted)] mt-0.5">{pending.length} item{pending.length !== 1 ? "s" : ""} awaiting review</p>
          </div>
          <button
            onClick={fetchVerifications}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg nav-accent-bg hover:opacity-90 text-white transition"
          >
            Refresh
          </button>
        </div>

        {loadingVerifications ? (
          <p className="text-[color:var(--glass-muted)] text-center py-10">Loading…</p>
        ) : pending.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 gap-3">
            <CheckCircleIcon className="w-12 h-12 text-emerald-500 opacity-60" />
            <p className="text-[color:var(--glass-muted)] text-sm font-medium">All caught up — nothing to moderate</p>
          </div>
        ) : (
          <div className="space-y-3">
            {pending.map((v, idx) => (
              <m.div
                key={v._id || idx}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.07 }}
                className="rounded-xl border border-[color:var(--glass-border)] bg-white/5 p-4 hover:bg-white/8 transition"
              >
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-500/15 text-blue-400 border border-blue-500/20 text-xs font-bold capitalize">
                      {v.type || "unknown"}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-[color:var(--glass-muted)]">
                      <ClockIcon className="w-3.5 h-3.5" />
                      {v.createdAt ? new Date(v.createdAt).toLocaleString() : "N/A"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[color:var(--glass-muted)]">by</span>
                    <span className="text-xs font-semibold text-[color:var(--glass-text)] truncate max-w-[160px]">{v.userEmail || "Unknown"}</span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/20 text-[10px] font-bold uppercase tracking-wide">Pending</span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    onClick={() => handleVerificationStatusChange(v._id, "approved")}
                    className="flex-1 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                  >
                    <CheckCircleIcon className="w-4 h-4" /> Approve
                  </button>
                  <button
                    onClick={() => handleVerificationStatusChange(v._id, "rejected")}
                    className="flex-1 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                  >
                    <XCircleIcon className="w-4 h-4" /> Reject
                  </button>
                  <button
                    onClick={() => handleVerificationStatusChange(v._id, "completed")}
                    className="flex-1 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition"
                  >
                    Mark Complete
                  </button>
                </div>
              </m.div>
            ))}
          </div>
        )}
      </div>
    </m.div>
  );
}
