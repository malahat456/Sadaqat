"use client";

import { usePathname } from "next/navigation";
import MotionProvider, { m, AnimatePresence } from "./MotionProvider";

const pageEase = [0.25, 0.46, 0.45, 0.94];

export function PageTransition({ children }) {
  const pathname = usePathname();

  return (
    <AnimatePresence initial={false}>
      <m.main
        key={pathname}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.2, ease: pageEase }}
        className="page-transition-main"
      >
        {children}
      </m.main>
    </AnimatePresence>
  );
}

export default function AnimatedLayout({ children }) {
  return <MotionProvider>{children}</MotionProvider>;
}
