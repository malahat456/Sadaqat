"use client";

import { m } from "../../components/MotionProvider";
import { InformationCircleIcon } from "@heroicons/react/24/outline";

export default function SettingsTab({
  loadingSettings,
  systemSettings,
  settingsFormData,
  setSettingsFormData,
  handleSettingsUpdate,
  fetchSystemLogs,
  systemLogs,
}) {
  return (
    <m.div
      id="settings-section"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-6"
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* System Settings */}
        <div className="glass rounded-xl border border-[color:var(--glass-border)] p-5 sm:p-6">
          <h2 className="text-lg font-bold text-[color:var(--glass-text)] mb-5">
            System Settings
          </h2>

          {loadingSettings ? (
            <p className="text-[color:var(--glass-muted)] text-center py-8">Loading…</p>
          ) : systemSettings ? (
            <div className="space-y-5">

              {[
                { label: "Max File Size (MB)",    key: "maxFileSize",    default: 25 },
                { label: "OTP Expiry (minutes)",  key: "otpExpiry",      default: 10 },
                { label: "Session Expiry (days)", key: "sessionExpiry",  default: 7  },
              ].map(({ label, key, default: def }) => (
                <div key={key}>
                  <label className="block text-xs font-semibold text-[color:var(--glass-muted)] mb-1.5">
                    {label}
                  </label>
                  <input
                    type="number"
                    value={settingsFormData[key] ?? def}
                    onChange={(e) =>
                      setSettingsFormData({ ...settingsFormData, [key]: parseInt(e.target.value) || def })
                    }
                    className="w-full px-4 py-2.5 rounded-lg border border-[color:var(--field-border)] bg-[color:var(--field-bg)] text-[color:var(--glass-text)] text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition"
                  />
                </div>
              ))}

              <div className="space-y-3 pt-1">
                {[
                  { label: "Auto Approve Verifications", key: "autoApproveVerifications" },
                  { label: "Require Admin Approval",     key: "requireAdminApproval"     },
                ].map(({ label, key }) => (
                  <label key={key} className="flex items-center gap-3 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={settingsFormData[key] || false}
                      onChange={(e) =>
                        setSettingsFormData({ ...settingsFormData, [key]: e.target.checked })
                      }
                      className="w-4 h-4 rounded border-[color:var(--field-border)] accent-red-600 cursor-pointer"
                    />
                    <span className="text-sm font-medium text-[color:var(--glass-text)] group-hover:text-cyan-400 transition">
                      {label}
                    </span>
                  </label>
                ))}
              </div>

              <div className="pt-2 border-t border-[color:var(--glass-border)]">
                <m.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleSettingsUpdate}
                  className="w-full py-2.5 nav-accent-bg hover:opacity-90 text-white text-sm font-semibold rounded-xl transition shadow-md"
                >
                  Update Settings
                </m.button>
              </div>
            </div>
          ) : (
            <p className="text-[color:var(--glass-muted)] text-center py-8">Settings not available</p>
          )}
        </div>

        {/* System Logs */}
        <div className="glass rounded-xl border border-[color:var(--glass-border)] p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-bold text-[color:var(--glass-text)]">System Logs</h2>
            <button
              onClick={fetchSystemLogs}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg nav-accent-bg hover:opacity-90 text-white transition"
            >
              Refresh
            </button>
          </div>

          {systemLogs.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-10 text-[color:var(--glass-muted)] text-sm">
              No logs available
            </div>
          ) : (
            <div className="flex-1 space-y-2 max-h-[420px] overflow-y-auto pr-1">
              {systemLogs.map((log, idx) => (
                <div
                  key={log.id || idx}
                  className="flex items-start gap-3 p-3 rounded-lg bg-white/5 border border-[color:var(--glass-border)] text-sm"
                >
                  <InformationCircleIcon className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <p className="text-[color:var(--glass-text)] text-xs leading-relaxed">{log.message}</p>
                    <p className="text-[color:var(--glass-muted)] text-[10px] mt-1">
                      {log.timestamp ? new Date(log.timestamp).toLocaleString() : "N/A"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </m.div>
  );
}
