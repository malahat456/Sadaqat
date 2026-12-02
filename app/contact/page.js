"use client";

import { useState } from "react";
import MotionProvider, { m } from "../components/MotionProvider";
import EmailInput from "../components/EmailInput";
import {
  EnvelopeIcon,
  MapPinIcon,
  ClockIcon,
  CheckCircleIcon,
  ExclamationCircleIcon,
  ChatBubbleLeftRightIcon,
  QuestionMarkCircleIcon,
  BugAntIcon,
  LightBulbIcon,
} from "@heroicons/react/24/outline";

const SUBJECTS = [
  { value: "general",  label: "General Inquiry",  icon: ChatBubbleLeftRightIcon },
  { value: "support",  label: "Technical Support", icon: QuestionMarkCircleIcon  },
  { value: "billing",  label: "Billing / Plans",   icon: QuestionMarkCircleIcon  },
  { value: "bug",      label: "Report a Bug",      icon: BugAntIcon              },
  { value: "feature",  label: "Feature Request",   icon: LightBulbIcon           },
];

const INFO_CARDS = [
  {
    icon:     EnvelopeIcon,
    title:    "Email Us",
    lines:    ["support@sadaqat.app", "We reply within 24 hours"],
    gradient: "from-[#E53935] to-rose-500",
  },
  {
    icon:     MapPinIcon,
    title:    "Location",
    lines:    ["Karachi, Pakistan", "Serving users nationwide"],
    gradient: "from-sky-500 to-cyan-500",
  },
  {
    icon:     ClockIcon,
    title:    "Support Hours",
    lines:    ["Mon – Sat, 10 AM – 8 PM", "PKT (UTC+5)"],
    gradient: "from-emerald-500 to-teal-500",
  },
];

export default function ContactPage() {
  const [form, setForm]       = useState({ name: "", email: "", subject: "general", message: "" });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError]     = useState("");

  const set = (k) => (e) => setForm((p) => ({ ...p, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      setError("Please fill in all required fields."); return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      setError("Please enter a valid email address."); return;
    }
    if (form.message.trim().length < 20) {
      setError("Message must be at least 20 characters."); return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) { setSuccess(true); }
      else { const d = await res.json(); setError(d.error || "Failed to send. Please try again."); }
    } catch { setError("Network error. Please check your connection."); }
    finally { setLoading(false); }
  };

  return (
    <MotionProvider>
      <main className="min-h-screen relative overflow-hidden">
        <div className="pricing-orb pricing-orb-1" />
        <div className="pricing-orb pricing-orb-2" />
        <div className="working-grid" />

        <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 py-12 sm:py-20">

          {/* Hero */}
          <m.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="mx-auto max-w-2xl text-center mb-14"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-[color:var(--glass-border)] bg-[color:var(--glass-bg)] px-3 py-1.5 text-xs font-semibold text-[color:var(--glass-text)] shadow-sm mb-5">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-pulse" />
              Sadaqat • Contact Us
            </div>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[color:var(--glass-text)] leading-tight">
              We&apos;d love to{" "}
              <span className="text-gradient">hear from you</span>
            </h1>
            <p className="mt-4 text-base text-[color:var(--glass-muted)]">
              Have a question, found a bug, or want to share an idea?
              Our team is here to help.
            </p>
          </m.div>

          {/* Info cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-12">
            {INFO_CARDS.map((card, idx) => (
              <m.div
                key={card.title}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + idx * 0.08 }}
                className="glass rounded-2xl border border-[color:var(--glass-border)] p-5 flex items-start gap-4"
              >
                <div className={`bg-gradient-to-br ${card.gradient} p-3 rounded-xl shadow-md shrink-0`}>
                  <card.icon className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="font-bold text-sm text-[color:var(--glass-text)] mb-1">{card.title}</p>
                  {card.lines.map((l) => (
                    <p key={l} className="text-xs text-[color:var(--glass-muted)]">{l}</p>
                  ))}
                </div>
              </m.div>
            ))}
          </div>

          {/* Form + aside */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">

            {/* Contact form */}
            <m.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.25, duration: 0.55 }}
              className="lg:col-span-3"
            >
              {success ? (
                <div className="glass rounded-3xl border border-emerald-500/30 bg-emerald-500/5 p-10 flex flex-col items-center text-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 flex items-center justify-center">
                    <CheckCircleIcon className="w-8 h-8 text-emerald-400" />
                  </div>
                  <h2 className="text-xl font-extrabold text-[color:var(--glass-text)]">Message Received!</h2>
                  <p className="text-sm text-[color:var(--glass-muted)] max-w-xs leading-relaxed">
                    Thank you for reaching out. We&apos;ll get back to you within 24 hours.
                  </p>
                  <button
                    onClick={() => setSuccess(false)}
                    className="mt-2 px-6 py-2.5 rounded-xl border border-[color:var(--glass-border)] text-sm font-semibold text-[color:var(--glass-text)] hover:bg-white/10 transition"
                  >
                    Send another message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="glass rounded-3xl border border-[color:var(--glass-border)] p-6 sm:p-8 space-y-5">
                  <h2 className="text-lg font-bold text-[color:var(--glass-text)]">Send us a message</h2>

                  {/* Name + Email */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="relative">
                      <input
                        type="text"
                        placeholder="Full Name"
                        value={form.name}
                        onChange={set("name")}
                        className="peer w-full p-4 pt-6 rounded-xl border border-[color:var(--field-border)] bg-[color:var(--field-bg)] focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition placeholder-transparent text-[color:var(--glass-text)] text-sm"
                      />
                      <label className="absolute left-3 top-2 text-[color:var(--glass-muted)] text-xs font-semibold transition-all peer-placeholder-shown:top-[1.1rem] peer-placeholder-shown:text-sm peer-placeholder-shown:font-normal peer-focus:top-2 peer-focus:text-xs peer-focus:font-semibold peer-focus:text-cyan-400">
                        Full Name *
                      </label>
                    </div>
                    <EmailInput
                      value={form.email}
                      onChange={set("email")}
                      label="Email Address *"
                      className="peer w-full p-4 pt-6 rounded-xl border border-[color:var(--field-border)] bg-[color:var(--field-bg)] focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition placeholder-transparent text-[color:var(--glass-text)] text-sm"
                      labelClassName="absolute left-3 top-2 text-[color:var(--glass-muted)] text-xs font-semibold transition-all peer-placeholder-shown:top-[1.1rem] peer-placeholder-shown:text-sm peer-placeholder-shown:font-normal peer-focus:top-2 peer-focus:text-xs peer-focus:font-semibold peer-focus:text-cyan-400"
                    />
                  </div>

                  {/* Subject chips */}
                  <div>
                    <p className="text-[10px] font-bold text-[color:var(--glass-muted)] mb-2.5 uppercase tracking-widest">Subject</p>
                    <div className="flex flex-wrap gap-2">
                      {SUBJECTS.map((s) => (
                        <button
                          key={s.value}
                          type="button"
                          onClick={() => setForm((p) => ({ ...p, subject: s.value }))}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition ${
                            form.subject === s.value
                              ? "nav-accent-bg border-transparent text-white shadow-md"
                              : "border-[color:var(--field-border)] bg-[color:var(--field-bg)] text-[color:var(--glass-text)] hover:bg-white/10"
                          }`}
                        >
                          <s.icon className="w-3.5 h-3.5" />
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Message */}
                  <div className="relative">
                    <textarea
                      placeholder="Your Message"
                      rows={5}
                      value={form.message}
                      maxLength={2000}
                      onChange={set("message")}
                      className="peer w-full p-4 pt-6 rounded-xl border border-[color:var(--field-border)] bg-[color:var(--field-bg)] focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition placeholder-transparent text-[color:var(--glass-text)] text-sm resize-none"
                    />
                    <label className="absolute left-3 top-2 text-[color:var(--glass-muted)] text-xs font-semibold transition-all peer-placeholder-shown:top-[1.1rem] peer-placeholder-shown:text-sm peer-placeholder-shown:font-normal peer-focus:top-2 peer-focus:text-xs peer-focus:font-semibold peer-focus:text-cyan-400">
                      Your Message *
                    </label>
                    <p className="mt-1 text-[10px] text-[color:var(--glass-muted)] text-right">{form.message.length} / 2000</p>
                  </div>

                  {error && (
                    <m.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3"
                    >
                      <ExclamationCircleIcon className="w-4 h-4 text-rose-400 shrink-0" />
                      <p className="text-sm text-rose-400">{error}</p>
                    </m.div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-[#E53935] to-rose-500 hover:from-red-500 hover:to-rose-400 text-white font-bold text-sm shadow-lg hover:shadow-xl hover:shadow-[#E53935]/25 transition-all duration-300 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {loading ? "Sending…" : "Send Message →"}
                  </button>
                </form>
              )}
            </m.div>

            {/* Aside */}
            <m.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.35, duration: 0.55 }}
              className="lg:col-span-2 flex flex-col gap-5"
            >
              {/* Quick answers */}
              <div className="glass rounded-2xl border border-[color:var(--glass-border)] p-6">
                <h3 className="font-bold text-[color:var(--glass-text)] mb-4 text-sm">Quick answers</h3>
                <div className="space-y-0">
                  {[
                    { q: "How do I upgrade my plan?",       a: "Go to Pricing → pick a plan → bank transfer → upload proof. Live within 24h of admin review." },
                    { q: "How long does verification take?", a: "Text verification takes 3–10 seconds. Results appear immediately after ML analysis." },
                    { q: "My payment was rejected?",         a: "Check the rejection note in your dashboard and re-upload a clearer screenshot of the full transfer." },
                    { q: "Can I request a refund?",          a: "Contact us within 48 hours of payment. Refunds are reviewed case-by-case." },
                  ].map(({ q, a }) => (
                    <details key={q} className="group border-b border-[color:var(--glass-border)] last:border-0">
                      <summary className="flex items-start justify-between gap-2 cursor-pointer list-none py-3">
                        <span className="text-xs font-semibold text-[color:var(--glass-text)]">{q}</span>
                        <svg className="faq-chevron h-3.5 w-3.5 shrink-0 text-cyan-400 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                        </svg>
                      </summary>
                      <p className="text-[11px] text-[color:var(--glass-muted)] leading-relaxed pb-3">{a}</p>
                    </details>
                  ))}
                </div>
              </div>

              {/* Dashboard tip */}
              <div className="glass rounded-2xl border border-[color:var(--glass-border)] p-5 flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 to-sky-500 flex items-center justify-center shrink-0">
                  <ChatBubbleLeftRightIcon className="w-4 h-4 text-white" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[color:var(--glass-text)] mb-1">Already a user?</p>
                  <p className="text-xs text-[color:var(--glass-muted)] leading-relaxed">
                    Use the <strong className="text-cyan-400">Feedback</strong> tab in your dashboard for quick ratings — it reaches our team directly and helps improve Sadaqat.
                  </p>
                </div>
              </div>
            </m.div>

          </div>
        </div>
      </main>
    </MotionProvider>
  );
}
