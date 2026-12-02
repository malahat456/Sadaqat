"use client";

import { useEffect, useMemo, useState } from "react";
import { Menu, X, Home, MessageCircle, Search, LayoutGrid } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Sidebar() {
  const [isDesktop, setIsDesktop] = useState(false);
  // "expanded" | "collapsed" | "hidden"
  const [mode, setMode] = useState("hidden");
  const pathname = usePathname();

  const menuItems = [
    { id: "dashboard", label: "Dashboard", icon: Home, href: "/upload" },
    { id: "content", label: "Content Type", icon: LayoutGrid, href: "/upload/content" },
    { id: "chatbot", label: "Chatbot", icon: MessageCircle, href: "/chatbot" },
    { id: "verification", label: "Verification", icon: Search, href: "/verification" },
  ];

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(min-width: 1024px)");
    const apply = () => {
      const desktop = mq.matches;
      setIsDesktop(desktop);
      // Desktop defaults to expanded; mobile defaults to hidden.
      setMode((prev) => {
        if (desktop) return prev === "hidden" ? "expanded" : prev;
        // If resizing down, don't keep a collapsed desktop sidebar on mobile.
        return prev === "expanded" || prev === "collapsed" ? "hidden" : prev;
      });
    };
    apply();
    mq.addEventListener?.("change", apply);
    return () => mq.removeEventListener?.("change", apply);
  }, []);

  const isExpanded = mode === "expanded";
  const isCollapsed = mode === "collapsed";
  const isHidden = mode === "hidden";
  const showAside = !isHidden;

  const toggle = () => {
    setMode((prev) => {
      if (isDesktop) {
        return prev === "expanded" ? "collapsed" : "expanded";
      }
      return prev === "hidden" ? "expanded" : "hidden";
    });
  };

  const closeMobile = () => setMode("hidden");

  const widthClasses = useMemo(() => {
    if (!showAside) return "w-0 p-0";
    if (isDesktop && isCollapsed) return "w-20 p-3";
    return "w-72 p-4";
  }, [showAside, isDesktop, isCollapsed]);

  return (
    <>
      {/* Mobile Overlay */}
      {!isDesktop && showAside && (
        <div
          className="fixed inset-0 bg-black/50 z-30"
          onClick={closeMobile}
        />
      )}

      {/* Sidebar
          - fixed + offset under navbar (prevents overlap)
          - desktop: sticky under navbar */}
      <aside
        className={`glass overflow-hidden transition-[width,padding] duration-300
          fixed left-0 top-16 h-[calc(100vh-4rem)] z-40
          lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] lg:z-40
          ${widthClasses}
        `}
        aria-label="Dashboard navigation"
      >
        <div className={`${showAside ? "opacity-100" : "opacity-0"} transition-opacity duration-200`}>
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <h2 className={`text-xl font-extrabold text-[color:var(--glass-text)] ${isDesktop && isCollapsed ? "sr-only" : ""}`}>
              Menu
            </h2>
            <div className="flex items-center gap-2">
              {/* Collapse / Expand */}
              <button
                type="button"
                onClick={toggle}
                className="rounded-xl px-2 py-2 text-[color:var(--glass-text)] hover:bg-white/10 transition"
                aria-label={isDesktop ? "Toggle sidebar collapse" : "Toggle sidebar"}
              >
                <Menu size={20} />
              </button>
              {/* Close on mobile */}
              {!isDesktop && (
                <button
                  type="button"
                  onClick={closeMobile}
                  className="rounded-xl px-2 py-2 text-[color:var(--glass-text)] hover:bg-white/10 transition"
                  aria-label="Close Sidebar"
                >
                  <X size={20} />
                </button>
              )}
            </div>
          </div>

          {/* Menu Items */}
          <nav className="space-y-2">
            {menuItems.map((item) => {
              // Strict match for dashboard to avoid highlighting it when in /upload/content
              const isActive =
                item.href === "/upload"
                  ? pathname === item.href
                  : pathname === item.href || (item.href !== "/" && pathname?.startsWith(item.href + "/"));
              const IconComponent = item.icon;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition
                    ${isActive ? "nav-accent-bg text-white" : "text-[color:var(--glass-text)] hover:bg-white/10"}
                  `}
                >
                  <IconComponent className="w-5 h-5" />
                  <span className={`${isDesktop && isCollapsed ? "hidden" : "inline"}`}>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Toggle button (only shows when sidebar is closed) */}
      {!showAside && !isDesktop && (
        <button
          onClick={toggle}
          className="fixed left-4 top-20 z-50 rounded-xl glass p-3 text-[color:var(--glass-text)] shadow-sm transition hover:bg-white/10"
          aria-label="Open Sidebar"
        >
          <Menu size={24} />
        </button>
      )}
    </>
  );
}
