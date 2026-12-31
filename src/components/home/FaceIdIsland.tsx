"use client";
import { useReducedMotion } from "framer-motion";

/**
 * Pure GPU-composited Dynamic Island Face ID animation pinned to iPhone 15 coordinates:
 * - Screen width ref: 393pt
 * - Dynamic Island pill: 126pt x 37pt (32.06cqw x 9.41cqw) at top 11pt (2.8cqw)
 * Uses clip-path + CSS keyframes on one synchronized 2.2s timeline so it never stalls
 * or triggers layout reflow on iOS Safari WebKit.
 */
export function FaceIdIsland() {
  const reduced = useReducedMotion();

  if (reduced) {
    return (
      <div className="faceid-island-anchor" aria-hidden="true">
        <div className="faceid-island-static" />
      </div>
    );
  }

  return (
    <div className="faceid-island-anchor" aria-hidden="true">
      <div className="faceid-island-gpu">
        <div className="faceid-stage faceid-scan-stage">
          <span className="faceid-aura" />
          <span className="faceid-orbit orbit-a" />
          <span className="faceid-orbit orbit-b" />
          <span className="faceid-orbit orbit-c" />
        </div>
        <svg
          className="faceid-stage faceid-check-stage"
          viewBox="0 0 64 64"
          fill="none"
        >
          <circle
            className="faceid-check-ring"
            cx="32"
            cy="32"
            r="20"
            stroke="#67f578"
            strokeWidth="3.2"
          />
          <path
            className="faceid-check-path"
            d="M23.2 32.8L29.2 38.8L41.2 26.2"
            stroke="#67f578"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  );
}
