"use client";

import Link from "next/link";
import { useState, useEffect, useRef } from "react";

/* ── SVG Icons ── */
const ShieldLockIcon = ({ color }) => (
  <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
    <path d="M18 3L6 8v10c0 7.7 5.1 14.9 12 17 6.9-2.1 12-9.3 12-17V8L18 3z" stroke={color} strokeWidth="1.8" fill="none"/>
    <rect x="13" y="16" width="10" height="8" rx="1.5" stroke={color} strokeWidth="1.6" fill="none"/>
    <path d="M15 16v-2a3 3 0 016 0v2" stroke={color} strokeWidth="1.6" strokeLinecap="round"/>
  </svg>
);
const BrainIcon = ({ color }) => (
  <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
    <path d="M13 10c-3.3 0-6 2.7-6 6 0 2 1 3.8 2.5 4.8C9 22 9 23 9.5 24c.7 1.5 2.2 2.5 4 2.5h.5v-2h-.5c-1.1 0-2-.9-2-2 0-.4.1-.8.3-1.1l.7-1.2-1.3-.7C9.9 19 9 17.6 9 16c0-2.2 1.8-4 4-4 .5 0 .9.1 1.3.2L15 12.6C14.4 10.7 13 10 13 10zm10 0s-1.4.7-2 2.6l.7-.4c.4-.1.8-.2 1.3-.2 2.2 0 4 1.8 4 4 0 1.6-.9 3-2.3 3.7l-1.3.7.7 1.2c.2.3.3.7.3 1.1 0 1.1-.9 2-2 2h-.4v2h.4c1.8 0 3.3-1 4-2.5.5-1 .5-2 0-3.2C27 19.8 28 18 28 16c0-3.3-2.7-6-6-6z" fill={color}/>
    <line x1="18" y1="11" x2="18" y2="27" stroke={color} strokeWidth="1.5" strokeDasharray="2 2"/>
  </svg>
);
const CheckBadgeIcon = ({ color }) => (
  <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
    <path d="M18 4l3.5 3.2L26 6l1.5 4.3L32 13l-1.8 4L32 21l-4.5 2.7L26 28l-4.5-1.2L18 30l-3.5-3.2L10 28l-1.5-4.3L4 21l1.8-4L4 13l4.5-2.7L10 6l4.5 1.2z" stroke={color} strokeWidth="1.8" fill="none"/>
    <path d="M13 18l3.5 3.5L23 14" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);
const GlobeIcon = ({ color }) => (
  <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
    <circle cx="18" cy="18" r="12" stroke={color} strokeWidth="1.8"/>
    <ellipse cx="18" cy="18" rx="5" ry="12" stroke={color} strokeWidth="1.5"/>
    <line x1="6" y1="18" x2="30" y2="18" stroke={color} strokeWidth="1.5"/>
    <line x1="8" y1="13" x2="28" y2="13" stroke={color} strokeWidth="1.2"/>
    <line x1="8" y1="23" x2="28" y2="23" stroke={color} strokeWidth="1.2"/>
  </svg>
);
const ShieldCheckBig = () => (
  <svg width="52" height="52" viewBox="0 0 52 52" fill="none">
    <path d="M26 4L8 12v14c0 11 7.7 21.3 18 24 10.3-2.7 18-13 18-24V12L26 4z" stroke="url(#sg)" strokeWidth="2" fill="none"/>
    <path d="M18 26l6 6 10-12" stroke="url(#sg)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
    <defs>
      <linearGradient id="sg" x1="8" y1="4" x2="44" y2="48" gradientUnits="userSpaceOnUse">
        <stop stopColor="#22d3ee"/>
        <stop offset="1" stopColor="#3b82f6"/>
      </linearGradient>
    </defs>
  </svg>
);

const FEATURES = [
  { Icon: ShieldLockIcon, color: "#22d3ee", title: "Privacy First",       desc: "Your data stays private and secure.",             lineColor: "#22d3ee" },
  { Icon: BrainIcon,      color: "#22d3ee", title: "AI Powered",           desc: "Advanced models for accurate verification.",      lineColor: "#22d3ee" },
  { Icon: CheckBadgeIcon, color: "#22c55e", title: "Non-Partisan",         desc: "No bias, no agenda — just the truth.",            lineColor: "#22c55e" },
  { Icon: GlobeIcon,      color: "#a855f7", title: "Global Perspective",   desc: "Local insights with global context.",             lineColor: "#a855f7" },
];

const SOCIALS = [
  {
    label: "Twitter",
    href: "https://twitter.com",
    icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.73-8.835L1.254 2.25H8.08l4.253 5.622zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>,
    color: "#1d9bf0",
  },
  {
    label: "LinkedIn",
    href: "https://linkedin.com",
    icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>,
    color: "#0a66c2",
  },
  {
    label: "GitHub",
    href: "https://github.com",
    icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z"/></svg>,
    color: "#e2e8f0",
  },
  {
    label: "YouTube",
    href: "https://youtube.com",
    icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>,
    color: "#ff0000",
  },
  {
    label: "Email",
    href: "mailto:support@sadaqat.pk",
    icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 7l10 7 10-7"/></svg>,
    color: "#22d3ee",
  },
];

/* ── Animated scroll-reveal hook ── */
function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { el.classList.add("footer-revealed"); obs.disconnect(); } },
      { threshold: 0.12 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return ref;
}

export default function Footer() {
  const [email, setEmail] = useState("");
  const brandRef   = useReveal();
  const featureRef = useReveal();
  const contactRef = useReveal();
  const circuitRef = useReveal();
  const bottomRef  = useReveal();

  return (
    <footer className="footer-root w-full overflow-hidden">

      {/* ── Rainbow top border ── */}
      <div className="footer-gradient-bar" />

      {/* ══ Main content ══ */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-12 pb-0">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] gap-0 lg:gap-0 items-start">

          {/* ── LEFT: Brand ── */}
          <div ref={brandRef} className="footer-section-reveal pr-0 lg:pr-10 pb-10 lg:pb-0">

            {/* Logo + name */}
            <div className="flex items-center gap-3 mb-3">
              <div className="footer-shield-logo">
                <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                  <path d="M14 2L4 6.5v7.5c0 6.5 4.3 12.6 10 14.5 5.7-1.9 10-8 10-14.5V6.5L14 2z" stroke="url(#fl)" strokeWidth="1.6" fill="url(#flf)"/>
                  <path d="M9 14l3.5 3.5L19 10" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <defs>
                    <linearGradient id="fl" x1="4" y1="2" x2="24" y2="28" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#22d3ee"/><stop offset="1" stopColor="#3b82f6"/>
                    </linearGradient>
                    <linearGradient id="flf" x1="4" y1="2" x2="24" y2="28" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#22d3ee" stopOpacity="0.15"/><stop offset="1" stopColor="#3b82f6" stopOpacity="0.15"/>
                    </linearGradient>
                  </defs>
                </svg>
              </div>
              <span className="footer-brand-name">
                Sada<span className="footer-brand-accent">qat</span>
              </span>
            </div>

            <p className="footer-tagline">AI-Powered Fact Verification<br/>for Digital Pakistan</p>

            {/* Cyan divider */}
            <div className="footer-divider-line" />

            <p className="footer-brand-desc">
              Verifying the truth. Protecting Pakistan.<br/>
              Building a digital world based on trust,<br/>
              transparency and verified intelligence.
            </p>

            {/* Social icons */}
            <div className="flex gap-2.5 mt-6 flex-wrap">
              {SOCIALS.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="footer-social-box"
                  style={{ "--social-color": s.color }}
                >
                  {s.icon}
                </a>
              ))}
            </div>
          </div>

          {/* ── CENTER: Feature columns with dividers ── */}
          <div ref={featureRef} className="footer-section-reveal footer-section-reveal-d1 border-y lg:border-y-0 lg:border-x border-[rgba(59,130,246,0.15)] py-10 lg:py-0 lg:px-8">
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-4 gap-0">
              {FEATURES.map((f, i) => (
                <div
                  key={f.title}
                  className={`footer-feature-col ${i < FEATURES.length - 1 ? "border-r border-[rgba(59,130,246,0.15)]" : ""}`}
                  style={{ "--fcol": f.color }}
                >
                  <div className="footer-feature-icon-wrap">
                    <f.Icon color={f.color} />
                  </div>
                  <p className="footer-feature-title" style={{ color: f.color }}>{f.title}</p>
                  <p className="footer-feature-desc">{f.desc}</p>
                  <div className="footer-feature-underline" style={{ background: f.lineColor }} />
                </div>
              ))}
            </div>
          </div>

          {/* ── RIGHT: Newsletter + Contact ── */}
          <div ref={contactRef} className="footer-section-reveal footer-section-reveal-d2 pl-0 lg:pl-10 pt-10 lg:pt-0">

            {/* Stay Informed */}
            <div className="flex items-start gap-3 mb-2">
              <div className="footer-contact-icon-box">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#22d3ee" strokeWidth="2" strokeLinecap="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 7l10 7 10-7"/></svg>
              </div>
              <div>
                <p className="footer-contact-heading" style={{ color: "#22d3ee" }}>Stay Informed</p>
                <p className="footer-contact-sub">Subscribe to our newsletter for updates and research insights.</p>
              </div>
            </div>

            {/* Email form */}
            <form className="flex gap-2 mb-5 mt-3" onSubmit={(e) => e.preventDefault()}>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="footer-nl-input"
              />
              <button type="submit" className="footer-nl-btn" aria-label="Subscribe">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
                </svg>
              </button>
            </form>

            <div className="footer-contact-divider" />

            {/* Need Help */}
            <div className="flex items-start gap-3 mt-4">
              <div className="footer-contact-icon-box">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#22d3ee" strokeWidth="2" strokeLinecap="round"><path d="M3 18v-6a9 9 0 0118 0v6"/><path d="M21 19a2 2 0 01-2 2h-1a2 2 0 01-2-2v-3a2 2 0 012-2h3zM3 19a2 2 0 002 2h1a2 2 0 002-2v-3a2 2 0 00-2-2H3z"/></svg>
              </div>
              <div>
                <p className="footer-contact-heading" style={{ color: "#22d3ee" }}>Need Help?</p>
                <p className="footer-contact-sub mb-3">We&apos;re here to help you.</p>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 footer-contact-detail">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 7l10 7 10-7"/></svg>
                    support@sadaqat.pk
                  </div>
                  <div className="flex items-center gap-2 footer-contact-detail">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z"/></svg>
                    +92 300 1234567
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ══ Circuit Decoration Strip ══ */}
        <div ref={circuitRef} className="footer-circuit-wrap footer-section-reveal footer-section-reveal-d3">

          {/* Circuit SVG lines */}
          <svg className="footer-circuit-svg footer-circuit-left" viewBox="0 0 500 60" fill="none" preserveAspectRatio="none">
            <path d="M500 30 H320 L300 10 H240 L220 30 H140 L120 50 H60 L40 30 H0" stroke="url(#cl)" strokeWidth="1.5" strokeDasharray="6 3" className="circuit-dash"/>
            <circle cx="320" cy="30" r="3" fill="#22d3ee" opacity="0.8"/>
            <circle cx="240" cy="10" r="2.5" fill="#3b82f6" opacity="0.7"/>
            <circle cx="140" cy="30" r="3" fill="#22d3ee" opacity="0.8"/>
            <circle cx="60" cy="50" r="2" fill="#3b82f6" opacity="0.6"/>
            <defs>
              <linearGradient id="cl" x1="500" y1="0" x2="0" y2="0" gradientUnits="userSpaceOnUse">
                <stop stopColor="#22d3ee" stopOpacity="0.9"/>
                <stop offset="1" stopColor="#22d3ee" stopOpacity="0"/>
              </linearGradient>
            </defs>
          </svg>

          {/* Center shield */}
          <div className="footer-circuit-center">
            <div className="footer-circuit-shield">
              <ShieldCheckBig />
            </div>
            <p className="footer-circuit-heading">
              Trusted.{" "}
              <span style={{ color: "#22d3ee" }}>Transparent.</span>{" "}
              <span style={{ color: "#22d3ee" }}>Intelligent.</span>
            </p>
            <p className="footer-circuit-sub">
              Every verification is powered by AI<br/>and human-verified sources.
            </p>
          </div>

          {/* Circuit SVG lines right */}
          <svg className="footer-circuit-svg footer-circuit-right" viewBox="0 0 500 60" fill="none" preserveAspectRatio="none">
            <path d="M0 30 H180 L200 10 H260 L280 30 H360 L380 50 H440 L460 30 H500" stroke="url(#cr)" strokeWidth="1.5" strokeDasharray="6 3" className="circuit-dash"/>
            <circle cx="180" cy="30" r="3" fill="#22d3ee" opacity="0.8"/>
            <circle cx="260" cy="10" r="2.5" fill="#3b82f6" opacity="0.7"/>
            <circle cx="360" cy="30" r="3" fill="#22d3ee" opacity="0.8"/>
            <circle cx="440" cy="50" r="2" fill="#3b82f6" opacity="0.6"/>
            <defs>
              <linearGradient id="cr" x1="0" y1="0" x2="500" y2="0" gradientUnits="userSpaceOnUse">
                <stop stopColor="#22d3ee" stopOpacity="0.9"/>
                <stop offset="1" stopColor="#22d3ee" stopOpacity="0"/>
              </linearGradient>
            </defs>
          </svg>
        </div>

        {/* ══ Bottom Bar ══ */}
        <div ref={bottomRef} className="footer-bottom-box footer-section-reveal footer-section-reveal-d4 mb-6">
          <div className="footer-bottom-inner">

            {/* Left: Pakistan flag + text */}
            <div className="footer-bottom-left">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/pakistan%20flag.png" alt="Pakistan" className="footer-pk-flag" />
              <div>
                <p className="footer-pk-title">Made in Pakistan</p>
                <p className="footer-pk-sub">For a Stronger Digital Future</p>
              </div>
            </div>

            {/* Center: copyright */}
            <div className="footer-bottom-center">
              <p className="footer-bottom-copy">© {new Date().getFullYear()} Sadaqat. All rights reserved.</p>
              <p className="footer-bottom-copy2">
                Empowering{" "}
                <span style={{ color: "#22d3ee", fontWeight: 600 }}>Digital Pakistan</span>
                {" "}with Verified Intelligence
              </p>
            </div>

            {/* Right: trust badges */}
            <div className="footer-bottom-right">
              {[
                { icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#22d3ee" strokeWidth="1.8"><path d="M12 2L4 6v6c0 5.5 3.4 10.7 8 12.3 4.6-1.6 8-6.8 8-12.3V6L12 2z"/><path d="M9 12l2.5 2.5L15 9" stroke="#22d3ee" strokeWidth="2"/></svg>, label: "Secure", sub: "& Reliable" },
                { icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 20v-1a6 6 0 0112 0v1"/><path d="M17 11l2 2 4-4" stroke="#22c55e" strokeWidth="2"/></svg>, label: "Trusted by", sub: "Institutions" },
                { icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#a855f7" strokeWidth="1.8"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>, label: "100%", sub: "Secure" },
              ].map((b) => (
                <div key={b.label} className="footer-trust-item">
                  <div className="footer-trust-icon">{b.icon}</div>
                  <div>
                    <p className="footer-trust-label">{b.label}</p>
                    <p className="footer-trust-sub">{b.sub}</p>
                  </div>
                </div>
              ))}
            </div>

          </div>
        </div>
      </div>
    </footer>
  );
}
