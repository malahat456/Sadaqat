"use client";

import Link from "next/link";
import MotionProvider, { m } from "../../components/MotionProvider";
import {
  DocumentTextIcon,
  PhotoIcon,
  VideoCameraIcon,
  BoltIcon,
  LockClosedIcon,
  CheckCircleIcon,
  ClockIcon,
} from "@heroicons/react/24/outline";

const TYPES = [
  {
    type:      "text",
    label:     "Text & News",
    tagline:   "Verify articles, posts, claims, and documents",
    icon:      DocumentTextIcon,
    gradient:  "from-[#E53935] to-rose-500",
    glow:      "shadow-[#E53935]/30",
    ring:      "border-[#E53935]/20 hover:border-[#E53935]/50",
    badge:     "Free · Unlimited",
    badgeCls:  "bg-emerald-500/10 border-emerald-500/20 text-emerald-400",
    available: true,
    features: [
      "News articles and blog posts",
      "Social media claims and captions",
      "Paste text or upload .txt files",
      "AI analysis + Google News cross-check",
      "Detected entities highlighted",
    ],
  },
  {
    type:      "image",
    label:     "Image",
    tagline:   "Detect AI-generated or manipulated photos",
    icon:      PhotoIcon,
    gradient:  "from-sky-500 to-cyan-500",
    glow:      "shadow-sky-500/30",
    ring:      "border-sky-500/20 hover:border-sky-500/50",
    badge:     "Live · Daily quota when signed in",
    badgeCls:  "bg-emerald-500/10 border-emerald-500/20 text-emerald-400",
    available: true,
    features: [
      "ViT + ResNet + EfficientNet ensemble detection",
      "EXIF and metadata signal blending",
      "Clear REAL vs AI-generated verdict with confidence",
      "3 image verifications per day on Free (separate counter from text)",
    ],
  },
  {
    type:      "video",
    label:     "Video",
    tagline:   "Spot deepfakes and manipulated footage",
    icon:      VideoCameraIcon,
    gradient:  "from-pink-500 to-rose-500",
    glow:      "shadow-pink-500/30",
    ring:      "border-pink-500/20 hover:border-pink-500/50",
    badge:     "Premium only",
    badgeCls:  "bg-cyan-500/10 border-cyan-500/20 text-cyan-400",
    available: false,
    comingSoon: true,
    features: [
      "Frame-by-frame deepfake analysis",
      "Audio-visual sync inconsistency detection",
      "Temporal artifact identification",
      "Exclusive to Premium plan",
    ],
  },
];

export default function ContentTypePage() {
  return (
    <MotionProvider>
      <div className="p-4 sm:p-6 max-w-5xl mx-auto w-full">

        {/* Header */}
        <m.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-8"
        >
          <Link
            href="/upload"
            className="inline-flex items-center gap-1 text-xs text-[color:var(--glass-muted)] hover:text-[color:var(--glass-text)] transition mb-4"
          >
            ← Back to Dashboard
          </Link>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-400 to-cyan-500 flex items-center justify-center shadow-lg shadow-sky-400/25">
              <BoltIcon className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[color:var(--glass-text)]">
                Choose Content Type
              </h1>
              <p className="text-sm text-[color:var(--glass-muted)] mt-0.5">
                Select what you want to verify — you&apos;ll upload or paste on the next screen.
              </p>
            </div>
          </div>
        </m.div>

        {/* Cards */}
        <div className="grid grid-cols-1 gap-5">

          {/* Text — full width, primary */}
          {TYPES.filter((t) => t.type === "text").map((card, idx) => (
            <m.div
              key={card.type}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              whileHover={{ y: -4, transition: { duration: 0.18 } }}
            >
              <Link
                href={`/upload/content/${card.type}`}
                className={`group block glass rounded-2xl border ${card.ring} p-6 transition-all duration-300 hover:shadow-xl hover:${card.glow}`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start gap-5">
                  <div className={`bg-gradient-to-br ${card.gradient} p-4 rounded-2xl shadow-lg ${card.glow} shrink-0 self-start`}>
                    <card.icon className="w-8 h-8 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 flex-wrap mb-1">
                      <h2 className="text-lg font-extrabold text-[color:var(--glass-text)]">{card.label}</h2>
                      <span className={`text-[10px] font-bold border rounded-full px-2.5 py-0.5 uppercase tracking-wide ${card.badgeCls}`}>
                        {card.badge}
                      </span>
                      <span className="ml-auto flex items-center gap-1 text-[10px] font-bold text-emerald-400">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        Available
                      </span>
                    </div>
                    <p className="text-sm text-[color:var(--glass-muted)] mb-4">{card.tagline}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2 gap-x-6">
                      {card.features.map((f) => (
                        <div key={f} className="flex items-start gap-2">
                          <CheckCircleIcon className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                          <span className="text-xs text-[color:var(--glass-muted)]">{f}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 text-sm font-bold text-cyan-400 group-hover:gap-3 transition-all duration-200 sm:self-center shrink-0">
                    Start Verifying <span>→</span>
                  </div>
                </div>
              </Link>
            </m.div>
          ))}

          {/* Image (live) + Video (coming soon) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {TYPES.filter((t) => t.type === "image").map((card, idx) => (
              <m.div
                key={card.type}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + idx * 0.1 }}
                whileHover={{ y: -4, transition: { duration: 0.18 } }}
              >
                <Link
                  href={`/upload/content/${card.type}`}
                  className={`group block glass rounded-2xl border ${card.ring} p-6 transition-all duration-300 hover:shadow-xl hover:shadow-sky-500/25`}
                >
                  <div className="flex flex-col gap-4">
                    <div className="flex items-start gap-4">
                      <div className={`bg-gradient-to-br ${card.gradient} p-3 rounded-xl shadow-lg ${card.glow} shrink-0`}>
                        <card.icon className="w-7 h-7 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <h2 className="text-base font-extrabold text-[color:var(--glass-text)]">{card.label}</h2>
                          <span className={`text-[10px] font-bold border rounded-full px-2.5 py-0.5 uppercase tracking-wide ${card.badgeCls}`}>
                            {card.badge}
                          </span>
                          <span className="ml-auto flex items-center gap-1 text-[10px] font-bold text-emerald-400">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            Available
                          </span>
                        </div>
                        <p className="text-xs text-[color:var(--glass-muted)]">{card.tagline}</p>
                      </div>
                    </div>
                    <div className="space-y-2">
                      {card.features.map((f) => (
                        <div key={f} className="flex items-start gap-2">
                          <CheckCircleIcon className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          <span className="text-xs text-[color:var(--glass-muted)]">{f}</span>
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5 text-sm font-bold text-cyan-400 group-hover:gap-3 transition-all duration-200 pt-1">
                      Start Verifying <span>→</span>
                    </div>
                  </div>
                </Link>
              </m.div>
            ))}

            {TYPES.filter((t) => t.type === "video").map((card, idx) => (
              <m.div
                key={card.type}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 + idx * 0.1 }}
              >
                <div
                  className={`relative glass rounded-2xl border ${card.ring} p-6 opacity-75 select-none`}
                >
                  <div className="absolute inset-0 rounded-2xl flex items-center justify-center z-10">
                    <div className="glass rounded-xl border border-[color:var(--glass-border)] px-4 py-2 flex items-center gap-2 shadow-lg">
                      <ClockIcon className="w-4 h-4 text-[color:var(--glass-muted)]" />
                      <span className="text-xs font-bold text-[color:var(--glass-text)]">Coming Soon</span>
                    </div>
                  </div>

                  <div className="filter blur-[1px]">
                    <div className="flex items-start gap-4 mb-4">
                      <div className={`bg-gradient-to-br ${card.gradient} p-3 rounded-xl shadow-lg ${card.glow} shrink-0`}>
                        <card.icon className="w-7 h-7 text-white" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <h2 className="text-base font-extrabold text-[color:var(--glass-text)]">{card.label}</h2>
                          <span className={`text-[10px] font-bold border rounded-full px-2.5 py-0.5 uppercase tracking-wide ${card.badgeCls}`}>
                            {card.badge}
                          </span>
                        </div>
                        <p className="text-xs text-[color:var(--glass-muted)]">{card.tagline}</p>
                      </div>
                    </div>
                    <div className="space-y-2">
                      {card.features.map((f) => (
                        <div key={f} className="flex items-start gap-2">
                          <LockClosedIcon className="w-3.5 h-3.5 text-[color:var(--glass-muted)] shrink-0 mt-0.5 opacity-50" />
                          <span className="text-xs text-[color:var(--glass-muted)] opacity-60">{f}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </m.div>
            ))}
          </div>

        </div>

        {/* Bottom info */}
        <m.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="mt-6 glass rounded-2xl border border-[color:var(--glass-border)] p-4 flex items-start gap-3"
        >
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-400 to-cyan-500 flex items-center justify-center shrink-0">
            <BoltIcon className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="text-xs font-bold text-[color:var(--glass-text)] mb-0.5">Image verification is live</p>
            <p className="text-xs text-[color:var(--glass-muted)] leading-relaxed">
              Deepfake / AI-image detection runs on the Django service in the{" "}
              <code className="text-[10px] bg-white/10 px-1 rounded">deepfake_detector</code> folder (run on port 8001 by default).
              Video analysis is still on the roadmap —{" "}
              <Link href="/pricing" className="text-sky-400 hover:text-sky-300 font-semibold underline underline-offset-2 transition">
                Standard or Premium
              </Link>{" "}
              plans include higher daily caps when you&apos;re signed in.
            </p>
          </div>
        </m.div>

      </div>
    </MotionProvider>
  );
}
