"use client";

import { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import MotionProvider, { m } from "../../components/MotionProvider";
import { useSession } from "../../components/SessionProvider";
import {
  BanknotesIcon,
  ArrowUpTrayIcon,
  CheckCircleIcon,
  ClockIcon,
  XCircleIcon,
  DocumentDuplicateIcon,
} from "@heroicons/react/24/outline";

const PLANS = {
  standard: {
    name: "Standard",
    amount: 1799,
    color: "from-cyan-400 to-cyan-500",
    shadow: "shadow-cyan-500/25",
    features: ["Unlimited image verification", "AI Chatbot — Enhanced", "30-day history"],
  },
  premium: {
    name: "Premium",
    amount: 2599,
    color: "from-[#E53935] to-rose-500",
    shadow: "shadow-[#E53935]/25",
    features: ["Everything in Standard", "Video verification", "Priority support", "Unlimited history"],
  },
};

const BANK = {
  bankName:      "Meezan Bank",
  accountTitle:  "Sadaqat VerifyMe (Pvt.)",
  accountNo:     "0123-4567890-1",
  iban:          "PK70MEZN0000000012345678",
  branch:        "Online / Any Meezan Branch",
};

const ALLOWED_EXTS = ["jpg", "jpeg", "png", "gif", "webp"];

export default function SubscribePage() {
  const { plan: planId } = useParams();
  const router           = useRouter();
  const { user, sessionChecked } = useSession();

  const [file, setFile]           = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading]     = useState(false);
  const [success, setSuccess]     = useState(false);
  const [error, setError]         = useState("");
  const [copied, setCopied]       = useState("");
  const fileRef                   = useRef(null);

  const plan = PLANS[planId];

  // Redirect if invalid plan
  useEffect(() => {
    if (!plan) router.replace("/pricing");
  }, [plan, router]);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (sessionChecked && !user) {
      router.replace("/login");
    }
  }, [sessionChecked, user, router]);

  if (!plan || !sessionChecked || !user) return null;

  const copyText = (text, key) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(key);
      setTimeout(() => setCopied(""), 1800);
    });
  };

  const validateFile = (f) => {
    if (!f) return "Please attach a payment proof image.";
    const ext = f.name.split(".").pop().toLowerCase();
    if (!ALLOWED_EXTS.includes(ext)) return "Only JPG, PNG, GIF, or WebP images accepted.";
    if (f.size > 10 * 1024 * 1024) return "File must be under 10 MB.";
    return null;
  };

  const handleDrop = (e) => {
    e.preventDefault(); setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (!dropped) return;
    const err = validateFile(dropped);
    if (err) { setError(err); return; }
    setFile(dropped); setError("");
  };

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    const err = validateFile(selected);
    if (err) { setError(err); if (fileRef.current) fileRef.current.value = ""; return; }
    setFile(selected); setError("");
  };

  const handleSubmit = async () => {
    const err = validateFile(file);
    if (err) { setError(err); return; }
    setError(""); setLoading(true);

    const fd = new FormData();
    fd.append("plan", planId);
    fd.append("proof", file);

    try {
      const res  = await fetch("/api/subscribe", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "Submission failed. Please try again."); return; }
      setSuccess(true);
    } catch { setError("Network error. Please check your connection and try again."); }
    finally { setLoading(false); }
  };

  if (success) {
    return (
      <MotionProvider>
        <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4">
          <m.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 120 }}
            className="glass rounded-3xl border border-emerald-500/30 shadow-2xl shadow-emerald-500/10 p-8 max-w-md w-full text-center"
          >
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 flex items-center justify-center mx-auto mb-5">
              <CheckCircleIcon className="w-8 h-8 text-emerald-400" />
            </div>
            <h2 className="text-2xl font-extrabold text-[color:var(--glass-text)] mb-2">Request Submitted!</h2>
            <p className="text-sm text-[color:var(--glass-muted)] leading-relaxed mb-2">
              Your payment proof has been uploaded for{" "}
              <strong className="text-[color:var(--glass-text)]">{plan.name}</strong> plan.
            </p>
            <div className="flex items-center gap-2 justify-center mb-6">
              <ClockIcon className="w-4 h-4 text-amber-400 shrink-0" />
              <p className="text-xs text-amber-400 font-semibold">Admin review usually takes within 24 hours.</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => router.push("/upload")}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#E53935] to-rose-500 text-white text-sm font-semibold hover:opacity-90 transition"
              >
                Go to Dashboard
              </button>
              <button
                onClick={() => router.push("/pricing")}
                className="flex-1 py-2.5 rounded-xl border border-[color:var(--glass-border)] text-[color:var(--glass-text)] text-sm font-semibold hover:bg-white/10 transition"
              >
                Back to Pricing
              </button>
            </div>
          </m.div>
        </div>
      </MotionProvider>
    );
  }

  return (
    <MotionProvider>
      <div className="min-h-[calc(100vh-4rem)] relative overflow-hidden">
        <div className="pricing-orb pricing-orb-1 opacity-40" />
        <div className="pricing-orb pricing-orb-2 opacity-40" />
        <div className="working-grid" />

        <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 py-10">

          {/* Header */}
          <m.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
            <button
              onClick={() => router.back()}
              className="text-xs text-[color:var(--glass-muted)] hover:text-[color:var(--glass-text)] transition mb-4 inline-flex items-center gap-1"
            >
              ← Back to Pricing
            </button>
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${plan.color} flex items-center justify-center shadow-lg ${plan.shadow}`}>
                <BanknotesIcon className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-[color:var(--glass-text)]">
                  Subscribe — {plan.name} Plan
                </h1>
                <p className="text-sm text-[color:var(--glass-muted)]">
                  PKR {plan.amount.toLocaleString()} / month · Bank transfer
                </p>
              </div>
            </div>
          </m.div>

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

            {/* Left: Bank instructions + upload (3/5) */}
            <div className="lg:col-span-3 space-y-5">

              {/* Step 1 — Bank Details */}
              <m.div
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                className="glass rounded-2xl border border-[color:var(--glass-border)] p-6"
              >
                <div className="flex items-center gap-2.5 mb-5">
                  <div className={`w-7 h-7 rounded-lg bg-gradient-to-br ${plan.color} flex items-center justify-center text-white font-bold text-xs shadow-md`}>1</div>
                  <h2 className="font-bold text-[color:var(--glass-text)]">Complete Bank Transfer</h2>
                </div>

                <p className="text-xs text-[color:var(--glass-muted)] mb-5 leading-relaxed">
                  Transfer exactly <strong className="text-[color:var(--glass-text)]">PKR {plan.amount.toLocaleString()}</strong> to the account below.
                  Use your registered email as the transfer reference/remarks.
                </p>

                {/* Bank detail rows */}
                <div className="rounded-xl border border-[color:var(--glass-border)] divide-y divide-[color:var(--glass-border)] overflow-hidden">
                  {[
                    { label: "Bank Name",      value: BANK.bankName,     key: "bank"    },
                    { label: "Account Title",  value: BANK.accountTitle, key: "title"   },
                    { label: "Account No.",    value: BANK.accountNo,    key: "account" },
                    { label: "IBAN",           value: BANK.iban,         key: "iban"    },
                    { label: "Branch",         value: BANK.branch,       key: "branch"  },
                    { label: "Amount (PKR)",   value: `PKR ${plan.amount.toLocaleString()}`, key: "amount" },
                    { label: "Reference",      value: user.email,        key: "ref"     },
                  ].map(({ label, value, key }) => (
                    <div key={key} className="flex items-center justify-between px-4 py-3 hover:bg-white/4 transition group">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-widest text-[color:var(--glass-muted)]">{label}</p>
                        <p className={`text-sm font-semibold mt-0.5 ${key === "amount" ? `bg-gradient-to-r ${plan.color} bg-clip-text text-transparent` : "text-[color:var(--glass-text)]"}`}>
                          {value}
                        </p>
                      </div>
                      <button
                        onClick={() => copyText(value, key)}
                        title="Copy"
                        className="opacity-0 group-hover:opacity-100 transition rounded-lg p-1.5 hover:bg-white/10 text-[color:var(--glass-muted)]"
                      >
                        {copied === key
                          ? <CheckCircleIcon className="w-4 h-4 text-emerald-400" />
                          : <DocumentDuplicateIcon className="w-4 h-4" />
                        }
                      </button>
                    </div>
                  ))}
                </div>

                {/* Print slip */}
                <button
                  onClick={() => window.print()}
                  className="mt-4 w-full py-2.5 rounded-xl border border-[color:var(--glass-border)] text-sm font-semibold text-[color:var(--glass-text)] hover:bg-white/10 transition flex items-center justify-center gap-2"
                >
                  🖨️ Print Payment Slip
                </button>
              </m.div>

              {/* Step 2 — Upload Proof */}
              <m.div
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}
                className="glass rounded-2xl border border-[color:var(--glass-border)] p-6"
              >
                <div className="flex items-center gap-2.5 mb-5">
                  <div className={`w-7 h-7 rounded-lg bg-gradient-to-br ${plan.color} flex items-center justify-center text-white font-bold text-xs shadow-md`}>2</div>
                  <h2 className="font-bold text-[color:var(--glass-text)]">Upload Payment Proof</h2>
                </div>

                <p className="text-xs text-[color:var(--glass-muted)] mb-5 leading-relaxed">
                  Take a screenshot or photo of the bank transfer receipt and upload it below.
                  Accepted: JPG, PNG, GIF, WebP · Max 10 MB.
                </p>

                {/* Drop zone */}
                <label
                  htmlFor="proof-upload"
                  onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={`flex flex-col items-center justify-center w-full h-36 rounded-2xl cursor-pointer transition border-2 relative overflow-hidden ${
                    isDragging
                      ? "border-cyan-500 bg-cyan-500/10"
                      : file
                      ? "border-emerald-500/40 bg-emerald-500/5"
                      : "border-dashed border-[color:var(--glass-border)] bg-[color:var(--field-bg)] hover:bg-white/10 hover:border-cyan-500/40"
                  }`}
                >
                  <input
                    id="proof-upload"
                    type="file"
                    accept=".jpg,.jpeg,.png,.gif,.webp"
                    className="hidden"
                    ref={fileRef}
                    onChange={handleFileChange}
                  />
                  {file ? (
                    <>
                      <CheckCircleIcon className="w-8 h-8 text-emerald-400 mb-2" />
                      <p className="text-sm font-semibold text-emerald-400">{file.name}</p>
                      <p className="text-xs text-[color:var(--glass-muted)] mt-1">
                        {(file.size / 1024).toFixed(0)} KB · Click to change
                      </p>
                    </>
                  ) : (
                    <>
                      <ArrowUpTrayIcon className="w-8 h-8 text-[color:var(--glass-muted)] mb-2" />
                      <p className="text-sm font-semibold text-[color:var(--glass-text)]">
                        {isDragging ? "Drop it here!" : "Drag & drop or click to browse"}
                      </p>
                      <p className="text-xs text-[color:var(--glass-muted)] mt-1">Payment receipt / bank screenshot</p>
                    </>
                  )}
                </label>

                {error && (
                  <m.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-3 flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5"
                  >
                    <XCircleIcon className="w-4 h-4 text-rose-400 shrink-0" />
                    <p className="text-sm text-rose-400">{error}</p>
                  </m.div>
                )}

                <button
                  onClick={handleSubmit}
                  disabled={!file || loading}
                  className={`mt-5 w-full py-3 rounded-2xl font-bold text-sm text-white transition-all duration-300 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed bg-gradient-to-r ${plan.color} hover:opacity-90 hover:shadow-xl ${plan.shadow}`}
                >
                  {loading ? "Submitting…" : "Submit Subscription Request"}
                </button>

                <p className="text-[11px] text-[color:var(--glass-muted)] mt-3 text-center leading-relaxed">
                  By submitting, you confirm that the payment transfer has been completed.
                  Activation within 24 hours of admin review.
                </p>
              </m.div>
            </div>

            {/* Right: Plan summary + info (2/5) */}
            <div className="lg:col-span-2 space-y-5">

              {/* Plan summary card */}
              <m.div
                initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}
                className="glass rounded-2xl overflow-hidden border border-[color:var(--glass-border)]"
              >
                <div className={`bg-gradient-to-br ${plan.color} p-5`}>
                  <p className="text-white/70 text-[10px] font-bold uppercase tracking-widest">Your selection</p>
                  <h3 className="text-white font-extrabold text-xl mt-1">{plan.name} Plan</h3>
                  <p className="text-white/90 text-3xl font-extrabold mt-2">
                    PKR {plan.amount.toLocaleString()}
                    <span className="text-sm font-semibold text-white/70 ml-1">/ 30 days</span>
                  </p>
                </div>
                <div className="p-5 space-y-2.5">
                  {plan.features.map((f) => (
                    <div key={f} className="flex items-center gap-2.5">
                      <CheckCircleIcon className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span className="text-sm text-[color:var(--glass-text)]">{f}</span>
                    </div>
                  ))}
                </div>
              </m.div>

              {/* How it works */}
              <m.div
                initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}
                className="glass rounded-2xl border border-[color:var(--glass-border)] p-5"
              >
                <h3 className="font-bold text-[color:var(--glass-text)] text-sm mb-4">How it works</h3>
                <div className="space-y-3.5">
                  {[
                    { num: "1", text: "Copy bank details and complete the transfer" },
                    { num: "2", text: "Screenshot your bank receipt / confirmation" },
                    { num: "3", text: "Upload proof and submit the request" },
                    { num: "4", text: "Admin reviews and activates your plan (≤24h)" },
                  ].map(({ num, text }) => (
                    <div key={num} className="flex items-start gap-3">
                      <div className={`w-6 h-6 rounded-lg bg-gradient-to-br ${plan.color} flex items-center justify-center text-white text-[10px] font-bold shrink-0`}>
                        {num}
                      </div>
                      <p className="text-xs text-[color:var(--glass-muted)] leading-relaxed pt-0.5">{text}</p>
                    </div>
                  ))}
                </div>
              </m.div>

              {/* Support note */}
              <m.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}
                className="glass rounded-2xl border border-cyan-500/20 bg-cyan-500/5 p-4 flex items-start gap-3"
              >
                <span className="text-lg shrink-0">💬</span>
                <p className="text-xs text-[color:var(--glass-muted)] leading-relaxed">
                  Have questions? Contact us at{" "}
                  <span className="text-cyan-400 font-semibold">support@sadaqat.app</span>
                  {" "}or check the{" "}
                  <a href="/pricing#faq" className="text-cyan-400 underline underline-offset-2">FAQ</a>.
                </p>
              </m.div>
            </div>

          </div>
        </div>
      </div>
    </MotionProvider>
  );
}
