import Image from "next/image";
import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold text-white/80 shadow-sm backdrop-blur">
              <span className="h-2 w-2 rounded-full bg-cyan-400" />
              Get started • Sadaqat
            </div>
            <h1 className="mt-4 text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              Upload content. Get an explainable verdict.
            </h1>
            <p className="mt-3 text-sm sm:text-base text-white/75 max-w-xl">
              Verify images, videos, and text with a clear explanation you can reference and share responsibly.
            </p>

            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <Link
                href="/upload/content"
                className="inline-flex items-center justify-center rounded-xl nav-accent-bg px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-90"
              >
                Go to upload
              </Link>
              <Link
                href="/chatbot"
                className="inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white shadow-sm backdrop-blur transition hover:bg-white/10"
              >
                Open chatbot
              </Link>
            </div>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { k: "Modes", v: "Guide + Explainer" },
                { k: "Output", v: "Verdict + Confidence" },
                { k: "Goal", v: "No invented evidence" },
              ].map((s) => (
                <div key={s.k} className="glass-dark rounded-2xl p-4 shadow-sm">
                  <div className="text-xs font-semibold text-white/60">{s.k}</div>
                  <div className="mt-1 text-sm font-bold text-white">{s.v}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-dark rounded-3xl p-4 shadow-xl">
            <div className="rounded-2xl overflow-hidden">
              <Image
                src="/Globe.jpg"
                alt="Illustration"
                width={1200}
                height={700}
                className="w-full h-auto"
                priority
              />
            </div>
            <div className="mt-4 flex items-center gap-3">
              <Image
                src="/verify-logo.png"
                alt="VerifyMe logo"
                width={40}
                height={40}
              />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white">VerifyMe (Sadaqat)</div>
                <div className="text-xs text-white/70">Built for explainable verification workflows.</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
