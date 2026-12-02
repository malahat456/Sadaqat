"use client";

import { useEffect, useState } from "react";
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
import MotionProvider, { m } from "../components/MotionProvider";
import { useRouter } from "next/navigation";
import { useSession } from "../components/SessionProvider";
import EmailInput from "../components/EmailInput";

export default function SignupPage() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [googleReady, setGoogleReady] = useState(false);
  const router = useRouter();
  const { login } = useSession();

  // Load Google Identity Services (no deps) for "Continue with Google"
  useEffect(() => {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!clientId) return;

    const existing = document.querySelector('script[data-google-identity="true"]');
    if (existing) {
      setGoogleReady(true);
      return;
    }

    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.defer = true;
    s.dataset.googleIdentity = "true";
    s.onload = () => setGoogleReady(true);
    s.onerror = () => setGoogleReady(false);
    document.head.appendChild(s);
  }, []);

  const handleGoogleSignIn = async () => {
    setError("");
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!clientId) {
      setError("Google sign-in is not configured (missing NEXT_PUBLIC_GOOGLE_CLIENT_ID).");
      return;
    }
    if (!googleReady || !window.google?.accounts?.id) {
      setError("Google sign-in is still loading. Please try again.");
      return;
    }

    try {
      setLoading(true);
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async (resp) => {
          try {
            const r = await fetch("/api/auth/google", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ credential: resp.credential }),
            });
            const data = await r.json();
            if (!r.ok) {
              throw new Error(data?.error || "Google sign-in failed");
            }
            login(data.user);
            router.refresh();
            router.push("/upload");
          } catch (e) {
            setError(e?.message || "Google sign-in failed");
          } finally {
            setLoading(false);
          }
        },
      });

      // Prompt Google sign-in popup
      window.google.accounts.id.prompt((notification) => {
        if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
          setLoading(false);
        }
      });
    } catch (e) {
      setLoading(false);
      setError(e?.message || "Google sign-in failed");
    }
  };

  const validateForm = () => {
    const usernameRegex = /^[a-zA-Z0-9_]{3,}$/;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

    if (!usernameRegex.test(username)) {
      setError("Username must be at least 3 characters long and contain only letters, numbers, or underscores.");
      return false;
    }
    if (!emailRegex.test(email)) {
      setError("Please enter a valid email address.");
      return false;
    }
    if (!passwordRegex.test(password)) {
      setError("Password must be at least 8 characters long and include an uppercase letter, a lowercase letter, a number, and a special character.");
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    if (validateForm()) {
      try {
        const response = await fetch("/api/auth/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username, email, password }),
        });
        const data = await response.json();
        console.log("API Response:", response.status, data); // Debug ke liye
        setLoading(false);
        if (response.ok) {
          setSuccess(true);
          setTimeout(() => {
            setSuccess(false);
            router.push("/login");
          }, 2000); // 2 seconds ke baad redirect
        } else {
          setError(data.error || "Signup failed");
        }
      } catch (err) {
        console.error("Fetch Error:", err);
        setLoading(false);
        setError("An error occurred. Please try again.");
      }
    } else {
      setLoading(false);
    }
  };

  return (
    <MotionProvider>
      <main className="min-h-screen flex flex-col items-center bg-transparent relative overflow-hidden">
        <m.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="max-w-md w-full px-4 sm:px-6 py-8 sm:py-16 text-center z-10"
        >
          <m.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.98 }}
            className="glass p-6 sm:p-10 rounded-2xl sm:rounded-3xl shadow-2xl"
          >
            <m.h1
              initial={{ y: -20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2, duration: 0.6 }}
              className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[color:var(--glass-text)] mb-2"
            >
              Create Account
            </m.h1>

            <m.p
              initial={{ y: -10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3, duration: 0.6 }}
              className="text-[color:var(--glass-muted)] mb-6"
            >
              Join us to start verifying content 🚀
            </m.p>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-3 rounded-lg border border-[color:var(--field-border)] bg-[color:var(--field-bg)] px-4 py-3 text-sm font-semibold text-[color:var(--glass-text)] shadow-sm transition hover:bg-white/10 disabled:opacity-60"
            >
              <span className="inline-flex h-5 w-5 items-center justify-center">
                <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
                  <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303C33.724 32.657 29.25 36 24 36c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.959 3.041l5.657-5.657C34.941 6.053 29.695 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z" />
                  <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 16.108 19.027 12 24 12c3.059 0 5.842 1.154 7.959 3.041l5.657-5.657C34.941 6.053 29.695 4 24 4 16.318 4 9.656 8.337 6.306 14.691z" />
                  <path fill="#4CAF50" d="M24 44c5.143 0 10.289-1.977 14.005-5.684l-6.463-5.308C29.66 34.758 26.999 36 24 36c-5.229 0-9.689-3.323-11.276-7.946l-6.522 5.024C9.505 39.556 16.227 44 24 44z" />
                  <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303c-.708 2.002-2.02 3.694-3.761 4.908h.002l6.463 5.308C36.86 39.268 44 35 44 24c0-1.341-.138-2.65-.389-3.917z" />
                </svg>
              </span>
              Continue with Google
            </button>

            <div className="my-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-white/40" />
              <div className="text-xs text-[color:var(--glass-muted)]">or</div>
              <div className="h-px flex-1 bg-white/40" />
            </div>

            <m.form
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4, duration: 0.6 }}
              onSubmit={handleSubmit}
              className="space-y-6 text-left"
            >
              {/* Username */}
              <div className="relative">
                <input
                  type="text"
                  placeholder="Username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="peer w-full p-4 pt-6 rounded-lg border border-[color:var(--field-border)] bg-[color:var(--field-bg)] focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition duration-300 placeholder-transparent text-[color:var(--glass-text)]"
                />
                <label className="absolute left-3 top-2 text-[color:var(--glass-muted)] text-sm transition-all peer-placeholder-shown:top-4 peer-placeholder-shown:text-base peer-placeholder-shown:text-[color:var(--glass-muted)] peer-focus:top-2 peer-focus:text-sm peer-focus:text-cyan-400">
                  Username
                </label>
              </div>

              {/* Email */}
              <EmailInput
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />

              {/* Password with Eye Icon */}
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="peer w-full p-4 pt-6 rounded-lg border border-[color:var(--field-border)] bg-[color:var(--field-bg)] focus:outline-none focus:ring-2 focus:ring-cyan-500/50 pr-12 transition duration-300 placeholder-transparent text-[color:var(--glass-text)]"
                />
                <label className="absolute left-3 top-2 text-[color:var(--glass-muted)] text-sm transition-all peer-placeholder-shown:top-4 peer-placeholder-shown:text-base peer-placeholder-shown:text-[color:var(--glass-muted)] peer-focus:top-2 peer-focus:text-sm peer-focus:text-cyan-400">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-[color:var(--glass-muted)] hover:text-cyan-400 transition-colors"
                >
                  {showPassword ? (
                    <EyeSlashIcon className="h-6 w-6" />
                  ) : (
                    <EyeIcon className="h-6 w-6" />
                  )}
                </button>
              </div>

              <m.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-[#E53935] to-rose-500 hover:from-red-600 hover:to-rose-600 text-white font-semibold py-3 rounded-lg transition-all duration-300 shadow-md hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Processing..." : "Sign Up"}
              </m.button>

              {error && <p className="text-rose-400 text-sm">{error}</p>}
              {success && <p className="text-emerald-400 text-sm">Signup successful! Redirecting to login...</p>}
            </m.form>

            <m.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6, duration: 0.6 }}
              className="mt-6 text-sm text-[color:var(--glass-muted)]"
            >
              Already have an account?{" "}
              <a href="/login" className="text-cyan-400 font-semibold hover:text-cyan-300 transition">
                Log In
              </a>
            </m.p>
          </m.div>
        </m.div>
      </main>
    </MotionProvider>
  );
}