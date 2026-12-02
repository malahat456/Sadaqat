"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "./SessionProvider";
import {
  HomeIcon,
  ArrowUpTrayIcon,
  DocumentCheckIcon,
  ChatBubbleLeftRightIcon,
  ChatBubbleBottomCenterTextIcon,
  Bars3Icon,
  XMarkIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  SparklesIcon,
  ClockIcon,
  ArrowTopRightOnSquareIcon,
  PhotoIcon,
} from "@heroicons/react/24/outline";

const NAV_ITEMS = [
  { href: "/upload",             label: "Dashboard",  icon: HomeIcon,                          section: "Overview"     },
  { href: "/upload/content",     label: "Verify",     icon: ArrowUpTrayIcon,                   section: "Verification" },
  { href: "/verificationResult", label: "Results",    icon: DocumentCheckIcon,                 section: "Verification" },
  { href: "/chatbot",            label: "AI Chatbot", icon: ChatBubbleLeftRightIcon,            section: "Tools"        },
  { href: "/feedback",           label: "Feedback",   icon: ChatBubbleBottomCenterTextIcon,     section: "Tools"        },
];

const LABEL_META = {
  REAL:       { color: "text-emerald-400", bg: "bg-emerald-500/15 border border-emerald-500/30", dot: "bg-emerald-400" },
  FAKE:       { color: "text-rose-400",    bg: "bg-rose-500/15 border border-rose-500/30",       dot: "bg-rose-400"    },
  MISLEADING: { color: "text-amber-400",   bg: "bg-amber-500/15 border border-amber-500/30",     dot: "bg-amber-400"   },
  UNCERTAIN:  { color: "text-gray-400",    bg: "bg-gray-500/15 border border-gray-500/30",       dot: "bg-gray-400"    },
};

function formatRelative(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1)  return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24)  return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
}

export default function UserDashboardLayout({ children }) {
  const { user } = useSession();
  const pathname = usePathname();
  const router   = useRouter();

  const [sidebarOpen,   setSidebarOpen]   = useState(false);
  const [collapsed,     setCollapsed]     = useState(false);
  const [showActivity,  setShowActivity]  = useState(false);

  const [recentVerifs,      setRecentVerifs]      = useState([]);
  const [recentLoading,     setRecentLoading]     = useState(false);
  const [loadingHistoryId,  setLoadingHistoryId]  = useState(null);

  useEffect(() => {
    try {
      if (localStorage.getItem("user-sidebar-collapsed") === "true") setCollapsed(true);
    } catch (_) {}
  }, []);

  const fetchRecentVerifs = useCallback(async () => {
    if (!user) return;
    setRecentLoading(true);
    try {
      const res = await fetch("/api/user/verifications");
      if (res.ok) setRecentVerifs(await res.json());
    } catch (_) {}
    finally { setRecentLoading(false); }
  }, [user]);

  useEffect(() => {
    fetchRecentVerifs();
  }, [fetchRecentVerifs, pathname]);

  const handleVerificationClick = async (id) => {
    setLoadingHistoryId(id);
    try {
      const res = await fetch(`/api/user/verifications?id=${id}`);
      if (res.ok) {
        const data = await res.json();
        sessionStorage.setItem("verificationResult", JSON.stringify(data));
        setShowActivity(false);
        router.push("/verificationResult");
      }
    } finally {
      setLoadingHistoryId(null);
    }
  };

  const toggleCollapsed = () => {
    setCollapsed((v) => {
      try { localStorage.setItem("user-sidebar-collapsed", (!v).toString()); } catch (_) {}
      return !v;
    });
  };

  const isActive = (href) => {
    if (href === "/upload") return pathname === href;
    return pathname === href || pathname.startsWith(href + "/");
  };

  const avatar       = user?.username?.[0]?.toUpperCase() || "U";
  const currentLabel = NAV_ITEMS.find((n) => isActive(n.href))?.label || "Dashboard";

  /* ── Real / Fake / Misleading counts ── */
  const labelCounts = recentVerifs.reduce((acc, v) => {
    acc[v.label] = (acc[v.label] || 0) + 1;
    return acc;
  }, {});

  /* ── Shared nav links ── */
  const NavLinks = ({ mini, onSelect }) => {
    const sections = [...new Set(NAV_ITEMS.map((n) => n.section))];
    return (
      <nav className="py-3 px-2 space-y-0.5">
        {sections.map((section) => (
          <div key={section}>
            {!mini && (
              <p className="px-3 pt-3 pb-1 text-[10px] font-bold tracking-widest uppercase text-[color:var(--glass-muted)] opacity-60">
                {section}
              </p>
            )}
            {NAV_ITEMS.filter((n) => n.section === section).map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onSelect}
                  title={mini ? item.label : undefined}
                  className={`flex items-center gap-3 w-full rounded-xl px-3 py-2.5 text-sm font-semibold transition-all group
                    ${mini ? "justify-center" : ""}
                    ${active
                      ? "nav-accent-bg text-white shadow-md"
                      : "text-[color:var(--glass-text)] hover:bg-white/10 hover:text-cyan-400"
                    }`}
                >
                  <item.icon className={`w-5 h-5 shrink-0 transition ${active ? "text-white" : "text-[color:var(--glass-muted)] group-hover:text-cyan-400"}`} />
                  {!mini && <span>{item.label}</span>}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
    );
  };

  /* ── Recent Activity button ── */
  const ActivityButton = ({ mini }) => {
    if (!user) return null;
    return (
      <div className={`px-2 pb-3 ${!mini ? "border-t border-[color:var(--glass-border)] pt-2" : "pt-1"}`}>
        {!mini && (
          <p className="px-3 pb-1 text-[10px] font-bold tracking-widest uppercase text-[color:var(--glass-muted)] opacity-60">
            History
          </p>
        )}
        <button
          onClick={() => { setShowActivity(true); fetchRecentVerifs(); }}
          title={mini ? "Recent Activity" : undefined}
          className={`flex items-center gap-3 w-full rounded-xl px-3 py-2.5 text-sm font-semibold transition-all group
            text-[color:var(--glass-text)] hover:bg-white/10 hover:text-cyan-400
            ${mini ? "justify-center" : ""}`}
        >
          <div className="relative shrink-0">
            <ClockIcon className="w-5 h-5 text-[color:var(--glass-muted)] group-hover:text-cyan-400 transition" />
            {recentVerifs.length > 0 && (
              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-blue-500 text-[8px] font-black text-white flex items-center justify-center leading-none">
                {recentVerifs.length > 9 ? "9+" : recentVerifs.length}
              </span>
            )}
          </div>
          {!mini && <span>Recent Activity</span>}
        </button>
      </div>
    );
  };

  /* ── Activity centered modal ── */
  const ActivityPanel = () => (
    <div
      className={`fixed inset-0 z-[60] flex items-center justify-center p-4 transition-all duration-300 ${showActivity ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"}`}
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={() => setShowActivity(false)}
      />

      {/* Centered modal */}
      <div
        className={`relative z-10 w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl transition-all duration-300 ease-out ${showActivity ? "scale-100 translate-y-0" : "scale-95 translate-y-4"}`}
        style={{
          background: "var(--glass-bg, rgba(15,23,42,0.97))",
          backdropFilter: "blur(24px)",
          border: "1px solid var(--glass-border, rgba(255,255,255,0.12))",
          boxShadow: "0 30px 80px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.04)",
        }}
      >
        {/* Panel header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[color:var(--glass-border)] flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center">
              <ClockIcon className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-[color:var(--glass-text)] leading-tight">Recent Activity</h2>
              <p className="text-[11px] text-[color:var(--glass-muted)]">
                {recentLoading ? "Refreshing…" : `${recentVerifs.length} verification${recentVerifs.length !== 1 ? "s" : ""}`}
              </p>
            </div>
          </div>
          <button
            onClick={() => setShowActivity(false)}
            className="rounded-xl p-2 hover:bg-white/10 text-[color:var(--glass-muted)] hover:text-[color:var(--glass-text)] transition"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Stats bar */}
        {recentVerifs.length > 0 && (
          <div className="flex items-center gap-6 px-6 py-3 border-b border-[color:var(--glass-border)] bg-white/5 flex-shrink-0">
            {labelCounts.REAL && (
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span className="text-xs text-emerald-400 font-semibold">{labelCounts.REAL} Real</span>
              </div>
            )}
            {labelCounts.FAKE && (
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-400" />
                <span className="text-xs text-rose-400 font-semibold">{labelCounts.FAKE} Fake</span>
              </div>
            )}
            {labelCounts.MISLEADING && (
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                <span className="text-xs text-amber-400 font-semibold">{labelCounts.MISLEADING} Misleading</span>
              </div>
            )}
          </div>
        )}

        {/* Column headers */}
        {recentVerifs.length > 0 && (
          <div className="grid grid-cols-[90px_1fr_72px_80px_40px] gap-3 items-center px-5 py-2.5 border-b border-[color:var(--glass-border)] bg-white/5 flex-shrink-0">
            <p className="text-[9px] font-black tracking-widest uppercase text-[color:var(--glass-muted)] opacity-70">Verdict</p>
            <p className="text-[9px] font-black tracking-widest uppercase text-[color:var(--glass-muted)] opacity-70">Content</p>
            <p className="text-[9px] font-black tracking-widest uppercase text-[color:var(--glass-muted)] opacity-70 text-center">Score</p>
            <p className="text-[9px] font-black tracking-widest uppercase text-[color:var(--glass-muted)] opacity-70 text-right">When</p>
            <div />
          </div>
        )}

        {/* Rows */}
        <div className="flex-1 overflow-y-auto min-h-0">
          {recentLoading && recentVerifs.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 gap-3">
              <div className="w-8 h-8 rounded-full border-2 border-transparent border-t-blue-500 animate-spin" />
              <p className="text-sm text-[color:var(--glass-muted)]">Loading activity…</p>
            </div>
          ) : recentVerifs.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 gap-3">
              <div className="w-12 h-12 rounded-2xl bg-white/5 border border-[color:var(--glass-border)] flex items-center justify-center text-2xl">🔍</div>
              <p className="text-sm font-semibold text-[color:var(--glass-text)]">No verifications yet</p>
              <p className="text-xs text-[color:var(--glass-muted)]">Run your first verification to see it here.</p>
            </div>
          ) : (
            recentVerifs.map((v, i) => {
              const meta    = LABEL_META[v.label] || LABEL_META.UNCERTAIN;
              const isImg   = v.kind === "image";
              const loading = loadingHistoryId === v._id;
              return (
                <button
                  key={v._id}
                  onClick={() => handleVerificationClick(v._id)}
                  disabled={loading}
                  className="w-full grid grid-cols-[90px_1fr_72px_80px_40px] gap-3 items-center px-5 py-4 border-b border-[color:var(--glass-border)] hover:bg-white/10 active:bg-white/10 transition-colors text-left group disabled:opacity-60"
                  style={{ animationDelay: `${i * 35}ms` }}
                >
                  {/* Verdict badge */}
                  <span className={`inline-flex items-center justify-center rounded-lg px-2 py-1 text-[10px] font-black tracking-wide ${meta.bg} ${meta.color}`}>
                    {loading ? "…" : v.label}
                  </span>

                  {/* Content */}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      {isImg && <PhotoIcon className="w-3 h-3 text-[color:var(--glass-muted)] shrink-0" />}
                      <p className="text-sm text-[color:var(--glass-text)] truncate group-hover:text-cyan-400 transition-colors leading-snug">
                        {isImg ? "Image verification" : (v.inputText || "").slice(0, 80)}
                      </p>
                    </div>
                    <p className="text-[10px] text-[color:var(--glass-muted)] truncate">{formatDate(v.createdAt)}</p>
                  </div>

                  {/* Confidence */}
                  <div className="flex flex-col items-center gap-1">
                    <span className={`text-sm font-extrabold ${meta.color}`}>{v.confidence}%</span>
                    <div className="w-10 h-1 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${meta.dot}`}
                        style={{ width: `${Math.min(100, v.confidence)}%` }}
                      />
                    </div>
                  </div>

                  {/* Time */}
                  <p className="text-[10px] text-[color:var(--glass-muted)] text-right leading-snug">{formatRelative(v.createdAt)}</p>

                  {/* Arrow */}
                  <div className="flex items-center justify-center">
                    <ArrowTopRightOnSquareIcon className="w-4 h-4 text-[color:var(--glass-muted)] group-hover:text-cyan-400 transition-colors" />
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Panel footer */}
        <div className="flex items-center justify-between px-5 py-3.5 border-t border-[color:var(--glass-border)] flex-shrink-0 bg-white/5">
          <p className="text-[10px] text-[color:var(--glass-muted)]">Showing up to 10 most recent</p>
          <button
            onClick={() => { setShowActivity(false); router.push("/upload/content"); }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#E53935] to-rose-500 px-3 py-1.5 text-xs font-bold text-white hover:opacity-90 transition"
          >
            New Verification ↗
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-[calc(100vh-4rem)]">

      {/* ── Activity slide-over ── */}
      <ActivityPanel />

      {/* ── Mobile overlay ── */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="slide-in-left absolute left-0 top-0 h-full w-[240px] flex flex-col glass border-r border-[color:var(--glass-border)] shadow-2xl">
            {/* Mobile header */}
            <div className="flex items-center justify-between px-4 py-4 border-b border-[color:var(--glass-border)] bg-[color:var(--glass-bg)]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#E53935] to-rose-500 flex items-center justify-center text-white font-bold text-sm shadow-md shadow-[#E53935]/30 ring-2 ring-[#E53935]/20 shrink-0">
                  {avatar}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[color:var(--glass-text)] truncate">{user?.username || "User"}</p>
                  <div className="flex items-center gap-1 mt-0.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                    <p className="text-[10px] text-emerald-400 font-semibold truncate">
                      {user ? "Active · Free plan" : "Guest · try before you sign up"}
                    </p>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setSidebarOpen(false)}
                className="rounded-xl p-1.5 hover:bg-white/10 text-[color:var(--glass-muted)] transition shrink-0"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto min-h-0">
              <NavLinks mini={false} onSelect={() => setSidebarOpen(false)} />
              <ActivityButton mini={false} />
            </div>

            <div className="px-3 py-3 border-t border-[color:var(--glass-border)]">
              <div className="flex items-center gap-2 rounded-xl bg-cyan-500/10 border border-cyan-500/20 px-3 py-2">
                <SparklesIcon className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <p className="text-[10px] text-cyan-400 font-semibold">Sadaqat VerifyMe</p>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* ── Desktop sidebar ── */}
      <aside
        className={`hidden lg:flex flex-col flex-shrink-0 border-r border-[color:var(--glass-border)] sticky top-16 h-[calc(100vh-4rem)] overflow-hidden transition-all duration-300 bg-[color:var(--glass-bg)] backdrop-blur-xl ${collapsed ? "w-[70px]" : "w-[220px]"}`}
      >
        {/* Header */}
        <div className={`flex border-b border-[color:var(--glass-border)] py-4 px-3 transition-all duration-300 bg-[color:var(--glass-bg)] ${collapsed ? "flex-col items-center gap-2" : "items-center justify-between gap-2"}`}>
          <div className={`flex items-center ${collapsed ? "justify-center" : "gap-2.5 min-w-0"}`}>
            <div className="flex-shrink-0 w-9 h-9 rounded-xl bg-gradient-to-br from-[#E53935] to-rose-500 flex items-center justify-center text-white font-bold text-sm shadow-md shadow-[#E53935]/30 ring-2 ring-[#E53935]/20">
              {avatar}
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="text-sm font-bold text-[color:var(--glass-text)] truncate">{user?.username || "User"}</p>
                <div className="flex items-center gap-1 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                  <p className="text-[10px] text-emerald-400 font-semibold truncate">
                    {user ? "Active · Free plan" : "Guest · try before you sign up"}
                  </p>
                </div>
              </div>
            )}
          </div>
          <button
            onClick={toggleCollapsed}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="flex-shrink-0 rounded-xl p-1.5 hover:bg-cyan-400/20 hover:text-cyan-400 text-[color:var(--glass-muted)] border border-[color:var(--glass-border)] hover:border-cyan-400/40 transition-all"
          >
            {collapsed ? <ChevronRightIcon className="w-4 h-4" /> : <ChevronLeftIcon className="w-4 h-4" />}
          </button>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto min-h-0">
          <NavLinks mini={collapsed} />
          <ActivityButton mini={collapsed} />
        </div>

        {/* Brand footer */}
        {!collapsed && (
          <div className="px-3 py-3 border-t border-[color:var(--glass-border)]">
            <div className="flex items-center gap-2 rounded-xl bg-cyan-500/10 border border-cyan-500/20 px-3 py-2">
              <SparklesIcon className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <p className="text-[10px] text-cyan-400 font-semibold truncate">Sadaqat VerifyMe</p>
            </div>
          </div>
        )}
      </aside>

      {/* ── Content area ── */}
      <div className="flex flex-1 flex-col min-w-0 min-h-[calc(100vh-4rem)]">
        {/* Mobile top bar */}
        <div className="lg:hidden glass border-b border-[color:var(--glass-border)] sticky top-16 z-20 px-4 py-2.5 flex items-center gap-3 flex-shrink-0">
          <button
            onClick={() => setSidebarOpen(true)}
            className="rounded-xl p-2 hover:bg-white/10 text-cyan-400 transition"
          >
            <Bars3Icon className="w-5 h-5" />
          </button>
          <span className="text-sm font-bold text-[color:var(--glass-text)]">{currentLabel}</span>
        </div>

        {children}
      </div>
    </div>
  );
}
