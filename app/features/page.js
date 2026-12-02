import Link from "next/link";
import { AlertTriangle, Newspaper, Video, MessageCircle, ArrowRight } from "lucide-react";

const features = [
  {
    title: "Anomaly Detection",
    desc: "Identifies unusual patterns in digital content to flag potential threats or inconsistencies with high accuracy.",
    icon: AlertTriangle,
    iconGradient: "from-orange-500 to-red-500",
    iconBg: "bg-orange-500/10",
  },
  {
    title: "Fake News Check",
    desc: "Analyzes news articles and social media posts to verify facts and detect misleading or fabricated information.",
    icon: Newspaper,
    iconGradient: "from-blue-500 to-cyan-500",
    iconBg: "bg-blue-500/10",
  },
  {
    title: "Deep Fake Detection",
    desc: "Uses cutting-edge AI to detect manipulated videos and images, protecting you from deceptive media.",
    icon: Video,
    iconGradient: "from-[#E53935] to-rose-500",
    iconBg: "bg-[#E53935]/10",
  },
  {
    title: "Chatbot Support",
    desc: "Provides real-time assistance and guidance through our AI chatbot to help you understand verification results.",
    icon: MessageCircle,
    iconGradient: "from-emerald-500 to-teal-500",
    iconBg: "bg-emerald-500/10",
  },
];

const capabilities = [
  { value: "3+", label: "Content Types", sub: "Text · Image · Video" },
  { value: "4", label: "Analysis Stages", sub: "Upload → Scan → Score → Explain" },
  { value: "AI", label: "Powered Verdict", sub: "With confidence score" },
];

export default function FeaturesPage() {
  return (
    <main className="min-h-screen">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12 sm:py-20">

        {/* Header */}
        <div className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[color:var(--glass-border)] bg-[color:var(--glass-bg)] px-3 py-1.5 text-xs font-semibold text-[color:var(--glass-text)] shadow-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-[#E53935] animate-pulse" />
            Sadaqat • Features
          </div>
          <h1 className="mt-5 text-4xl sm:text-5xl font-extrabold tracking-tight text-[color:var(--glass-text)] leading-tight">
            Built for modern{" "}
            <span className="text-gradient">misinformation defense</span>
          </h1>
          <p className="mt-4 text-base text-[color:var(--glass-muted)] max-w-xl mx-auto">
            Fast checks, clear explanations, and a workflow designed for real users — without the noise.
          </p>
        </div>

        {/* Capability pills */}
        <div className="mt-12 grid grid-cols-3 gap-3 sm:gap-5 max-w-2xl mx-auto">
          {capabilities.map((c) => (
            <div key={c.label} className="glass rounded-2xl p-4 sm:p-5 text-center border border-[color:var(--glass-border)]">
              <div className="text-2xl sm:text-3xl font-extrabold text-gradient leading-none">{c.value}</div>
              <div className="mt-1.5 text-xs sm:text-sm font-semibold text-[color:var(--glass-text)]">{c.label}</div>
              <div className="mt-0.5 text-[10px] sm:text-xs text-[color:var(--glass-muted)] hidden sm:block">{c.sub}</div>
            </div>
          ))}
        </div>

        {/* Feature cards */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-5">
          {features.map((f) => (
            <div
              key={f.title}
              className="group glass rounded-2xl p-7 shadow-lg border border-[color:var(--glass-border)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl"
            >
              {/* Icon */}
              <div className={`inline-flex items-center justify-center rounded-xl ${f.iconBg} p-2 mb-5`}>
                <div className={`bg-gradient-to-br ${f.iconGradient} rounded-lg p-2.5 shadow-sm`}>
                  <f.icon className="h-5 w-5 text-white" />
                </div>
              </div>

              <h3 className="text-xl font-bold text-[color:var(--glass-text)]">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[color:var(--glass-muted)]">{f.desc}</p>

              <div className="mt-5 flex items-center gap-1.5 text-xs font-semibold text-cyan-400 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                Explore <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </div>
          ))}
        </div>

        {/* CTA */}
        <div className="mt-10 glass rounded-2xl p-7 border border-[color:var(--glass-border)] shadow-lg">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="text-lg font-bold text-[color:var(--glass-text)]">Ready to verify content?</div>
              <div className="mt-1 text-sm text-[color:var(--glass-muted)]">
                Upload your content and get an explainable AI verdict in seconds.
              </div>
            </div>
            <Link
              href="/upload/content"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl nav-accent-bg px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-90"
            >
              Go to upload <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

      </div>
    </main>
  );
}
