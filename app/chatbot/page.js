import ChatWidget from "../../components/ChatWidget";
import Link from "next/link";

export default function ChatPage() {
  return (
    <main className="min-h-screen bg-transparent">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: intro + quick actions */}
          <section className="lg:col-span-5">
            <div className="glass rounded-3xl p-6 sm:p-7 shadow-xl">
              <div className="text-sm font-semibold text-[color:var(--glass-text)]">
                VerifyBot (Sadaqat)
              </div>
              <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-[color:var(--glass-text)]">
                Explainable verification chatbot
              </h1>
              <p className="mt-3 text-sm text-[color:var(--glass-muted)]">
                Ask for guidance before verification, or explanations after you get a result.
              </p>

              <div className="mt-5 flex flex-col sm:flex-row gap-2">
                <Link
                  href="/upload/content"
                  className="inline-flex items-center justify-center rounded-xl nav-accent-bg px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-90"
                >
                  Upload to verify
                </Link>
                <Link
                  href="/verificationResult"
                  className="inline-flex items-center justify-center rounded-xl border border-[color:var(--field-border)] bg-[color:var(--field-bg)] px-4 py-2.5 text-sm font-semibold text-[color:var(--glass-text)] shadow-sm hover:bg-white/10"
                >
                  View latest result
                </Link>
              </div>

              <div className="mt-5 rounded-2xl border border-[color:var(--glass-border)] bg-white/5 p-4 text-sm text-[color:var(--glass-muted)]">
                Tip: In Guide mode, choose <span className="font-semibold text-[color:var(--glass-text)]">Text</span>,{" "}
                <span className="font-semibold text-[color:var(--glass-text)]">Image</span>, or{" "}
                <span className="font-semibold text-[color:var(--glass-text)]">Video</span>.
              </div>
            </div>
          </section>

          {/* Right: embedded chat (no fixed overlay) */}
          <section className="lg:col-span-7">
            <div className="h-[75vh] min-h-[560px]">
              <ChatWidget variant="embedded" />
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
