import Link from "next/link";
import { Upload, Brain, CheckCircle, HelpCircle, ArrowRight } from "lucide-react";

const steps = [
  {
    number: "01",
    title: "Upload Content",
    desc: "Upload an image, video, or paste text directly. We support JPG, PNG, MP4, and plain text — no account required to start.",
    icon: Upload,
    gradient: "from-[#E53935] to-rose-500",
    glow: "shadow-[#E53935]/30",
    ring: "ring-[#E53935]/20",
  },
  {
    number: "02",
    title: "AI Analysis",
    desc: "Our AI engine scans across multiple signals — pixel patterns, metadata, language models, and known misinformation databases.",
    icon: Brain,
    gradient: "from-pink-500 to-rose-500",
    glow: "shadow-pink-500/30",
    ring: "ring-pink-500/20",
  },
  {
    number: "03",
    title: "Receive Verdict",
    desc: "Get a clear REAL or FAKE badge with a confidence percentage and a structured breakdown of every signal that influenced the result.",
    icon: CheckCircle,
    gradient: "from-emerald-500 to-teal-500",
    glow: "shadow-emerald-500/30",
    ring: "ring-emerald-500/20",
  },
  {
    number: "04",
    title: "Understand It",
    desc: "Ask our AI chatbot follow-up questions, request a deeper explanation, or explore related context — all without leaving the page.",
    icon: HelpCircle,
    gradient: "from-amber-500 to-orange-500",
    glow: "shadow-amber-500/30",
    ring: "ring-amber-500/20",
  },
];

const trustItems = [
  {
    label: "No made-up evidence",
    desc: "Every verdict is grounded in real signals, not hallucinated facts.",
    dot: "bg-emerald-500",
  },
  {
    label: "Explainable by design",
    desc: "We show you WHY — not just the conclusion.",
    dot: "bg-cyan-400",
  },
  {
    label: "Multi-format support",
    desc: "Text, images, and video all handled in one place.",
    dot: "bg-pink-500",
  },
];

export default function WorkingPage() {
  return (
    <main className="min-h-screen relative overflow-hidden">

      {/* ── Floating background orbs ── */}
      <div className="working-orb working-orb-1" />
      <div className="working-orb working-orb-2" />
      <div className="working-orb working-orb-3" />
      <div className="working-orb working-orb-4" />

      {/* ── Faint grid overlay ── */}
      <div className="working-grid" />

      {/* ── Page content (sits above orbs) ── */}
      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 py-12 sm:py-20">

        {/* Header */}
        <div className="mx-auto max-w-3xl text-center anim-fade-up">
          <div className="inline-flex items-center gap-2 rounded-full border border-[color:var(--glass-border)] bg-[color:var(--glass-bg)] px-3 py-1.5 text-xs font-semibold text-[color:var(--glass-text)] shadow-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-pulse" />
            Sadaqat • How it works
          </div>
          <h1 className="mt-5 text-4xl sm:text-5xl font-extrabold tracking-tight text-[color:var(--glass-text)] leading-tight">
            Verification in{" "}
            <span className="text-gradient">4 simple steps</span>
          </h1>
          <p className="mt-4 text-base text-[color:var(--glass-muted)]">
            From upload to insight — a streamlined process that delivers explainable results in seconds.
          </p>
        </div>

        {/* ── Steps ── */}
        <div className="mt-20 relative">

          {/* Animated connecting line — desktop only */}
          <div className="hidden lg:block absolute top-[30px] left-[12.5%] right-[12.5%] h-[2px] overflow-hidden rounded-full">
            <div className="step-line-shimmer h-full w-full rounded-full" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
            {steps.map((step, idx) => (
              <div
                key={step.title}
                className={`step-enter step-delay-${idx + 1} flex flex-col items-center text-center`}
              >
                {/* Icon with bounce + glow ring */}
                <div className="relative">
                  {/* Animated outer ring */}
                  <div className={`absolute inset-0 rounded-2xl ring-4 ${step.ring} scale-110 animate-pulse opacity-60`} />
                  <div
                    className={`step-icon-anim step-icon-d${idx + 1} relative z-10 flex items-center justify-center rounded-2xl bg-gradient-to-br ${step.gradient} p-4 shadow-xl ${step.glow}`}
                  >
                    <step.icon className="h-7 w-7 text-white" />
                  </div>
                </div>

                {/* Step number pill */}
                <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/20 px-2.5 py-0.5">
                  <span className="text-[10px] font-bold tracking-[0.18em] text-cyan-400 uppercase">Step {step.number}</span>
                </div>

                {/* Card */}
                <div className={`mt-3 glass rounded-2xl p-5 w-full border border-[color:var(--glass-border)] shadow-md ring-1 ${step.ring} transition-all duration-300 hover:-translate-y-1 hover:shadow-xl`}>
                  <h3 className="text-base font-bold text-[color:var(--glass-text)]">{step.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-[color:var(--glass-muted)]">{step.desc}</p>
                </div>

                {/* Mobile / tablet arrow between steps */}
                {idx < steps.length - 1 && (
                  <div className="lg:hidden mt-6 opacity-30 text-[color:var(--glass-muted)]">
                    <ArrowRight className="h-5 w-5 rotate-90 sm:rotate-0 mx-auto" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* ── Trust bar ── */}
        <div className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-4">
          {trustItems.map((item, idx) => (
            <div
              key={item.label}
              className={`trust-enter trust-delay-${idx + 1} glass rounded-2xl p-5 border border-[color:var(--glass-border)] transition hover:-translate-y-0.5`}
            >
              <div className="flex items-center gap-2 mb-2">
                <span className={`h-2 w-2 rounded-full shrink-0 ${item.dot}`} />
                <span className="text-sm font-bold text-[color:var(--glass-text)]">{item.label}</span>
              </div>
              <p className="text-xs text-[color:var(--glass-muted)] leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>

        {/* ── CTA ── */}
        <div className="mt-10 relative overflow-hidden glass rounded-2xl p-8 border border-[color:var(--glass-border)] shadow-lg text-center anim-fade-up-d3">
          {/* Subtle gradient accent inside CTA */}
          <div className="absolute inset-0 -z-10 opacity-20 bg-gradient-to-br from-[#E53935] via-transparent to-cyan-500 rounded-2xl" />

          <h2 className="text-xl font-bold text-[color:var(--glass-text)]">See it for yourself</h2>
          <p className="mt-2 text-sm text-[color:var(--glass-muted)]">
            Upload your first piece of content and get a verified, explainable result in seconds.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/upload/content"
              className="inline-flex items-center gap-2 rounded-xl nav-accent-bg px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-90 hover:shadow-[#E53935]/25 hover:shadow-lg"
            >
              Start verifying <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/features"
              className="inline-flex items-center gap-2 rounded-xl border border-[color:var(--glass-border)] bg-[color:var(--glass-bg)] px-6 py-2.5 text-sm font-semibold text-[color:var(--glass-text)] transition hover:opacity-80"
            >
              Explore features
            </Link>
          </div>
        </div>

      </div>
    </main>
  );
}
