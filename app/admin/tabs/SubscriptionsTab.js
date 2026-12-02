"use client";

import { useEffect, useState } from "react";
import { m } from "../../components/MotionProvider";
import {
  CreditCardIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  EyeIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";

const STATUS_CFG = {
  pending:  { label: "Pending",  cls: "bg-amber-500/10 text-amber-400 border-amber-500/20" },
  approved: { label: "Approved", cls: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" },
  rejected: { label: "Rejected", cls: "bg-rose-500/10 text-rose-400 border-rose-500/20" },
};
const PLAN_CFG = {
  standard: { label: "Standard", cls: "bg-cyan-500/10 text-cyan-400 border-cyan-500/20" },
  premium:  { label: "Premium",  cls: "bg-[#E53935]/10 text-[#E53935] border-[#E53935]/20" },
};

function fmt(date) {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("en-PK", { day: "2-digit", month: "short", year: "numeric" });
}

export default function SubscriptionsTab() {
  const [subs, setSubs]               = useState([]);
  const [statusCounts, setStatusCounts] = useState({ pending: 0, approved: 0, rejected: 0 });
  const [total, setTotal]             = useState(0);
  const [loading, setLoading]         = useState(true);
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterPlan, setFilterPlan]   = useState("all");
  const [sort, setSort]               = useState("newest");
  const [page, setPage]               = useState(1);

  // Proof modal
  const [proofSub, setProofSub]       = useState(null);
  // Action modal
  const [actionSub, setActionSub]     = useState(null);
  const [actionType, setActionType]   = useState("");
  const [actionNote, setActionNote]   = useState("");
  const [submitting, setSubmitting]   = useState(false);
  const [actionError, setActionError] = useState("");

  const fetchSubs = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ status: filterStatus, plan: filterPlan, sort, page });
      const res  = await fetch(`/api/admin/subscriptions?${params}`);
      const data = await res.json();
      if (res.ok) {
        setSubs(data.subscriptions || []);
        setTotal(data.total || 0);
        setStatusCounts(data.statusCounts || {});
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchSubs(); }, [filterStatus, filterPlan, sort, page]);

  const openAction = (sub, type) => {
    setActionSub(sub);
    setActionType(type);
    setActionNote("");
    setActionError("");
  };

  const submitAction = async () => {
    if (actionType === "reject" && !actionNote.trim()) {
      setActionError("Please provide a rejection reason.");
      return;
    }
    setSubmitting(true);
    setActionError("");
    try {
      const res = await fetch(`/api/admin/subscriptions/${actionSub._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: actionType, note: actionNote }),
      });
      const data = await res.json();
      if (!res.ok) { setActionError(data.error || "Action failed"); return; }
      setActionSub(null);
      fetchSubs();
    } catch { setActionError("Network error. Try again."); }
    finally { setSubmitting(false); }
  };

  return (
    <m.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mt-6 space-y-5">

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[color:var(--glass-text)]">Subscription Requests</h2>
          <p className="text-xs text-[color:var(--glass-muted)] mt-0.5">Review payment proofs and manage user plans</p>
        </div>
        <button
          onClick={fetchSubs}
          className="self-start sm:self-auto px-4 py-2 rounded-xl nav-accent-bg hover:opacity-90 text-white text-xs font-semibold transition"
        >
          Refresh
        </button>
      </div>

      {/* ── Stat pills ── */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Pending",  count: statusCounts.pending  || 0, icon: ClockIcon,        color: "from-amber-500 to-orange-500"  },
          { label: "Approved", count: statusCounts.approved || 0, icon: CheckCircleIcon,  color: "from-emerald-500 to-teal-500"  },
          { label: "Rejected", count: statusCounts.rejected || 0, icon: XCircleIcon,      color: "from-rose-500 to-red-600"      },
        ].map((s) => (
          <div key={s.label} className="glass rounded-xl p-4 border border-[color:var(--glass-border)] flex items-center gap-3">
            <div className={`bg-gradient-to-br ${s.color} w-9 h-9 rounded-lg flex items-center justify-center shrink-0`}>
              <s.icon className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="text-[10px] text-[color:var(--glass-muted)] font-medium">{s.label}</p>
              <p className="text-xl font-bold text-[color:var(--glass-text)]">{s.count}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Filters ── */}
      <div className="glass rounded-xl border border-[color:var(--glass-border)] p-4 flex flex-wrap gap-3">
        <select
          value={filterStatus}
          onChange={(e) => { setFilterStatus(e.target.value); setPage(1); }}
          className="text-sm border border-[color:var(--field-border)] rounded-lg px-3 py-1.5 bg-[color:var(--field-bg)] text-[color:var(--glass-text)] focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
        >
          <option value="all">All Status</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
        <select
          value={filterPlan}
          onChange={(e) => { setFilterPlan(e.target.value); setPage(1); }}
          className="text-sm border border-[color:var(--field-border)] rounded-lg px-3 py-1.5 bg-[color:var(--field-bg)] text-[color:var(--glass-text)] focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
        >
          <option value="all">All Plans</option>
          <option value="standard">Standard</option>
          <option value="premium">Premium</option>
        </select>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="text-sm border border-[color:var(--field-border)] rounded-lg px-3 py-1.5 bg-[color:var(--field-bg)] text-[color:var(--glass-text)] focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
        <span className="ml-auto text-xs text-[color:var(--glass-muted)] self-center">{total} total</span>
      </div>

      {/* ── Table ── */}
      <div className="glass rounded-xl border border-[color:var(--glass-border)] overflow-hidden">
        {loading ? (
          <p className="text-center text-[color:var(--glass-muted)] py-12 text-sm">Loading…</p>
        ) : subs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <CreditCardIcon className="w-10 h-10 text-[color:var(--glass-muted)] opacity-40" />
            <p className="text-sm text-[color:var(--glass-muted)]">No subscriptions found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-sm">
              <thead>
                <tr className="border-b border-[color:var(--glass-border)] bg-white/5">
                  {["User", "Plan", "Amount", "Submitted", "Status", "Actions"].map((h) => (
                    <th key={h} className="text-left py-3 px-4 text-xs font-bold text-[color:var(--glass-muted)] uppercase tracking-wide">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {subs.map((sub, idx) => {
                  const sc = STATUS_CFG[sub.status] || STATUS_CFG.pending;
                  const pc = PLAN_CFG[sub.plan]     || PLAN_CFG.standard;
                  return (
                    <m.tr
                      key={sub._id}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.04 }}
                      className="border-b border-[color:var(--glass-border)] hover:bg-white/4 transition"
                    >
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[color:var(--glass-text)] text-sm">{sub.username}</p>
                        <p className="text-[11px] text-[color:var(--glass-muted)] truncate max-w-[160px]">{sub.email}</p>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${pc.cls}`}>{pc.label}</span>
                      </td>
                      <td className="py-3 px-4 font-semibold text-[color:var(--glass-text)]">
                        PKR {sub.amount?.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-[color:var(--glass-muted)] text-xs">{fmt(sub.submittedAt)}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${sc.cls}`}>{sc.label}</span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            onClick={() => setProofSub(sub)}
                            className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-[color:var(--glass-border)] text-[color:var(--glass-text)] hover:bg-white/10 transition"
                          >
                            <EyeIcon className="w-3.5 h-3.5" /> Proof
                          </button>
                          {sub.status === "pending" && (
                            <>
                              <button
                                onClick={() => openAction(sub, "approve")}
                                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20 transition"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => openAction(sub, "reject")}
                                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-rose-500/10 border border-rose-500/20 text-rose-400 hover:bg-rose-500/20 transition"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {sub.status === "rejected" && sub.rejectionNote && (
                            <span className="text-[10px] text-[color:var(--glass-muted)] italic max-w-[120px] truncate" title={sub.rejectionNote}>
                              Note: {sub.rejectionNote}
                            </span>
                          )}
                        </div>
                      </td>
                    </m.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Proof modal ── */}
      {proofSub && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setProofSub(null)} />
          <div className="relative glass rounded-2xl border border-[color:var(--glass-border)] shadow-2xl p-5 max-w-lg w-full z-10">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-[color:var(--glass-text)]">Payment Proof — {proofSub.username}</h3>
              <button onClick={() => setProofSub(null)} className="rounded-xl p-1.5 hover:bg-white/10 text-[color:var(--glass-muted)] transition">
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>
            <div className="rounded-xl overflow-hidden border border-[color:var(--glass-border)] bg-black/20">
              <img
                src={`/api/admin/subscriptions/proof/${proofSub._id}`}
                alt="Payment proof"
                className="w-full object-contain max-h-[60vh]"
              />
            </div>
            <div className="mt-3 flex items-center gap-3 text-xs text-[color:var(--glass-muted)]">
              <span>Plan: <strong className="text-[color:var(--glass-text)]">{PLAN_CFG[proofSub.plan]?.label}</strong></span>
              <span>·</span>
              <span>Amount: <strong className="text-[color:var(--glass-text)]">PKR {proofSub.amount?.toLocaleString()}</strong></span>
              <span>·</span>
              <span>Submitted: {fmt(proofSub.submittedAt)}</span>
            </div>
            {proofSub.status === "pending" && (
              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => { setProofSub(null); openAction(proofSub, "approve"); }}
                  className="flex-1 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm font-semibold hover:bg-emerald-500/20 transition"
                >
                  Approve
                </button>
                <button
                  onClick={() => { setProofSub(null); openAction(proofSub, "reject"); }}
                  className="flex-1 py-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm font-semibold hover:bg-rose-500/20 transition"
                >
                  Reject
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Action modal ── */}
      {actionSub && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => !submitting && setActionSub(null)} />
          <div className="relative glass rounded-2xl border border-[color:var(--glass-border)] shadow-2xl p-6 max-w-sm w-full z-10">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-4 ${actionType === "approve" ? "bg-emerald-500/10" : "bg-rose-500/10"}`}>
              {actionType === "approve"
                ? <CheckCircleIcon className="w-6 h-6 text-emerald-400" />
                : <XCircleIcon    className="w-6 h-6 text-rose-400" />
              }
            </div>
            <h3 className="text-center font-bold text-[color:var(--glass-text)] mb-1">
              {actionType === "approve" ? "Approve Subscription" : "Reject Subscription"}
            </h3>
            <p className="text-center text-xs text-[color:var(--glass-muted)] mb-5">
              {actionType === "approve"
                ? `${actionSub.username} will get ${PLAN_CFG[actionSub.plan]?.label} access for 30 days.`
                : `${actionSub.username}'s request will be declined.`
              }
            </p>

            {actionType === "reject" && (
              <div className="mb-4">
                <label className="text-xs font-semibold text-[color:var(--glass-text)] mb-1.5 block">
                  Rejection reason <span className="text-rose-400">*</span>
                </label>
                <textarea
                  value={actionNote}
                  onChange={(e) => setActionNote(e.target.value)}
                  rows={3}
                  placeholder="e.g. Payment amount is incorrect, unclear screenshot…"
                  className="w-full rounded-xl border border-[color:var(--field-border)] bg-[color:var(--field-bg)] text-[color:var(--glass-text)] text-sm p-3 focus:outline-none focus:ring-2 focus:ring-rose-500 resize-none"
                />
              </div>
            )}

            {actionError && (
              <p className="text-xs text-rose-400 text-center mb-3">{actionError}</p>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => !submitting && setActionSub(null)}
                className="flex-1 py-2.5 rounded-xl border border-[color:var(--glass-border)] text-sm font-semibold text-[color:var(--glass-text)] hover:bg-white/10 transition"
              >
                Cancel
              </button>
              <button
                onClick={submitAction}
                disabled={submitting}
                className={`flex-1 py-2.5 rounded-xl text-sm font-semibold text-white transition disabled:opacity-50 ${
                  actionType === "approve"
                    ? "bg-emerald-500 hover:bg-emerald-400"
                    : "bg-rose-500 hover:bg-rose-400"
                }`}
              >
                {submitting ? "Processing…" : actionType === "approve" ? "Approve" : "Reject"}
              </button>
            </div>
          </div>
        </div>
      )}

    </m.div>
  );
}
