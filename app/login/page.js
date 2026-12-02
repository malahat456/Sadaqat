"use client";

import { useState } from "react";
import { EyeIcon, EyeSlashIcon, CheckCircleIcon, ExclamationCircleIcon } from "@heroicons/react/24/outline";
import MotionProvider, { m } from "../components/MotionProvider";
import { useRouter } from "next/navigation";
import { useSession } from "../components/SessionProvider";
import EmailInput from "../components/EmailInput";

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good Morning";
  if (h < 17) return "Good Afternoon";
  if (h < 21) return "Good Evening";
  return "Good Night";
}

/* Reusable animated tick — same as navbar version */
function ShieldTick() {
  return (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" className="shrink-0">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" className="text-cyan-400" opacity="0.35" />
      <path d="M7.5 12.2l2.7 2.7L16.8 8.3" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="text-cyan-400" />
    </svg>
  );
}

export default function LoginPage() {
  const [email,       setEmail]       = useState("");
  const [password,    setPassword]    = useState("");
  const [showPassword,setShowPassword]= useState(false);
  const [otp,         setOtp]         = useState("");
  const [step,        setStep]        = useState("form");
  const [error,       setError]       = useState("");
  const [success,     setSuccess]     = useState(null);
  const [loading,     setLoading]     = useState(false);
  const [isNewUser,   setIsNewUser]   = useState(false);
  const router   = useRouter();
  const { login } = useSession();

  const validateForm = () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) { setError("Please enter a valid email address."); return false; }
    if (password.length < 8)    { setError("Password must be at least 8 characters long."); return false; }
    return true;
  };

  const validateOtp = () => {
    if (!/^\d{6}$/.test(otp)) { setError("OTP must be a 6-digit number."); return false; }
    return true;
  };

  const handleGenerateOtp = async (e) => {
    e.preventDefault();
    setLoading(true); setError("");
    if (validateForm()) {
      const res  = await fetch("/api/auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password, action: "login" }) });
      const data = await res.json();
      setLoading(false);
      if (res.ok) {
        if (data.message.includes("OTP sent")) { setStep("otp"); setIsNewUser(false); }
        else {
          setSuccess({ greeting: getGreeting(), username: data.user?.username || "there" });
          login(data.user); router.refresh();
          setTimeout(() => router.push(data.user?.role === "admin" ? "/admin" : "/upload"), 2000);
          setEmail(""); setPassword(""); setIsNewUser(false);
        }
      } else { setIsNewUser(data.isNewUser || false); setError(data.error || "Failed to generate OTP"); }
    } else { setLoading(false); }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoading(true); setError("");
    if (validateForm()) {
      const res  = await fetch("/api/auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password, action: "login" }) });
      const data = await res.json();
      setLoading(false);
      if (res.ok) {
        if (data.message.includes("OTP sent")) { setError("Please use OTP for login."); setIsNewUser(true); }
        else {
          setSuccess({ greeting: getGreeting(), username: data.user?.username || "there" });
          login(data.user); router.refresh();
          setTimeout(() => router.push(data.user?.role === "admin" ? "/admin" : "/upload"), 2000);
          setEmail(""); setPassword(""); setIsNewUser(false);
        }
      } else { setIsNewUser(data.isNewUser || false); setError(data.error || "Login failed"); }
    } else { setLoading(false); }
  };

  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    setLoading(true); setError("");
    if (validateOtp()) {
      const res  = await fetch("/api/auth", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, otp }) });
      const data = await res.json();
      setLoading(false);
      if (res.ok) {
        setSuccess({ greeting: getGreeting(), username: data.user?.username || "there" });
        login(data.user); router.refresh();
        setTimeout(() => router.push(data.user?.role === "admin" ? "/admin" : "/upload"), 2000);
        setStep("form"); setEmail(""); setPassword(""); setOtp(""); setIsNewUser(false);
      } else { setError(data.error || "Verification failed"); }
    } else { setLoading(false); }
  };

  return (
    <MotionProvider>
      <main className="min-h-screen flex flex-col items-center bg-transparent relative overflow-hidden">

        {/* Background blobs */}
        <div className="pointer-events-none absolute top-[-80px] left-[-60px] w-[360px] h-[360px] rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="pointer-events-none absolute bottom-[-80px] right-[-60px] w-[460px] h-[460px] rounded-full bg-indigo-600/10 blur-3xl" />

        <m.div
          initial={{ opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="relative max-w-md w-full px-4 sm:px-6 py-10 sm:py-16 z-10"
        >
          <div className="glass rounded-2xl sm:rounded-3xl shadow-2xl shadow-black/30 border border-[color:var(--glass-border)] overflow-hidden">

            {/* Top accent line */}
            <div className="h-[2px] w-full bg-gradient-to-r from-cyan-400/0 via-cyan-400/60 to-cyan-400/0" />

            <div className="p-6 sm:p-10">
              {/* Brand header */}
              <m.div
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1, duration: 0.5 }}
                className="flex items-center justify-center gap-2.5 mb-7"
              >
                <ShieldTick />
                <span className="text-xl font-extrabold tracking-tight text-[color:var(--glass-text)]">
                  Sadaqat
                </span>
              </m.div>

              {/* Heading */}
              <m.div
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.18, duration: 0.55 }}
                className="text-center mb-6"
              >
                <h1 className="text-2xl sm:text-3xl font-extrabold text-[color:var(--glass-text)] leading-tight">
                  Welcome{" "}
                  <em
                    className="font-extrabold text-cyan-400"
                    style={{ fontFamily: "Georgia, 'Times New Roman', serif", fontStyle: "italic" }}
                  >
                    back.
                  </em>
                </h1>
                <p className="mt-1.5 text-sm text-[color:var(--glass-muted)]">
                  Sign in to your Sadaqat account
                </p>
              </m.div>

              {/* Form */}
              <m.form
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.28, duration: 0.5 }}
                className="space-y-5 text-left"
              >
                {step === "form" ? (
                  <>
                    <EmailInput
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="peer w-full p-4 pt-6 rounded-xl border border-[color:var(--field-border)] bg-[color:var(--field-bg)] focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/40 transition duration-300 placeholder-transparent text-[color:var(--glass-text)]"
                      labelClassName="absolute left-3 top-2 text-[color:var(--glass-muted)] text-sm transition-all peer-placeholder-shown:top-4 peer-placeholder-shown:text-base peer-placeholder-shown:text-[color:var(--glass-muted)] peer-focus:top-2 peer-focus:text-sm peer-focus:text-cyan-400"
                    />

                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="peer w-full p-4 pt-6 rounded-xl border border-[color:var(--field-border)] bg-[color:var(--field-bg)] focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/40 pr-12 transition duration-300 placeholder-transparent text-[color:var(--glass-text)]"
                      />
                      <label className="absolute left-3 top-2 text-[color:var(--glass-muted)] text-sm transition-all peer-placeholder-shown:top-4 peer-placeholder-shown:text-base peer-placeholder-shown:text-[color:var(--glass-muted)] peer-focus:top-2 peer-focus:text-sm peer-focus:text-cyan-400">
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[color:var(--glass-muted)] hover:text-cyan-400 transition-colors"
                      >
                        {showPassword ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                      </button>
                    </div>

                    <div className="flex gap-3 pt-1">
                      {isNewUser && (
                        <m.button
                          whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                          type="button" onClick={handleGenerateOtp} disabled={loading}
                          className="w-full bg-gradient-to-r from-[#E53935] to-rose-500 hover:opacity-90 text-white font-semibold py-3 rounded-xl transition-all duration-300 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                        >
                          {loading ? "Processing…" : "Generate OTP"}
                        </m.button>
                      )}
                      <m.button
                        whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                        type="button" onClick={handleLoginSubmit} disabled={loading}
                        className="w-full bg-gradient-to-r from-[#E53935] to-rose-500 hover:opacity-90 text-white font-bold py-3 rounded-xl transition-all duration-300 shadow-lg shadow-[#E53935]/20 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                      >
                        {loading ? "Processing…" : "Sign In"}
                      </m.button>
                    </div>
                  </>
                ) : (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/5 px-4 py-3 text-xs text-cyan-400">
                      OTP sent to <strong>{email}</strong>. Check your inbox.
                    </div>
                    <div className="relative">
                      <input
                        type="text"
                        placeholder="Enter OTP"
                        value={otp}
                        onChange={(e) => setOtp(e.target.value)}
                        className="peer w-full p-4 pt-6 rounded-xl border border-[color:var(--field-border)] bg-[color:var(--field-bg)] focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition duration-300 placeholder-transparent text-[color:var(--glass-text)] tracking-widest text-center text-lg font-bold"
                      />
                      <label className="absolute left-3 top-2 text-[color:var(--glass-muted)] text-sm transition-all peer-placeholder-shown:top-4 peer-placeholder-shown:text-base peer-placeholder-shown:text-[color:var(--glass-muted)] peer-focus:top-2 peer-focus:text-sm peer-focus:text-cyan-400">
                        6-digit OTP
                      </label>
                    </div>
                    <m.button
                      whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                      type="button" onClick={handleOtpSubmit} disabled={loading}
                      className="w-full bg-gradient-to-r from-[#E53935] to-rose-500 hover:opacity-90 text-white font-bold py-3 rounded-xl transition-all duration-300 shadow-lg shadow-[#E53935]/20 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                    >
                      {loading ? "Verifying…" : "Verify & Sign In"}
                    </m.button>
                    <button
                      type="button"
                      onClick={() => { setStep("form"); setOtp(""); setError(""); }}
                      className="w-full text-xs text-[color:var(--glass-muted)] hover:text-[color:var(--glass-text)] transition py-1"
                    >
                      ← Back to login
                    </button>
                  </div>
                )}

                {/* Success notification */}
                {success && (
                  <m.div
                    initial={{ opacity: 0, y: -8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    className="flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3"
                  >
                    <CheckCircleIcon className="w-5 h-5 text-emerald-400 shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-emerald-400">
                        {success.greeting}, {success.username}!
                      </p>
                      <p className="text-xs text-emerald-300/80 mt-0.5">Redirecting to your dashboard…</p>
                    </div>
                  </m.div>
                )}

                {/* Error notification */}
                {error && !success && (
                  <m.div
                    initial={{ opacity: 0, y: -8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    className="flex items-center gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3"
                  >
                    <ExclamationCircleIcon className="w-5 h-5 text-rose-400 shrink-0" />
                    <p className="text-sm font-semibold text-rose-400">{error}</p>
                  </m.div>
                )}
              </m.form>

              {/* Footer links */}
              <m.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="mt-6 text-sm text-center text-[color:var(--glass-muted)]"
              >
                Don&apos;t have an account?{" "}
                <a href="/signup" className="text-cyan-400 font-semibold hover:text-cyan-300 transition">
                  Sign Up
                </a>
              </m.p>
            </div>
          </div>

          {/* Tagline below card */}
          <p className="mt-5 text-center text-[10px] tracking-widest text-[color:var(--glass-muted)] opacity-60">
            صداقت · sincerity · truthfulness
          </p>
        </m.div>
      </main>
    </MotionProvider>
  );
}
