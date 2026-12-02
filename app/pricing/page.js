"use client";

import Link from "next/link";
import { useSession } from "../components/SessionProvider";
import MotionProvider, { m } from "../components/MotionProvider";
import { Check, X, ArrowRight, Zap, Shield, RefreshCcw, Star } from "lucide-react";

const PLANS = [
  {
    id: "free",
    name: "Free",
    price: "PKR 0",
    period: "forever",
    desc: "Perfect for occasional fact-checking. No payment required.",
    badge: null,
    highlight: false,
    gradient: null,
    features: [
      { label: "Text / News verification",   value: "Unlimited",    ok: true  },
      { label: "Image verification",          value: "3 per day",    ok: true  },
      { label: "Video verification",          value: null,           ok: false },
      { label: "AI Chatbot (Guide mode)",     value: "Basic",        ok: true  },
      { label: "AI Chatbot (Explainer)",      value: null,           ok: false },
      { label: "Verification history",        value: null,           ok: false },
      { label: "Priority support",            value: null,           ok: false },
    ],
  },
  {
    id: "standard",
    name: "Standard",
    price: "PKR 1,799",
    period: "per month",
    desc: "For researchers and journalists who verify content daily.",
    badge: "Most Popular",
    highlight: true,
    gradient: "linear-gradient(135deg,#22d3ee,#06b6d4)",
    features: [
      { label: "Text / News verification",   value: "Unlimited",    ok: true  },
      { label: "Image verification",          value: "100 per day",  ok: true  },
      { label: "Video verification",          value: null,           ok: false },
      { label: "AI Chatbot (Guide mode)",     value: "Enhanced",     ok: true  },
      { label: "AI Chatbot (Explainer)",      value: "Included",     ok: true  },
      { label: "Verification history",        value: "30 days",      ok: true  },
      { label: "Priority support",            value: null,           ok: false },
    ],
  },
  {
    id: "premium",
    name: "Premium",
    price: "PKR 2,599",
    period: "per month",
    desc: "Full access for power users — every feature, highest limits.",
    badge: "All Features",
    highlight: false,
    gradient: "linear-gradient(135deg,#6366f1,#a855f7)",
    features: [
      { label: "Text / News verification",   value: "Unlimited",    ok: true  },
      { label: "Image verification",          value: "Unlimited",    ok: true  },
      { label: "Video verification",          value: "Unlimited",    ok: true  },
      { label: "AI Chatbot (Guide mode)",     value: "Full access",  ok: true  },
      { label: "AI Chatbot (Explainer)",      value: "Full access",  ok: true  },
      { label: "Verification history",        value: "Unlimited",    ok: true  },
      { label: "Priority support",            value: "Included",     ok: true  },
    ],
  },
];

const COMPARISON = [
  { icon: "📝", label: "Text/News",  free: "Unlimited",  standard: "Unlimited",  premium: "Unlimited"  },
  { icon: "🖼️", label: "Images",    free: "3 / day",  standard: "100 / day",  premium: "Unlimited"  },
  { icon: "🎬", label: "Video",      free: "—",          standard: "—",          premium: "Unlimited"  },
  { icon: "🤖", label: "AI Chatbot", free: "Basic",      standard: "Enhanced",   premium: "Full"       },
  { icon: "📊", label: "History",    free: "—",          standard: "30 days",    premium: "Unlimited"  },
  { icon: "🎧", label: "Support",    free: "Community",  standard: "Email",      premium: "Priority"   },
];

const FAQS = [
  { q: "How does billing work?",                  a: "Pay via bank transfer. Once payment is confirmed by admin, your plan activates for 30 days. Renew manually before expiry." },
  { q: "What counts as one image verification?",  a: "Each successful image upload-and-verify uses one attempt. On Free you get 3 image verifications per day (separate from your text quota). Standard includes 100 image verifications per day; Premium is unlimited." },
  { q: "Can I upgrade from Free at any time?",    a: "Yes — select a plan, complete the bank transfer, upload your payment proof, and wait for admin approval (usually within 24 hours)." },
  { q: "What if my payment is rejected?",         a: "Admin will provide a reason. Common causes: incorrect amount, unclear screenshot. Resubmit with a clearer proof." },
  { q: "Is video verification currently live?",   a: "Video analysis is available on Premium but requires our full pipeline to be enabled. Check the dashboard for current availability." },
];

export default function PricingPage() {
  const { user, sessionChecked } = useSession();

  const ctaFor = (plan) => {
    if (plan.id === "free") return { href: user ? "/upload" : "/signup", label: user ? "Go to Dashboard" : "Get started free" };
    if (!sessionChecked) return { href: `/subscribe/${plan.id}`, label: `Subscribe to ${plan.name}` };
    return { href: user ? `/subscribe/${plan.id}` : "/login", label: user ? `Subscribe to ${plan.name}` : "Login to Subscribe" };
  };

  return (
    <MotionProvider>
      <main className="min-h-screen relative overflow-hidden">

        {/* Background orbs */}
        <div className="pricing-orb pricing-orb-1" />
        <div className="pricing-orb pricing-orb-2" />
        <div className="pricing-orb pricing-orb-3" />
        <div className="working-grid" />

        <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 py-12 sm:py-20">

          {/* ── Header ── */}
          <m.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="mx-auto max-w-2xl text-center"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-[color:var(--glass-border)] bg-[color:var(--glass-bg)] px-3 py-1.5 text-xs font-semibold text-[color:var(--glass-text)] shadow-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-pulse" />
              Sadaqat • Pricing
            </div>
            <h1 className="mt-5 text-4xl sm:text-5xl font-extrabold tracking-tight text-[color:var(--glass-text)] leading-tight">
              Transparent pricing,{" "}
              <span className="text-gradient">Pakistani Rupees</span>
            </h1>
            <p className="mt-4 text-base text-[color:var(--glass-muted)]">
              Start free. Upgrade when you need more power.
              Bank transfer · Admin-reviewed · 30-day access.
            </p>
          </m.div>

          {/* ── Plan cards ── */}
          <div className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
            {PLANS.map((plan, idx) => {
              const cta = ctaFor(plan);
              return (
                <m.div
                  key={plan.id}
                  initial={{ opacity: 0, y: 32 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 + idx * 0.1, duration: 0.55 }}
                  whileHover={{ y: -6, transition: { duration: 0.2 } }}
                  className="relative"
                >
                  {plan.badge && (
                    <div
                      className="absolute -top-4 left-1/2 -translate-x-1/2 z-10 inline-flex items-center gap-1.5 rounded-full px-4 py-1 text-xs font-bold text-white shadow-lg"
                      style={{ background: plan.gradient }}
                    >
                      <Zap className="h-3 w-3" /> {plan.badge}
                    </div>
                  )}

                  {plan.gradient ? (
                    <div
                      className="rounded-2xl p-[2px] shadow-2xl h-full"
                      style={{ background: plan.gradient, boxShadow: plan.highlight ? "0 8px 40px rgba(34,211,238,0.25)" : "0 8px 40px rgba(99,102,241,0.25)" }}
                    >
                      <div className="glass rounded-[14px] p-6 sm:p-7 h-full flex flex-col">
                        <PlanBody plan={plan} cta={cta} />
                      </div>
                    </div>
                  ) : (
                    <div className="glass rounded-2xl border border-[color:var(--glass-border)] p-6 sm:p-7 flex flex-col h-full hover:border-cyan-500/30 transition-all duration-300">
                      <PlanBody plan={plan} cta={cta} />
                    </div>
                  )}
                </m.div>
              );
            })}
          </div>

          {/* ── Feature comparison table ── */}
          <m.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.55 }}
            className="mt-16"
          >
            <h2 className="text-xl font-extrabold text-center text-[color:var(--glass-text)] mb-6">Full feature comparison</h2>
            <div className="glass rounded-2xl border border-[color:var(--glass-border)] overflow-hidden">
              <div className="grid grid-cols-4 text-xs font-bold text-[color:var(--glass-muted)] px-5 py-3.5 border-b border-[color:var(--glass-border)] bg-white/5">
                <span>Feature</span>
                <span className="text-center">Free</span>
                <span className="text-center text-sky-400">Standard</span>
                <span className="text-center text-purple-400">Premium</span>
              </div>
              {COMPARISON.map((row) => (
                <div key={row.label} className="grid grid-cols-4 items-center px-5 py-3.5 border-b border-[color:var(--glass-border)] last:border-0 text-sm hover:bg-white/3 transition">
                  <span className="flex items-center gap-2 font-medium text-[color:var(--glass-text)]">
                    <span>{row.icon}</span> {row.label}
                  </span>
                  <span className="text-center text-[color:var(--glass-muted)] text-xs">{row.free}</span>
                  <span className="text-center text-xs font-semibold text-sky-400">{row.standard}</span>
                  <span className="text-center text-xs font-semibold text-purple-400">{row.premium}</span>
                </div>
              ))}
            </div>
          </m.div>

          {/* ── Trust badges ── */}
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.65 }}
            className="mt-10 flex flex-wrap items-center justify-center gap-6"
          >
            {[
              { icon: Shield,     label: "Bank-grade security"   },
              { icon: RefreshCcw, label: "Cancel anytime"        },
              { icon: Star,       label: "Reviewed within 24h"   },
              { icon: Zap,        label: "Instant on approval"   },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-2 text-sm text-[color:var(--glass-muted)]">
                <Icon className="h-4 w-4 text-cyan-400 shrink-0" />
                {label}
              </div>
            ))}
          </m.div>

          {/* ── Payment method note ── */}
          <m.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
            className="mt-10 glass rounded-2xl border border-amber-500/20 bg-amber-500/5 p-5 flex items-start gap-4 max-w-3xl mx-auto"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center shrink-0">
              <span className="text-xl">🏦</span>
            </div>
            <div>
              <p className="text-sm font-bold text-[color:var(--glass-text)] mb-1">Bank Transfer Payment</p>
              <p className="text-xs text-[color:var(--glass-muted)] leading-relaxed">
                We currently accept payments via bank transfer only. After selecting a plan, you&apos;ll see complete bank details
                and upload your payment proof. Our team reviews and activates your plan within 24 hours.
              </p>
            </div>
          </m.div>

          {/* ── FAQ ── */}
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.75 }}
            className="mt-16 max-w-3xl mx-auto"
          >
            <h2 className="text-2xl font-extrabold text-center text-[color:var(--glass-text)] mb-6">
              Frequently asked questions
            </h2>
            <div className="flex flex-col gap-3">
              {FAQS.map((faq) => (
                <details key={faq.q} className="glass rounded-2xl border border-[color:var(--glass-border)] group">
                  <summary className="flex items-center justify-between gap-4 px-5 py-4 cursor-pointer list-none select-none">
                    <span className="text-sm font-semibold text-[color:var(--glass-text)]">{faq.q}</span>
                    <svg className="faq-chevron h-4 w-4 shrink-0 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </summary>
                  <p className="px-5 pb-4 text-sm text-[color:var(--glass-muted)] leading-relaxed border-t border-[color:var(--glass-border)] pt-3">
                    {faq.a}
                  </p>
                </details>
              ))}
            </div>
          </m.div>

          {/* ── Bottom CTA ── */}
          <m.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.85 }}
            className="mt-14 relative overflow-hidden glass rounded-2xl p-8 border border-[color:var(--glass-border)] text-center"
          >
            <div className="absolute inset-0 -z-10 opacity-15 bg-gradient-to-br from-indigo-500 via-transparent to-cyan-500 rounded-2xl" />
            <h2 className="text-xl font-bold text-[color:var(--glass-text)]">Not sure which plan fits?</h2>
            <p className="mt-2 text-sm text-[color:var(--glass-muted)]">
              Start on Free — no payment required. Upgrade the moment you need more.
            </p>
            <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href={user ? "/upload" : "/signup"}
                className="inline-flex items-center gap-2 rounded-xl nav-accent-bg px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-90"
              >
                {user ? "Go to Dashboard" : "Start for free"} <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/features"
                className="inline-flex items-center gap-2 rounded-xl border border-[color:var(--glass-border)] bg-[color:var(--glass-bg)] px-6 py-2.5 text-sm font-semibold text-[color:var(--glass-text)] transition hover:opacity-80"
              >
                See all features
              </Link>
            </div>
          </m.div>

        </div>
      </main>
    </MotionProvider>
  );
}

function PlanBody({ plan, cta }) {
  return (
    <>
      <div>
        <span className="text-[10px] font-black tracking-widest uppercase text-[color:var(--glass-muted)]">{plan.name}</span>
        <div className="mt-1.5 flex items-end gap-1">
          <span className="text-3xl sm:text-4xl font-extrabold text-[color:var(--glass-text)]">{plan.price}</span>
          <span className="mb-1 text-sm text-[color:var(--glass-muted)]">/ {plan.period}</span>
        </div>
        <p className="mt-2 text-sm text-[color:var(--glass-muted)] leading-relaxed">{plan.desc}</p>
      </div>

      <div className="my-5 h-px bg-[color:var(--glass-border)]" />

      <ul className="flex-1 flex flex-col gap-2.5">
        {plan.features.map((f) => (
          <li key={f.label} className="flex items-start gap-3">
            {f.ok ? (
              <Check className="h-4 w-4 shrink-0 mt-0.5 text-emerald-400" />
            ) : (
              <X className="h-4 w-4 shrink-0 mt-0.5 text-[color:var(--glass-muted)] opacity-30" />
            )}
            <span className={`text-sm ${f.ok ? "text-[color:var(--glass-text)]" : "text-[color:var(--glass-muted)] opacity-50"}`}>
              {f.label}
              {f.ok && f.value && (
                <span className="ml-1.5 text-xs font-semibold text-cyan-400">— {f.value}</span>
              )}
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-7">
        <Link
          href={cta.href}
          className={`flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold transition-all duration-300 ${
            plan.gradient
              ? "text-white shadow-lg hover:opacity-90 hover:shadow-xl"
              : "border border-[color:var(--glass-border)] bg-[color:var(--glass-bg)] text-[color:var(--glass-text)] hover:bg-white/10"
          }`}
          style={plan.gradient ? { background: plan.gradient } : undefined}
        >
          {cta.label} <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </>
  );
}
