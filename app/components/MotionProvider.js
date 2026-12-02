"use client";

import { LazyMotion, domAnimation, m, AnimatePresence } from "framer-motion";

export { m, AnimatePresence };

export default function MotionProvider({ children }) {
  return <LazyMotion features={domAnimation}>{children}</LazyMotion>;
}

