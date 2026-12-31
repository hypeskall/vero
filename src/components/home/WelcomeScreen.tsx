"use client";
import { enabled, checkDevice } from "@/utils/deviceCheck";
import { useEffect, useState, useCallback, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useRevolutStore } from "@/store/useRevolutStore";
import { LightRays } from "@/components/ui/LightRays";
import { FaceIdIsland } from "@/components/home/FaceIdIsland";

export function WelcomeScreen({ onDone }: { onDone: () => void }) {
  const portrait = useRevolutStore((s) => s.localProfile?.photo);
  const name = useRevolutStore((s) => s.profileName);
  const [check] = useState(() => enabled());
  const [checking, setChecking] = useState(false);
  const [retry, setRetry] = useState(false);
  const reduced = useReducedMotion();
  const started = useRef(false);
  const verify = useCallback(async () => {
    setChecking(true);
    setRetry(false);
    try {
      await checkDevice();
      onDone();
    } catch {
      setRetry(true);
      setChecking(false);
    }
  }, [onDone]);
  useEffect(() => {
    if (!check || started.current) return;
    started.current = true;
    void verify();
  }, [check, verify]);
  useEffect(() => {
    if (check) return;
    const timer = window.setTimeout(onDone, reduced ? 0 : 2450);
    return () => window.clearTimeout(timer);
  }, [onDone, reduced, check]);
  return (
    <motion.section
      className="welcome-screen"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: reduced ? 1 : 1.015 }}
      transition={{ duration: reduced ? 0 : 0.38, ease: [0.22, 1, 0.36, 1] }}
      aria-label="Welcome"
    >
      <LightRays theme="welcome" />
      <strong className="launch-word">Revolut</strong>
      <FaceIdIsland />
      <motion.div
        className="welcome-identity"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.64 }}
      >
        <img src={portrait || "/profile.svg"} alt="" />
        <h1>
          Nice to see you again,{" "}
          {name
            .split(" ")[0]
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")}
        </h1>
      </motion.div>
      {check && (
        <div className="startup-check">
          <button
            disabled={checking}
            onClick={verify}
          >
            {checking
              ? "Waiting for device…"
              : retry
                ? "Try passkey again"
                : "Continue with passkey"}
          </button>
          {retry && <p role="status">Verification cancelled or unavailable</p>}
          <button disabled={checking} onClick={onDone}>
            Open without verification
          </button>
        </div>
      )}
    </motion.section>
  );
}
