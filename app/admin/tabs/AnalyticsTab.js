"use client";

import { m } from "../../components/MotionProvider";
import {
  PhotoIcon,
  VideoCameraIcon,
  DocumentTextIcon,
} from "@heroicons/react/24/outline";

export default function AnalyticsTab({
  fetchVerifications,
  loadingVerifications,
  verificationStats,
  verifications,
}) {
  return (
    <m.div
      id="analytics-section"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-6 space-y-6"
    >
      {/* Stats + By Type */}
      <div className="glass rounded-xl border border-[color:var(--glass-border)] p-5 sm:p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-[color:var(--glass-text)]">Verification Analytics</h2>
          <button
            onClick={fetchVerifications}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg nav-accent-bg hover:opacity-90 text-white transition"
          >
            Refresh
          </button>
        </div>

        {loadingVerifications ? (
          <p className="text-[color:var(--glass-muted)] text-center py-10">Loading…</p>
        ) : (
          <>
            {/* Summary stat pills */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
              {[
                { label: "Total",     value: verificationStats?.total     || 0, color: "from-blue-500 to-cyan-500"     },
                { label: "Pending",   value: verificationStats?.pending   || 0, color: "from-amber-500 to-orange-500"   },
                { label: "Completed", value: verificationStats?.completed || 0, color: "from-emerald-500 to-teal-500"   },
                { label: "Failed",    value: verificationStats?.failed    || 0, color: "from-rose-500 to-red-600"       },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className={`bg-gradient-to-br ${stat.color} rounded-xl p-4 text-white shadow-md`}
                >
                  <p className="text-xs font-semibold opacity-80">{stat.label}</p>
                  <p className="text-3xl font-bold mt-1">{stat.value}</p>
                </div>
              ))}
            </div>

            {/* By Type */}
            {verificationStats?.byType && (
              <div>
                <h3 className="text-sm font-bold text-[color:var(--glass-text)] mb-3">By Content Type</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { type: "Image", value: verificationStats.byType.image, icon: PhotoIcon,         color: "text-blue-400",   bg: "bg-blue-500/10 border-blue-500/20"   },
                    { type: "Video", value: verificationStats.byType.video, icon: VideoCameraIcon,   color: "text-rose-400",   bg: "bg-rose-500/10 border-rose-500/20"     },
                    { type: "Text",  value: verificationStats.byType.text,  icon: DocumentTextIcon,  color: "text-emerald-400",bg: "bg-emerald-500/10 border-emerald-500/20"},
                  ].map((item) => (
                    <div key={item.type} className={`flex items-center gap-4 rounded-xl border p-4 ${item.bg}`}>
                      <item.icon className={`w-8 h-8 shrink-0 ${item.color}`} />
                      <div>
                        <p className="text-xs font-semibold text-[color:var(--glass-muted)]">{item.type}</p>
                        <p className={`text-2xl font-bold ${item.color}`}>{item.value}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Recent Verifications table */}
      <div className="glass rounded-xl border border-[color:var(--glass-border)] p-5 sm:p-6">
        <h3 className="text-base font-bold text-[color:var(--glass-text)] mb-4">Recent Verifications</h3>

        {loadingVerifications ? (
          <p className="text-[color:var(--glass-muted)] text-center py-8">Loading…</p>
        ) : verifications.length === 0 ? (
          <p className="text-[color:var(--glass-muted)] text-center py-8">No verifications found</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-sm">
              <thead>
                <tr className="border-b border-[color:var(--glass-border)]">
                  {["Type", "Status", "User", "Date"].map((h) => (
                    <th key={h} className="text-left py-2 px-3 text-xs font-bold text-[color:var(--glass-muted)] uppercase tracking-wide">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {verifications.slice(0, 10).map((v, idx) => (
                  <tr key={v._id || idx} className="border-b border-[color:var(--glass-border)] hover:bg-white/5 transition">
                    <td className="py-2.5 px-3 text-[color:var(--glass-text)] capitalize">{v.type || "N/A"}</td>
                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                        v.status === "completed" ? "bg-emerald-500/15 text-emerald-400"
                        : v.status === "pending"   ? "bg-amber-500/15 text-amber-400"
                        : "bg-rose-500/15 text-rose-400"
                      }`}>
                        {v.status || "pending"}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-[color:var(--glass-muted)] truncate max-w-[160px]">{v.userEmail || "N/A"}</td>
                    <td className="py-2.5 px-3 text-[color:var(--glass-muted)]">
                      {v.createdAt ? new Date(v.createdAt).toLocaleDateString() : "N/A"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </m.div>
  );
}
