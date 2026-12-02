"use client";

import { useState } from "react";
import MotionProvider, { m } from "../components/MotionProvider";
import { useRouter } from "next/navigation";

export default function ForgetPasswordPage() {
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [step, setStep] = useState("email");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const router = useRouter();

  const validateEmail = () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError("Please enter a valid email address.");
      return false;
    }
    return true;
  };

  const validateOtp = () => {
    if (!/^\d{6}$/.test(otp)) {
      setError("OTP must be a 6-digit number.");
      return false;
    }
    return true;
  };

  const validateNewPassword = () => {
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!passwordRegex.test(newPassword)) {
      setError("Password must be at least 8 characters long and include an uppercase letter, a lowercase letter, a number, and a special character.");
      return false;
    }
    return true;
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    if (validateEmail()) {
      try {
        const response = await fetch("/api/auth/forget-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, action: "send-otp" }),
        });
        const data = await response.json();
        setLoading(false);
        if (response.ok) {
          setStep("otp");
        } else {
          setError(data.error || "Failed to send OTP");
        }
      } catch {
        setLoading(false);
        setError("An error occurred. Please try again.");
      }
    } else {
      setLoading(false);
    }
  };

  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    if (validateOtp() && validateNewPassword()) {
      try {
        const response = await fetch("/api/auth/forget-password", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, otp, newPassword }),
        });
        const data = await response.json();
        setLoading(false);
        if (response.ok) {
          alert("Password reset successful! Redirecting to login...");
          setTimeout(() => router.push("/login"), 2000);
        } else {
          setError(data.error || "Password reset failed");
        }
      } catch {
        setLoading(false);
        setError("An error occurred. Please try again.");
      }
    } else {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setResendLoading(true);
    setError("");
    try {
      const response = await fetch("/api/auth/forget-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, action: "resend-otp" }),
      });
      const data = await response.json();
      setResendLoading(false);
      if (response.ok) {
        setError("OTP resent successfully. Check your email.");
      } else {
        setError(data.error || "Failed to resend OTP");
      }
    } catch {
      setResendLoading(false);
      setError("An error occurred while resending OTP.");
    }
  };

  return (
    <MotionProvider>
      <main className="min-h-screen flex flex-col items-center bg-transparent relative overflow-hidden">

        {/* Ambient orbs — match the standard page pattern */}
        <div className="pricing-orb pricing-orb-1 opacity-60" />
        <div className="pricing-orb pricing-orb-2 opacity-60" />

        <m.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="relative z-10 max-w-md w-full px-6 py-16 text-center"
        >
          <m.div
            whileHover={{ scale: 1.01 }}
            transition={{ type: "spring", stiffness: 200 }}
            className="glass rounded-3xl shadow-2xl shadow-black/10 p-10"
          >
            <m.h1
              initial={{ y: -20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2, duration: 0.6 }}
              className="text-3xl font-extrabold text-[color:var(--glass-text)] mb-2"
            >
              Forgot Password
            </m.h1>

            <m.p
              initial={{ y: -10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3, duration: 0.6 }}
              className="text-[color:var(--glass-muted)] mb-8 text-sm"
            >
              Reset your password to regain access 🔑
            </m.p>

            <m.form
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4, duration: 0.6 }}
              onSubmit={step === "email" ? handleEmailSubmit : handleOtpSubmit}
              className="space-y-5 text-left"
            >
              {step === "email" ? (
                <div className="relative">
                  <input
                    type="email"
                    placeholder="Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="peer w-full p-4 pt-6 rounded-xl border border-[color:var(--field-border)] bg-[color:var(--field-bg)] text-[color:var(--glass-text)] focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition duration-300 placeholder-transparent"
                  />
                  <label className="absolute left-3 top-2 text-[color:var(--glass-muted)] text-xs transition-all peer-placeholder-shown:top-4 peer-placeholder-shown:text-sm peer-placeholder-shown:text-[color:var(--glass-muted)] peer-focus:top-2 peer-focus:text-xs peer-focus:text-cyan-400 font-semibold uppercase tracking-wide">
                    Email
                  </label>
                </div>
              ) : (
                <>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Enter OTP"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      className="peer w-full p-4 pt-6 rounded-xl border border-[color:var(--field-border)] bg-[color:var(--field-bg)] text-[color:var(--glass-text)] focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition duration-300 placeholder-transparent tracking-widest text-center text-lg font-bold"
                    />
                    <label className="absolute left-3 top-2 text-[color:var(--glass-muted)] text-xs transition-all peer-placeholder-shown:top-4 peer-placeholder-shown:text-sm peer-placeholder-shown:text-[color:var(--glass-muted)] peer-focus:top-2 peer-focus:text-xs peer-focus:text-cyan-400 font-semibold uppercase tracking-wide">
                      6-digit OTP
                    </label>
                  </div>
                  <div className="relative">
                    <input
                      type="password"
                      placeholder="New Password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="peer w-full p-4 pt-6 rounded-xl border border-[color:var(--field-border)] bg-[color:var(--field-bg)] text-[color:var(--glass-text)] focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition duration-300 placeholder-transparent"
                    />
                    <label className="absolute left-3 top-2 text-[color:var(--glass-muted)] text-xs transition-all peer-placeholder-shown:top-4 peer-placeholder-shown:text-sm peer-placeholder-shown:text-[color:var(--glass-muted)] peer-focus:top-2 peer-focus:text-xs peer-focus:text-cyan-400 font-semibold uppercase tracking-wide">
                      New Password
                    </label>
                  </div>
                </>
              )}

              <m.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-[#E53935] to-rose-500 hover:opacity-90 text-white font-semibold py-3 rounded-xl transition-all duration-300 shadow-md shadow-[#E53935]/20 hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading
                  ? "Processing..."
                  : step === "email"
                  ? "Send OTP"
                  : "Reset Password"}
              </m.button>

              {step === "otp" && (
                <m.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  disabled={resendLoading}
                  onClick={handleResendOtp}
                  className="w-full mt-1 text-cyan-400 hover:text-cyan-300 text-sm font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {resendLoading ? "Resending..." : "Resend OTP"}
                </m.button>
              )}

              {error && (
                <p className="text-rose-400 text-sm text-center leading-snug">{error}</p>
              )}
            </m.form>

            <m.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6, duration: 0.6 }}
              className="mt-6 text-sm text-[color:var(--glass-muted)]"
            >
              Remember your password?{" "}
              <a href="/login" className="text-cyan-400 hover:text-cyan-300 font-semibold transition">
                Log In
              </a>
            </m.p>
          </m.div>
        </m.div>
      </main>
    </MotionProvider>
  );
}
