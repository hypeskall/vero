"use client";
import { useEffect, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";

/**
 * Pure OLED Dynamic Island Face ID animation pinned to exact iPhone 15 coordinates:
 * - Screen width reference: 393pt
 * - Dynamic Island pill: 126pt x 37pt (32.06cqw x 9.41cqw) at top 11pt (2.8cqw)
 * Expands downward from the pill with zero white edge or video decode delay.
 */
export function FaceIdIsland() {
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<"pill" | "scan" | "success" | "collapse">(
    reduced ? "success" : "pill",
  );

  useEffect(() => {
    if (reduced) return;
    const t1 = window.setTimeout(() => setPhase("scan"), 120);
    const t2 = window.setTimeout(() => setPhase("success"), 1120);
    const t3 = window.setTimeout(() => setPhase("collapse"), 1820);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [reduced]);

  const expanded = phase === "scan" || phase === "success";

  return (
    <div className="faceid-island-anchor" aria-hidden="true">
      <motion.div
        className="faceid-island"
        initial={false}
        animate={
          expanded
            ? { width: "31cqw", height: "31cqw", borderRadius: "9cqw" }
            : { width: "32.06cqw", height: "9.41cqw", borderRadius: "5.1cqw" }
        }
        transition={{
          type: "spring",
          stiffness: 410,
          damping: 32,
          mass: 0.78,
        }}
      >
        <AnimatePresence mode="wait">
          {phase === "scan" && (
            <motion.div
              key="scan"
              className="faceid-ring-wrap"
              initial={{ opacity: 0, scale: 0.68 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className="faceid-aura" />
              <span className="faceid-orbit orbit-a" />
              <span className="faceid-orbit orbit-b" />
            </motion.div>
          )}
          {phase === "success" && (
            <motion.svg
              key="success"
              className="faceid-check"
              viewBox="0 0 64 64"
              fill="none"
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6 }}
              transition={{ type: "spring", stiffness: 460, damping: 24 }}
            >
              <motion.circle
                cx="32"
                cy="32"
                r="20"
                stroke="#67f578"
                strokeWidth="3.2"
                initial={{ pathLength: 0.35, opacity: 0.7 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              />
              <motion.path
                d="M23.5 32.8L29.4 38.6L41 26.5"
                stroke="#67f578"
                strokeWidth="3.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{
                  delay: 0.06,
                  duration: 0.24,
                  ease: [0.22, 1, 0.36, 1],
                }}
              />
            </motion.svg>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
