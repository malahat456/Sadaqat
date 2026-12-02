"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import MotionProvider, { m, AnimatePresence } from "../components/MotionProvider";

const STAGES = [
  { title: "Content Upload",        desc: "Your content is securely received."                            },
  { title: "Data Fetching",         desc: "Gathering real-world context for analysis."                    },
  { title: "AI Content Generation", desc: "Generating AI-driven features for comparative analysis."       },
  { title: "Analysis & Scoring",    desc: "Calculating authenticity score and confidence level."          },
];

export default function VerificationPage() {
  const [progress, setProgress] = useState(0);
  const router = useRouter();

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + 1;
      });
    }, 40);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (progress === 100) {
      const timer = setTimeout(() => router.push("/verificationResult"), 600);
      return () => clearTimeout(timer);
    }
  }, [progress, router]);

  const currentStage = Math.min(STAGES.length - 1, Math.floor((progress / 100) * STAGES.length));

  return (
    <MotionProvider>
      <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center py-8 px-4">
        <m.div
          initial={{ opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: "easeOut" }}
          className="glass rounded-2xl border border-[color:var(--glass-border)] shadow-2xl p-6 w-full max-w-md"
        >
          <h2 className="text-center text-base font-bold text-[color:var(--glass-text)] mb-6">
            Verification in Progress
          </h2>

          <div className="flex flex-col items-center mb-6">
            <div className="relative w-36 h-36 flex items-center justify-center">
              <svg className="absolute w-36 h-36 -rotate-90" viewBox="0 0 144 144">
                <circle cx="72" cy="72" r="60" stroke="rgba(148,163,184,0.15)" strokeWidth="10" fill="transparent" />
                <m.circle
                  cx="72" cy="72" r="60"
                  stroke="url(#vgrad)"
                  strokeWidth="10"
                  fill="transparent"
                  strokeDasharray={2 * Math.PI * 60}
                  strokeDashoffset={2 * Math.PI * 60 * (1 - progress / 100)}
                  strokeLinecap="round"
                  animate={{ strokeDashoffset: 2 * Math.PI * 60 * (1 - progress / 100) }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                />
                <defs>
                  <linearGradient id="vgrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#E53935" />
                    <stop offset="100%" stopColor="rgb(34,211,238)" />
                  </linearGradient>
                </defs>
              </svg>

              <div className="relative z-10 text-center px-3">
                <AnimatePresence mode="wait">
                  <m.div
                    key={currentStage}
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.85 }}
                    transition={{ duration: 0.3 }}
                  >
                    <p className="text-xl font-extrabold text-gradient">{progress}%</p>
                    <p className="text-[10px] font-semibold text-[color:var(--glass-muted)] leading-tight mt-0.5">
                      {STAGES[currentStage].title}
                    </p>
                  </m.div>
                </AnimatePresence>
              </div>
            </div>

            <div className="w-full rounded-full mt-5 overflow-hidden h-2 bg-white/10 border border-[color:var(--glass-border)]">
              <m.div
                className="h-2 rounded-full bg-gradient-to-r from-[#E53935] to-cyan-500"
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.4, ease: "easeOut" }}
              />
            </div>
          </div>

          <h3 className="text-sm font-bold text-[color:var(--glass-text)] mb-3">Verification Stages</h3>
          <div className="space-y-2">
            {STAGES.map((stage, index) => {
              const isDone    = index < currentStage;
              const isRunning = index === currentStage;
              return (
                <m.div
                  key={index}
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.15, type: "spring", stiffness: 80 }}
                  className={`rounded-xl border p-3 transition-all ${
                    isRunning ? "border-cyan-500/50 bg-cyan-500/10"
                    : isDone   ? "border-emerald-500/30 bg-emerald-500/5"
                    :            "border-[color:var(--glass-border)] bg-white/5"
                  }`}
                >
                  <div className="flex items-center gap-2.5 mb-1">
                    <m.span
                      className={`flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold shrink-0 ${
                        isDone    ? "bg-emerald-500 text-white"
                        : isRunning ? "bg-[#E53935] text-white"
                        :             "bg-white/10 text-[color:var(--glass-muted)]"
                      }`}
                      animate={isRunning ? {
                        scale: [1, 1.18, 1],
                        boxShadow: ["0 0 0 rgba(229,57,53,0)", "0 0 12px rgba(229,57,53,0.6)", "0 0 0 rgba(229,57,53,0)"],
                      } : {}}
                      transition={{ repeat: isRunning ? Infinity : 0, duration: 1.4 }}
                    >
                      {isDone ? "✓" : index + 1}
                    </m.span>
                    <p className="text-sm font-semibold text-[color:var(--glass-text)]">{stage.title}</p>
                    {isRunning && (
                      <span className="ml-auto text-[10px] font-bold text-cyan-400 animate-pulse">Running…</span>
                    )}
                  </div>
                  <p className="text-xs text-[color:var(--glass-muted)] pl-8 leading-relaxed">{stage.desc}</p>
                </m.div>
              );
            })}
          </div>
        </m.div>
      </div>
    </MotionProvider>
  );
}
