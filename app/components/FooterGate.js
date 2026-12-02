"use client";

import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";

// Lazy load Footer since it's only shown on some pages
const Footer = dynamic(() => import("./Footer"), {
  loading: () => null, // Don't show loading state for footer
});

const HIDE_FOOTER_PREFIXES = [
  "/upload",
  "/admin",
  "/verification",
  "/verificationResult",
  "/chatbot",
];

export default function FooterGate() {
  const pathname = usePathname() || "/";
  const hide = HIDE_FOOTER_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + "/"));
  if (hide) return null;
  return <Footer />;
}

