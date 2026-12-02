"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import MotionProvider, { m } from "../components/MotionProvider";
import {
  UsersIcon,
  ShieldCheckIcon,
  ChartBarIcon,
  Cog6ToothIcon,
  DocumentCheckIcon,
  UserGroupIcon,
  ClockIcon,
  HomeIcon,
  Bars3Icon,
  XMarkIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CreditCardIcon,
  StarIcon,
  TrashIcon,
  ExclamationTriangleIcon,
} from "@heroicons/react/24/outline";

const AnalyticsTab = dynamic(() => import("./tabs/AnalyticsTab"), {
  loading: () => (
    <div className="glass rounded-xl p-6 border border-[color:var(--glass-border)] text-[color:var(--glass-muted)]">
      Loading analytics…
    </div>
  ),
});

const ModerationTab = dynamic(() => import("./tabs/ModerationTab"), {
  loading: () => (
    <div className="glass rounded-xl p-6 border border-[color:var(--glass-border)] text-[color:var(--glass-muted)]">
      Loading moderation…
    </div>
  ),
});

const SettingsTab = dynamic(() => import("./tabs/SettingsTab"), {
  loading: () => (
    <div className="glass rounded-xl p-6 border border-[color:var(--glass-border)] text-[color:var(--glass-muted)]">
      Loading settings…
    </div>
  ),
});

const SubscriptionsTab = dynamic(() => import("./tabs/SubscriptionsTab"), {
  loading: () => (
    <div className="glass rounded-xl p-6 border border-[color:var(--glass-border)] text-[color:var(--glass-muted)]">
      Loading subscriptions…
    </div>
  ),
});

const FeedbackTab = dynamic(() => import("./tabs/FeedbackTab"), {
  loading: () => (
    <div className="glass rounded-xl p-6 border border-[color:var(--glass-border)] text-[color:var(--glass-muted)]">
      Loading feedback…
    </div>
  ),
});

const NAV_ITEMS = [
  { id: null,              label: "Dashboard",     icon: HomeIcon,         section: "Overview"   },
  { id: "overview",        label: "Users",         icon: UsersIcon,        section: "Management" },
  { id: "analytics",       label: "Analytics",     icon: ChartBarIcon,     section: "Management" },
  { id: "moderation",      label: "Moderation",    icon: ShieldCheckIcon,  section: "Management" },
  { id: "subscriptions",   label: "Subscriptions", icon: CreditCardIcon,   section: "Management" },
  { id: "feedback",        label: "Feedback",      icon: StarIcon,         section: "Management" },
  { id: "settings",        label: "Settings",      icon: Cog6ToothIcon,    section: "System"     },
];

export default function AdminDashboardClient({ user }) {
  const [stats, setStats]                         = useState(null);
  const [users, setUsers]                         = useState([]);
  const [loadingStats, setLoadingStats]           = useState(true);
  const [activeTab, setActiveTab]                 = useState(null);
  const [verifications, setVerifications]         = useState([]);
  const [verificationStats, setVerificationStats] = useState(null);
  const [loadingVerifications, setLoadingVerifications] = useState(false);
  const [systemSettings, setSystemSettings]       = useState(null);
  const [systemLogs, setSystemLogs]               = useState([]);
  const [loadingSettings, setLoadingSettings]     = useState(false);
  const [settingsFormData, setSettingsFormData]   = useState({});
  const [sidebarOpen, setSidebarOpen]             = useState(false);
  const [collapsed, setCollapsed]                 = useState(false);
  const [deleteTarget, setDeleteTarget]           = useState(null); // email of user to confirm delete
  const [deleting, setDeleting]                   = useState(false);

  useEffect(() => { fetchStats(); fetchUsers(); }, []);

  const fetchStats = async () => {
    try {
      const res = await fetch("/api/admin/stats");
      const data = await res.json();
      if (res.ok) setStats(data);
    } catch (e) { console.error(e); }
    finally { setLoadingStats(false); }
  };

  const fetchUsers = async () => {
    try {
      const res = await fetch("/api/admin/users");
      const data = await res.json();
      if (res.ok) setUsers(data.users || []);
    } catch (e) { console.error(e); }
  };

  const handleRoleChange = async (email, newRole) => {
    try {
      const res = await fetch("/api/admin/users", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, role: newRole }),
      });
      if (res.ok) { fetchUsers(); fetchStats(); }
      else alert("Failed to update user role");
    } catch (e) { console.error(e); alert("Error updating user role"); }
  };

  const handleDeleteUser = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: deleteTarget }),
      });
      const data = await res.json();
      if (res.ok) { fetchUsers(); fetchStats(); setDeleteTarget(null); }
      else alert(data.error || "Failed to delete user");
    } catch (e) { console.error(e); alert("Error deleting user"); }
    finally { setDeleting(false); }
  };

  const fetchVerifications = async () => {
    setLoadingVerifications(true);
    try {
      const res = await fetch("/api/admin/verifications");
      const data = await res.json();
      if (res.ok) { setVerifications(data.verifications || []); setVerificationStats(data.stats); }
    } catch (e) { console.error(e); }
    finally { setLoadingVerifications(false); }
  };

  const fetchSystemSettings = async () => {
    setLoadingSettings(true);
    try {
      const res = await fetch("/api/admin/system/settings");
      const data = await res.json();
      if (res.ok) {
        setSystemSettings(data.settings);
        setSettingsFormData({
          maxFileSize: data.settings.maxFileSize ? data.settings.maxFileSize / (1024 * 1024) : 25,
          otpExpiry: data.settings.otpExpiry || 10,
          sessionExpiry: data.settings.sessionExpiry || 7,
          autoApproveVerifications: data.settings.autoApproveVerifications || false,
          requireAdminApproval: data.settings.requireAdminApproval || false,
        });
      }
    } catch (e) { console.error(e); }
    finally { setLoadingSettings(false); }
  };

  const fetchSystemLogs = async () => {
    try {
      const res = await fetch("/api/admin/system/logs");
      const data = await res.json();
      if (res.ok) setSystemLogs(data.logs || []);
    } catch (e) { console.error(e); }
  };

  const handleVerificationStatusChange = async (verificationId, status, notes = "") => {
    try {
      const res = await fetch("/api/admin/verifications", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ verificationId, status, notes }),
      });
      if (res.ok) { fetchVerifications(); fetchStats(); }
      else alert("Failed to update verification status");
    } catch (e) { console.error(e); alert("Error updating verification status"); }
  };

  const handleSettingsUpdate = async () => {
    try {
      const updates = {
        maxFileSize: settingsFormData.maxFileSize * 1024 * 1024,
        otpExpiry: settingsFormData.otpExpiry,
        sessionExpiry: settingsFormData.sessionExpiry,
        autoApproveVerifications: settingsFormData.autoApproveVerifications,
        requireAdminApproval: settingsFormData.requireAdminApproval,
      };
      const res = await fetch("/api/admin/system/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (res.ok) { fetchSystemSettings(); alert("Settings updated successfully!"); }
      else alert("Failed to update settings");
    } catch (e) { console.error(e); alert("Error updating settings"); }
  };

  useEffect(() => {
    if (activeTab === "analytics" || activeTab === "moderation") fetchVerifications();
    if (activeTab === "settings") { fetchSystemSettings(); fetchSystemLogs(); }
  }, [activeTab]);

  const navigate = (id) => { setActiveTab(id); setSidebarOpen(false); };

  /* ── Sidebar nav list ── */
  const SidebarLinks = ({ isCollapsed }) => {
    const sections = [...new Set(NAV_ITEMS.map((n) => n.section))];
    return (
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-1">
        {sections.map((section) => (
          <div key={section}>
            {!isCollapsed && (
              <p className="px-3 pt-3 pb-1 text-[10px] font-bold tracking-widest uppercase text-[color:var(--glass-muted)] opacity-60">
                {section}
              </p>
            )}
            {NAV_ITEMS.filter((n) => n.section === section).map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id ?? "dashboard"}
                  onClick={() => navigate(item.id)}
                  title={isCollapsed ? item.label : undefined}
                  className={`flex items-center gap-3 w-full rounded-xl px-3 py-2.5 text-sm font-semibold transition-all group
                    ${isCollapsed ? "justify-center" : ""}
                    ${isActive
                      ? "nav-accent-bg text-white shadow-md"
                      : "text-[color:var(--glass-text)] hover:bg-white/10"
                    }`}
                >
                  <item.icon className={`w-5 h-5 shrink-0 ${isActive ? "text-white" : "text-[color:var(--glass-muted)] group-hover:text-[color:var(--glass-text)]"}`} />
                  {!isCollapsed && <span>{item.label}</span>}
                </button>
              );
            })}
          </div>
        ))}
      </nav>
    );
  };

  const adminFeatures = [
    { title: "User Management",       description: "View and manage all users, update roles and permissions",       icon: UsersIcon,        color: "from-blue-500 to-blue-600",      id: "overview"       },
    { title: "Verification Analytics", description: "Monitor verification requests and system performance",          icon: ChartBarIcon,     color: "from-cyan-400 to-cyan-500",      id: "analytics"      },
    { title: "Subscriptions",         description: "Review payment proofs and approve or reject subscription requests", icon: CreditCardIcon, color: "from-cyan-500 to-cyan-600",      id: "subscriptions"  },
    { title: "User Feedback",         description: "Read star ratings and comments from verification users",         icon: StarIcon,         color: "from-amber-500 to-orange-500",   id: "feedback"       },
    { title: "Content Moderation",    description: "Review and moderate uploaded content for verification",          icon: ShieldCheckIcon,  color: "from-green-500 to-green-600",    id: "moderation"     },
    { title: "System Settings",       description: "Configure system-wide settings and preferences",                icon: Cog6ToothIcon,    color: "from-orange-500 to-orange-600",  id: "settings"       },
  ];

  return (
    <MotionProvider>

      {/* ── Mobile sidebar overlay ── */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <m.aside
            initial={{ x: -260 }}
            animate={{ x: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="absolute left-0 top-0 h-full w-[240px] flex flex-col glass border-r border-[color:var(--glass-border)] shadow-2xl"
          >
            {/* Mobile sidebar header */}
            <div className="flex items-center justify-between px-4 py-4 border-b border-[color:var(--glass-border)]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#E53935] to-rose-500 flex items-center justify-center shadow-md">
                  <ShieldCheckIcon className="w-4 h-4 text-white" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[color:var(--glass-text)] leading-tight">Admin Panel</p>
                  <p className="text-[10px] text-[color:var(--glass-muted)]">{user?.username || "Admin"}</p>
                </div>
              </div>
              <button onClick={() => setSidebarOpen(false)} className="rounded-lg p-1.5 hover:bg-white/10 text-[color:var(--glass-muted)] transition">
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            <SidebarLinks isCollapsed={false} />

            <div className="px-4 py-3 border-t border-[color:var(--glass-border)]">
              <p className="text-[10px] text-center text-[color:var(--glass-muted)] opacity-60">Sadaqat Admin v1.0</p>
            </div>
          </m.aside>
        </div>
      )}

      {/* ── Main layout ── */}
      <div className="flex min-h-screen">

        {/* ── Desktop sidebar ── */}
        <aside className={`hidden md:flex flex-col flex-shrink-0 glass border-r border-[color:var(--glass-border)] sticky top-0 h-screen overflow-hidden transition-all duration-300 ${collapsed ? "w-[70px]" : "w-[220px]"}`}>
          {/* Sidebar brand + toggle */}
          <div className={`flex border-b border-[color:var(--glass-border)] py-3 px-3 transition-all duration-300 ${collapsed ? "flex-col items-center gap-2" : "items-center justify-between gap-2"}`}>
            <div className={`flex items-center ${collapsed ? "justify-center" : "gap-2.5 min-w-0"}`}>
              <div className="flex-shrink-0 w-9 h-9 rounded-xl bg-gradient-to-br from-[#E53935] to-rose-500 flex items-center justify-center shadow-md shadow-[#E53935]/25">
                <ShieldCheckIcon className="w-4 h-4 text-white" />
              </div>
              {!collapsed && (
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[color:var(--glass-text)] truncate">Admin Panel</p>
                  <p className="text-[10px] text-[color:var(--glass-muted)] truncate">{user?.username || "Admin"}</p>
                </div>
              )}
            </div>
            <button
              onClick={() => setCollapsed((v) => !v)}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="flex-shrink-0 rounded-xl p-1.5 hover:bg-[color:var(--accent-primary)] hover:text-white text-[color:var(--glass-muted)] border border-[color:var(--glass-border)] hover:border-[color:var(--accent-primary)] transition-all"
            >
              {collapsed ? <ChevronRightIcon className="w-4 h-4" /> : <ChevronLeftIcon className="w-4 h-4" />}
            </button>
          </div>

          <SidebarLinks isCollapsed={collapsed} />
        </aside>

        {/* ── Right panel ── */}
        <div className="flex-1 flex flex-col min-w-0">

          {/* Sticky top header */}
          <m.header
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass border-b border-[color:var(--glass-border)] shadow-sm sticky top-0 z-30 flex-shrink-0"
          >
            <div className="px-4 sm:px-6 py-3">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  {/* Mobile hamburger */}
                  <button
                    onClick={() => setSidebarOpen(true)}
                    className="md:hidden rounded-xl p-2 hover:bg-white/10 text-[color:var(--glass-text)] transition"
                  >
                    <Bars3Icon className="w-5 h-5" />
                  </button>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h1 className="text-base sm:text-lg font-bold text-[color:var(--glass-text)]">Admin Dashboard</h1>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#E53935]/15 border border-[#E53935]/30 px-2 py-0.5 text-[10px] font-bold tracking-widest text-[#E53935] uppercase">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#E53935] animate-pulse" /> Live
                      </span>
                    </div>
                    <p className="text-xs text-[color:var(--glass-muted)] mt-0.5">
                      Welcome back,{" "}
                      <span className="font-semibold text-[color:var(--glass-text)]">{user?.username || "Admin"}</span>
                      <span className="hidden sm:inline">
                        {" "}·{" "}{new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
                      </span>
                    </p>
                  </div>
                </div>

                {/* Quick stat pills */}
                {!loadingStats && stats && (
                  <div className="hidden sm:flex items-center gap-2 flex-shrink-0">
                    <div className="flex items-center gap-1.5 rounded-full glass border border-[color:var(--glass-border)] px-3 py-1 text-xs font-semibold text-[color:var(--glass-text)]">
                      <UserGroupIcon className="w-3.5 h-3.5 text-cyan-400" />
                      {stats?.users?.total ?? 0} users
                    </div>
                    <div className="flex items-center gap-1.5 rounded-full glass border border-[color:var(--glass-border)] px-3 py-1 text-xs font-semibold text-[color:var(--glass-text)]">
                      <DocumentCheckIcon className="w-3.5 h-3.5 text-amber-500" />
                      {stats?.verifications?.pending ?? 0} pending
                    </div>
                  </div>
                )}
              </div>
            </div>
          </m.header>

          {/* ── Scrollable content ── */}
          <div className="flex-1 p-4 sm:p-6 space-y-6">

            {/* Stats cards — always visible */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: "Total Users",            value: loadingStats ? "…" : stats?.users?.total        || 0, color: "bg-blue-500",   icon: UserGroupIcon    },
                { label: "Active Users",           value: loadingStats ? "…" : stats?.users?.active       || 0, color: "bg-green-500",  icon: UsersIcon        },
                { label: "New Users (7d)",         value: loadingStats ? "…" : stats?.users?.new          || 0, color: "bg-cyan-500",   icon: ClockIcon        },
                { label: "Pending Verifications",  value: loadingStats ? "…" : stats?.verifications?.pending || 0, color: "bg-orange-500", icon: DocumentCheckIcon },
              ].map((stat, idx) => (
                <m.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.08 }}
                  className="glass rounded-xl p-5 border border-[color:var(--glass-border)] flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-xs font-semibold text-[color:var(--glass-muted)]">{stat.label}</p>
                    <p className="text-3xl font-bold text-[color:var(--glass-text)] mt-1">{stat.value}</p>
                  </div>
                  <div className={`${stat.color} w-12 h-12 rounded-xl flex items-center justify-center shadow-md flex-shrink-0`}>
                    <stat.icon className="w-6 h-6 text-white" />
                  </div>
                </m.div>
              ))}
            </div>

            {/* ── Overview: feature quick-access cards ── */}
            {activeTab === null && (
              <m.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 }}>
                <h2 className="text-base font-bold text-[color:var(--glass-text)] mb-4">Quick Access</h2>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {adminFeatures.map((feature, idx) => (
                    <m.div
                      key={feature.title}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.3 + idx * 0.08 }}
                      whileHover={{ scale: 1.02, y: -4 }}
                      onClick={() => navigate(feature.id)}
                      className="glass rounded-xl p-5 border border-[color:var(--glass-border)] cursor-pointer hover:border-cyan-500/40 hover:shadow-lg hover:shadow-cyan-500/10 transition-all"
                    >
                      <div className="flex items-start gap-4">
                        <div className={`bg-gradient-to-br ${feature.color} p-3 rounded-xl shadow-md flex-shrink-0`}>
                          <feature.icon className="w-6 h-6 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-sm font-bold text-[color:var(--glass-text)] mb-1">{feature.title}</h3>
                          <p className="text-xs text-[color:var(--glass-muted)] leading-relaxed">{feature.description}</p>
                        </div>
                      </div>
                    </m.div>
                  ))}
                </div>
              </m.div>
            )}

            {/* ── Users tab ── */}
            {activeTab === "overview" && (
              <m.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass rounded-xl border border-[color:var(--glass-border)] p-5 sm:p-6"
              >
                <div className="flex items-center justify-between mb-5">
                  <h2 className="text-lg font-bold text-[color:var(--glass-text)]">User Management</h2>
                  <button onClick={fetchUsers} className="px-3 py-1.5 text-xs font-semibold rounded-lg nav-accent-bg hover:opacity-90 text-white transition">
                    Refresh
                  </button>
                </div>

                {users.length === 0 ? (
                  <p className="text-[color:var(--glass-muted)] text-center py-10">No users found</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[600px] text-sm">
                      <thead>
                        <tr className="border-b border-[color:var(--glass-border)]">
                          {["Username", "Email", "Role", "Created", "Actions"].map((h, i) => (
                            <th key={h} className={`text-left py-2.5 px-3 text-xs font-bold text-[color:var(--glass-muted)] uppercase tracking-wide ${i === 3 ? "hidden md:table-cell" : ""}`}>
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {users.map((u, idx) => (
                          <m.tr
                            key={u._id || idx}
                            initial={{ opacity: 0, x: -16 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.05 + idx * 0.04 }}
                            className="border-b border-[color:var(--glass-border)] hover:bg-white/5 transition"
                          >
                            <td className="py-2.5 px-3 text-[color:var(--glass-text)] font-medium">{u.username || "N/A"}</td>
                            <td className="py-2.5 px-3 text-[color:var(--glass-muted)] truncate max-w-[160px] sm:max-w-none">{u.email}</td>
                            <td className="py-2.5 px-3">
                              <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${u.role === "admin" ? "bg-[#E53935]/15 text-[#E53935]" : "bg-cyan-500/15 text-cyan-400"}`}>
                                {u.role || "user"}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-[color:var(--glass-muted)] hidden md:table-cell">
                              {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "N/A"}
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="flex items-center gap-2">
                                <select
                                  value={u.role || "user"}
                                  onChange={(e) => handleRoleChange(u.email, e.target.value)}
                                  className="text-xs border border-[color:var(--field-border)] rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 bg-[color:var(--field-bg)] text-[color:var(--glass-text)] transition"
                                >
                                  <option value="user">User</option>
                                  <option value="admin">Admin</option>
                                </select>
                                {u.email !== user?.email && (
                                  <button
                                    onClick={() => setDeleteTarget(u.email)}
                                    title="Delete user"
                                    className="p-1.5 rounded-lg border border-rose-500/20 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 transition shrink-0"
                                  >
                                    <TrashIcon className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </m.tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </m.div>
            )}

            {/* ── Dynamic tabs ── */}
            {activeTab === "analytics" && (
              <AnalyticsTab
                fetchVerifications={fetchVerifications}
                loadingVerifications={loadingVerifications}
                verificationStats={verificationStats}
                verifications={verifications}
              />
            )}

            {activeTab === "moderation" && (
              <ModerationTab
                fetchVerifications={fetchVerifications}
                loadingVerifications={loadingVerifications}
                verifications={verifications}
                handleVerificationStatusChange={handleVerificationStatusChange}
              />
            )}

            {activeTab === "settings" && (
              <SettingsTab
                loadingSettings={loadingSettings}
                systemSettings={systemSettings}
                settingsFormData={settingsFormData}
                setSettingsFormData={setSettingsFormData}
                handleSettingsUpdate={handleSettingsUpdate}
                fetchSystemLogs={fetchSystemLogs}
                systemLogs={systemLogs}
              />
            )}

            {activeTab === "subscriptions" && <SubscriptionsTab />}
            {activeTab === "feedback"      && <FeedbackTab />}

          </div>
        </div>
      </div>

      {/* ── Delete confirmation modal ── */}
      {deleteTarget && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => !deleting && setDeleteTarget(null)} />
          <m.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 28 }}
            className="relative glass rounded-2xl border border-rose-500/30 shadow-2xl p-6 max-w-sm w-full z-10"
          >
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 flex items-center justify-center mx-auto mb-4">
              <ExclamationTriangleIcon className="w-6 h-6 text-rose-400" />
            </div>
            <h3 className="text-center font-bold text-[color:var(--glass-text)] mb-1">Delete User?</h3>
            <p className="text-center text-xs text-[color:var(--glass-muted)] mb-1 leading-relaxed">
              This will permanently delete:
            </p>
            <p className="text-center text-sm font-semibold text-rose-400 mb-4 break-all">{deleteTarget}</p>
            <p className="text-center text-xs text-[color:var(--glass-muted)] mb-5 leading-relaxed">
              Their account, subscriptions, and feedback will also be removed. This action <strong className="text-[color:var(--glass-text)]">cannot be undone</strong>.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => !deleting && setDeleteTarget(null)}
                className="flex-1 py-2.5 rounded-xl border border-[color:var(--glass-border)] text-sm font-semibold text-[color:var(--glass-text)] hover:bg-white/10 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteUser}
                disabled={deleting}
                className="flex-1 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-sm font-bold transition disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {deleting ? "Deleting…" : "Delete User"}
              </button>
            </div>
          </m.div>
        </div>
      )}

    </MotionProvider>
  );
}
