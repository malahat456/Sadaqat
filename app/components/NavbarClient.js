"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Moon, Sun, Menu, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "./SessionProvider";
import { m, AnimatePresence } from "./MotionProvider";

const navEase = [0.22, 1, 0.36, 1];

const mobileMenuVariants = {
  hidden: { opacity: 0, height: 0 },
  visible: {
    opacity: 1,
    height: "auto",
    transition: { duration: 0.28, ease: navEase },
  },
  exit: {
    opacity: 0,
    height: 0,
    transition: { duration: 0.2, ease: navEase },
  },
};

const mobileItemVariants = {
  hidden: { opacity: 0, x: -16, scale: 0.98 },
  visible: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: { duration: 0.22, ease: navEase },
  },
  exit: {
    opacity: 0,
    x: -10,
    transition: { duration: 0.15 },
  },
};

const mobileListVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.06, delayChildren: 0.04 },
  },
  exit: {
    transition: { staggerChildren: 0.03, staggerDirection: -1 },
  },
};

export default function NavbarClient() {
  const { user, sessionChecked, logout } = useSession();
  const [theme, setTheme] = useState("dark");
  const [showTick, setShowTick] = useState(true);
  const [tickCycle, setTickCycle] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  // Theme init — reads localStorage before first paint complement to the inline script
  useEffect(() => {
    const saved = localStorage.getItem("theme");
    const next =
      saved === "light" || saved === "dark"
        ? saved
        : document.documentElement.dataset.theme === "light"
          ? "light"
          : "dark";
    document.documentElement.dataset.theme = next;
    setTheme(next);
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    localStorage.setItem("theme", next);
  };

  // Tick ↔ brand name toggle
  useEffect(() => {
    const id = setInterval(() => setShowTick((p) => !p), 3000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (showTick) setTickCycle((c) => c + 1);
  }, [showTick]);

  const AnimatedTick = ({ className }) => (
    <svg key={tickCycle} className={className} width="24" height="24" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" opacity="0.35" />
      <path d="M7.5 12.2l2.7 2.7L16.8 8.3" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );

  const handleLogout = async () => {
    setMobileMenuOpen(false);
    await logout();
    router.push("/");
    router.refresh();
  };

  const guestLinks = [
    { href: "/", label: "Home" },
    { href: "/features", label: "Features" },
    { href: "/working", label: "How it Works" },
    { href: "/pricing", label: "Pricing" },
    { href: "/contact", label: "Contact" },
  ];

  const navLinks =
    user?.role === "admin"
      ? [{ href: "/admin", label: "Admin Panel" }]
      : user
        ? [{ href: "/upload", label: "Dashboard" }]
        : guestLinks;

  // Auth section — hidden until session check completes to prevent flash
  const AuthButtons = () => {
    if (!sessionChecked) {
      return <div className="h-8 w-20 rounded-full bg-gray-200/40 animate-pulse" />;
    }
    if (user) {
      return (
        <button onClick={handleLogout} className="bg-rose-500 text-white px-3 py-1 text-sm rounded-full">
          Logout
        </button>
      );
    }
    return (
      <>
        <Link href="/signup" className="nav-signup-ghost glass px-3 py-1 text-sm rounded-full text-[color:var(--glass-text)]">
          Signup
        </Link>
        <Link href="/login" className="nav-accent-bg text-white px-3 py-1 text-sm rounded-full">
          Login
        </Link>
      </>
    );
  };

  return (
    <nav className="sticky top-0 z-50 w-full glass" style={{ boxShadow: "var(--nav-shadow)" }}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex h-16 items-center justify-between">

          {/* Brand */}
          <Link href="/" className="flex items-center gap-2">
            <div className="relative h-10 w-[140px] flex items-center justify-center">
              <div className={`absolute inset-0 flex items-center justify-center transition-all duration-500 ${showTick ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-1"}`}>
                <AnimatedTick className="h-8 w-8 nav-accent-text tick-anim" />
              </div>
              <div className={`absolute inset-0 flex items-center justify-center transition-all duration-500 ${showTick ? "opacity-0 translate-y-1" : "opacity-100 translate-y-0"}`}>
                <div className="flex flex-col items-center leading-none gap-0.5">
                  <span className="text-lg font-extrabold tracking-tight text-gradient">Sadaqat</span>
                  <span className="text-[9px] font-medium text-[color:var(--glass-muted)] tracking-widest">صداقت</span>
                </div>
              </div>
            </div>
          </Link>

          {/* Desktop nav links */}
          <div className="hidden md:flex items-center gap-1 rounded-full glass px-2 py-1">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`rounded-full px-3 py-1.5 text-sm font-semibold transition ${isActive ? "nav-accent-bg text-white shadow-sm" : "text-[color:var(--glass-text)] hover:bg-white/10"}`}
                >
                  {link.label}
                </Link>
              );
            })}
          </div>

          {/* Right side */}
          <div className="flex items-center gap-2">
            <m.button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden rounded-full glass p-2 text-[color:var(--glass-text)]"
              whileTap={{ scale: 0.9 }}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            >
              <AnimatePresence mode="wait" initial={false}>
                {mobileMenuOpen ? (
                  <m.span
                    key="close"
                    initial={{ opacity: 0, rotate: -90, scale: 0.6 }}
                    animate={{ opacity: 1, rotate: 0, scale: 1 }}
                    exit={{ opacity: 0, rotate: 90, scale: 0.6 }}
                    transition={{ duration: 0.2, ease: navEase }}
                    className="block"
                  >
                    <X className="h-5 w-5" />
                  </m.span>
                ) : (
                  <m.span
                    key="menu"
                    initial={{ opacity: 0, rotate: 90, scale: 0.6 }}
                    animate={{ opacity: 1, rotate: 0, scale: 1 }}
                    exit={{ opacity: 0, rotate: -90, scale: 0.6 }}
                    transition={{ duration: 0.2, ease: navEase }}
                    className="block"
                  >
                    <Menu className="h-5 w-5" />
                  </m.span>
                )}
              </AnimatePresence>
            </m.button>
            <button onClick={toggleTheme} className="rounded-full glass p-2">
              {theme === "dark" ? <Sun /> : <Moon />}
            </button>
            <AuthButtons />
          </div>

        </div>

        {/* Mobile menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <m.div
              key="mobile-nav"
              className="md:hidden overflow-hidden"
              variants={mobileMenuVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
            >
              <m.div
                className="pb-4 pt-2 flex flex-col gap-2 border-t border-[color:var(--glass-border)] mt-1"
                variants={mobileListVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
              >
                {navLinks.map((link) => {
                  const isActive = pathname === link.href;
                  return (
                    <m.div key={link.href} variants={mobileItemVariants}>
                      <Link
                        href={link.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`block rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${isActive ? "nav-accent-bg text-white shadow-sm" : "text-[color:var(--glass-text)] hover:bg-white/10"}`}
                      >
                        {link.label}
                      </Link>
                    </m.div>
                  );
                })}
                {sessionChecked && (
                  user ? (
                    <m.div variants={mobileItemVariants}>
                      <m.button
                        type="button"
                        onClick={handleLogout}
                        whileTap={{ scale: 0.98 }}
                        className="w-full rounded-xl bg-rose-500 px-4 py-2.5 text-sm font-semibold text-white text-left shadow-sm"
                      >
                        Logout
                      </m.button>
                    </m.div>
                  ) : (
                    <>
                      <m.div variants={mobileItemVariants}>
                        <Link
                          href="/signup"
                          onClick={() => setMobileMenuOpen(false)}
                          className="block nav-signup-ghost rounded-xl glass px-4 py-2.5 text-sm font-semibold text-[color:var(--glass-text)]"
                        >
                          Signup
                        </Link>
                      </m.div>
                      <m.div variants={mobileItemVariants}>
                        <Link
                          href="/login"
                          onClick={() => setMobileMenuOpen(false)}
                          className="block rounded-xl nav-accent-bg px-4 py-2.5 text-sm font-semibold text-white shadow-sm"
                        >
                          Login
                        </Link>
                      </m.div>
                    </>
                  )
                )}
              </m.div>
            </m.div>
          )}
        </AnimatePresence>

      </div>
    </nav>
  );
}
