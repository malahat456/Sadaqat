import Link from "next/link";
import DemoShowcase from "./components/DemoShowcase";
import AnimatedSection from "./components/AnimatedSection";
import VerificationDemo from "./components/VerificationDemo";
import ParallaxLayer from "./components/ParallaxLayer";

/* ─── Trust feature strip data ─── */
const TRUST_FEATURES = [
  { icon: "🛡", color: "#3b82f6", bg: "rgba(59,130,246,0.14)", title: "Source-Grounded Verdicts",  desc: "Evidence from trusted & reliable sources" },
  { icon: "💡", color: "#22d3ee", bg: "rgba(34,211,238,0.14)", title: "Explainable by Design",     desc: "Transparent reasoning behind every verdict" },
  { icon: "🌐", color: "#3b82f6", bg: "rgba(59,130,246,0.14)", title: "Pakistan & Global Context", desc: "Local insights with global perspective" },
  { icon: "🔒", color: "#0ea5e9", bg: "rgba(14,165,233,0.14)", title: "Privacy-First Uploads",     desc: "Your data stays private and secure" },
  { icon: "⚖",  color: "#22c55e", bg: "rgba(34,197,94,0.14)",  title: "Independent · Non-Partisan",desc: "No bias, no agenda — just the truth" },
  { icon: "✓",  color: "#16a34a", bg: "rgba(22,163,74,0.14)",  title: "No Fabricated Evidence",    desc: "Real sources only. Always." },
];

/* ─── How it works steps ─── */
const STEPS = [
  {
    number: "01",
    title: "Upload Content",
    desc: "Paste text, upload an image or video. We support all major formats — no account required to start.",
    icon: "📤",
    accent: "#3b82f6",
    accentAlpha: "rgba(59,130,246,0.12)",
  },
  {
    number: "02",
    title: "AI Analysis",
    desc: "Our engine scans pixel patterns, metadata, language models, and known misinformation databases simultaneously.",
    icon: "🧠",
    accent: "#22d3ee",
    accentAlpha: "rgba(34,211,238,0.12)",
  },
  {
    number: "03",
    title: "Receive Verdict",
    desc: "Get a clear REAL / FAKE badge with a confidence score and a full breakdown of every signal.",
    icon: "✅",
    accent: "#22c55e",
    accentAlpha: "rgba(34,197,94,0.12)",
  },
  {
    number: "04",
    title: "Understand It",
    desc: "Ask our AI chatbot follow-up questions and explore related context without leaving the page.",
    icon: "💬",
    accent: "#a78bfa",
    accentAlpha: "rgba(167,139,250,0.12)",
  },
];

export default function HomePage() {
  return (
    <main className="relative overflow-hidden">

      {/* ══════════════════════════════════════════════
          HERO SECTION
         ══════════════════════════════════════════════ */}
      <section className="light-hero-section relative min-h-screen flex flex-col justify-start overflow-hidden">

        {/* Background grid */}
        <div className="working-grid" />

        {/* Ambient orbs — parallax via ParallaxLayer */}
        <ParallaxLayer speed={0.12} className="pointer-events-none absolute inset-0 z-0">
          <div
            className="hero-ambient-orb-a absolute rounded-full"
            style={{
              width: "700px", height: "700px",
              top: "-200px", right: "-180px",
              background: "radial-gradient(circle, rgba(59,130,246,0.14) 0%, transparent 70%)",
              filter: "blur(80px)",
            }}
          />
          <div
            className="hero-ambient-orb-b absolute rounded-full"
            style={{
              width: "500px", height: "500px",
              bottom: "0", left: "-120px",
              background: "radial-gradient(circle, rgba(34,211,238,0.08) 0%, transparent 70%)",
              filter: "blur(72px)",
            }}
          />
        </ParallaxLayer>

        {/* AI face wireframe — dark mode */}
        <ParallaxLayer speed={0.18} className="absolute inset-0 flex items-center justify-center pointer-events-none z-0 overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/sadaqat_bgremove.png"
            alt=""
            className="hero-ai-image hero-ai-float select-none"
            style={{ width: "620px", maxWidth: "52vw", marginTop: "-80px" }}
          />
        </ParallaxLayer>

        {/* AI face wireframe — light mode (right-of-centre, matching reference) */}
        <ParallaxLayer speed={0.18} className="absolute inset-0 flex items-center justify-center pointer-events-none z-0 overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/imageForLightTheme.png"
            alt=""
            className="hero-light-image hero-ai-float select-none"
            style={{ width: "470px", maxWidth: "42vw", marginLeft: "-8vw", marginTop: "-50px" }}
          />
        </ParallaxLayer>

        {/* Hero content */}
        <div className="relative z-10 mx-auto max-w-7xl w-full px-4 sm:px-6 pt-16 sm:pt-20 pb-12 grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">

          {/* Left */}
          <div className="anim-fade-up text-center lg:text-left">

            <div className="badge-themed inline-flex items-center gap-2 rounded-full border px-3 py-1 mb-6">
              <span className="badge-dot w-1.5 h-1.5 rounded-full animate-pulse shrink-0" />
              <span className="badge-text text-[10px] font-bold tracking-widest uppercase">
                Verified Intelligence
              </span>
            </div>

            <h1
              className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[color:var(--glass-text)] mb-4"
              style={{ lineHeight: 1.08 }}
            >
              <span style={{ display: "block", overflow: "hidden" }}>
                <span className="line-reveal">Tell what&apos;s real</span>
              </span>
              <span style={{ display: "block", overflow: "hidden", marginTop: "0.08em" }}>
                <em
                  className="hero-italic-line line-reveal line-reveal-d1 font-extrabold"
                  style={{ display: "block", fontFamily: "Georgia, 'Times New Roman', serif", fontStyle: "italic" }}
                >
                  from what&apos;s not.
                </em>
              </span>
            </h1>

            <div className="mb-8 max-w-lg mx-auto lg:mx-0 text-base sm:text-lg text-[color:var(--glass-muted)] leading-relaxed">
              <span style={{ display: "block", overflow: "hidden" }}>
                <span className="line-reveal line-reveal-d2">Sadaqat verifies articles, posts, and claims with a clear verdict,</span>
              </span>
              <span style={{ display: "block", overflow: "hidden" }}>
                <span className="line-reveal line-reveal-d3">a confidence score, and the sources behind every decision —</span>
              </span>
              <span style={{ display: "block", overflow: "hidden" }}>
                <span className="line-reveal line-reveal-d4">never invented evidence, never a black box.</span>
              </span>
            </div>

            <div className="anim-fade-up-d2 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 mb-5">
              <Link
                href="/signup"
                className="cta-primary-glow w-full sm:w-auto inline-flex items-center justify-center rounded-full font-bold px-6 py-3 text-sm transition-all duration-200"
              >
                Get started — it&apos;s free ↗
              </Link>
              <Link
                href="/upload/content"
                className="btn-secondary-elegant w-full sm:w-auto inline-flex items-center justify-center rounded-full border border-[color:var(--glass-border)] bg-[color:var(--glass-bg)] backdrop-blur-sm text-[color:var(--glass-text)] font-semibold px-6 py-3 text-sm transition-all duration-200"
              >
                Verify a piece of content
              </Link>
            </div>

            <p className="anim-pulse-opacity text-xs text-[color:var(--glass-muted)]">
              No credit card · 10 free verifications per day · Cancel anytime
            </p>
          </div>

          {/* Right: rotating demo card */}
          <div className="anim-fade-up-d2 w-full">
            <DemoShowcase />
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════
          VERIFICATION DEMO SECTION
         ══════════════════════════════════════════════ */}
      <section className="relative z-10 py-16 sm:py-24">

        {/* Subtle section separator glow */}
        <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-96 h-px bg-gradient-to-r from-transparent via-blue-500/40 to-transparent" />

        <div className="mx-auto max-w-7xl px-4 sm:px-6">

          {/* Heading */}
          <AnimatedSection animation="fade-up" className="text-center mb-12">
            <span className="inline-flex items-center gap-2 rounded-full border border-[color:var(--glass-border)] bg-[color:var(--glass-bg)] px-3 py-1.5 text-xs font-semibold text-[color:var(--glass-muted)] mb-4">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
              Watch it work
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[color:var(--glass-text)] mb-3">
              From claim to verdict in{" "}
              <span className="text-gradient">seconds</span>
            </h2>
            <p className="text-[color:var(--glass-muted)] max-w-xl mx-auto text-sm sm:text-base">
              See exactly how Sadaqat processes and verifies content — live, step by step.
            </p>
          </AnimatedSection>

          {/* Demo card */}
          <AnimatedSection animation="scale-in" delay={100}>
            <VerificationDemo />
          </AnimatedSection>
        </div>
      </section>

      {/* ══════════════════════════════════════════════
          HOW IT WORKS SECTION
         ══════════════════════════════════════════════ */}
      <section className="relative z-10 py-16 sm:py-24">

        <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-96 h-px bg-gradient-to-r from-transparent via-cyan-500/30 to-transparent" />

        <div className="mx-auto max-w-7xl px-4 sm:px-6">

          {/* Heading */}
          <AnimatedSection animation="fade-up" className="text-center mb-14">
            <span className="inline-flex items-center gap-2 rounded-full border border-[color:var(--glass-border)] bg-[color:var(--glass-bg)] px-3 py-1.5 text-xs font-semibold text-[color:var(--glass-muted)] mb-4">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
              Simple process
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[color:var(--glass-text)] mb-3">
              Verification in{" "}
              <span className="text-gradient">4 simple steps</span>
            </h2>
            <p className="text-[color:var(--glass-muted)] max-w-xl mx-auto text-sm sm:text-base">
              From upload to insight — explainable results in seconds.
            </p>
          </AnimatedSection>

          {/* Steps grid */}
          <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">

            {/* Connector line — desktop only */}
            <AnimatedSection animation="slide-left" className="hidden lg:block absolute top-8 left-[12.5%] right-[12.5%] pointer-events-none">
              <div className="connector-line w-full" />
            </AnimatedSection>

            {STEPS.map((step, i) => (
              <AnimatedSection
                key={step.number}
                animation="fade-up"
                delay={i * 120}
                className="flex flex-col items-center text-center"
              >
                {/* Icon circle */}
                <div
                  className="step-glow-ring relative w-16 h-16 rounded-2xl flex items-center justify-center text-2xl mb-4 border-2 transition-all duration-300"
                  style={{
                    background: step.accentAlpha,
                    borderColor: step.accent + "55",
                  }}
                >
                  {step.icon}
                  {/* Step number pill */}
                  <span
                    className="absolute -top-2 -right-2 text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center text-white"
                    style={{ background: step.accent }}
                  >
                    {i + 1}
                  </span>
                </div>

                {/* Card */}
                <div className="process-step-card glass rounded-2xl p-5 w-full border border-[color:var(--glass-border)]">
                  <h3 className="text-sm font-bold text-[color:var(--glass-text)] mb-2">{step.title}</h3>
                  <p className="text-xs leading-relaxed text-[color:var(--glass-muted)]">{step.desc}</p>
                </div>
              </AnimatedSection>
            ))}
          </div>

          {/* CTA row */}
          <AnimatedSection animation="fade-up" delay={200} className="text-center mt-12">
            <Link
              href="/working"
              className="inline-flex items-center gap-2 rounded-full border border-[color:var(--glass-border)] bg-[color:var(--glass-bg)] backdrop-blur-sm text-[color:var(--glass-text)] font-semibold px-6 py-2.5 text-sm hover:bg-white/10 transition-all duration-200"
            >
              Learn more about the process ↗
            </Link>
          </AnimatedSection>
        </div>
      </section>

      {/* ══════════════════════════════════════════════
          TRUST FEATURE STRIP
         ══════════════════════════════════════════════ */}
      <section className="trust-features-strip relative z-10">
        <div className="pointer-events-none absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-blue-500/20 to-transparent" />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
          <AnimatedSection animation="fade-up" className="text-center mb-8">
            <p className="text-xs font-bold tracking-widest uppercase text-[color:var(--glass-muted)]">
              Why trust Sadaqat
            </p>
          </AnimatedSection>
          <AnimatedSection animation="fade-up" delay={50} className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4" as="div">
            {TRUST_FEATURES.map((f, i) => (
              <div
                key={f.title}
                className={`trust-feature-card anim-scroll anim-scale-in anim-stagger-${i + 1}`}
              >
                <div className="trust-feature-icon" style={{ background: f.bg, color: f.color }}>
                  {f.icon}
                </div>
                <p className="trust-feature-title">{f.title}</p>
                <p className="trust-feature-desc">{f.desc}</p>
              </div>
            ))}
          </AnimatedSection>
        </div>
      </section>

    </main>
  );
}
