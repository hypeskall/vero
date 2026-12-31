"use client";
import { useLayoutEffect, useRef } from "react";
import { useRevolutStore } from "@/store/useRevolutStore";

type Beam = [number, number, number, number, number, number, number, number];
const horizon: Beam = [-30, 255, 100, 315, 226, 338, 418, 272];
const pair: Beam[] = [
  [-30, 203, 104, 307, 275, 309, 414, 204],
  [-30, 296, 108, 385, 272, 379, 414, 301],
];
const paths: Record<string, Beam[]> = {
  home: [horizon],
  all: [horizon],
  EUR: pair,
  points: pair,
  savings: [[-40, 416, 420, 346, 452, 246, 218, -50]],
  joint: [
    [-55, 330, 128, 305, 156, 149, -20, -50],
    [244, -50, 342, 80, 386, 94, 435, 99],
  ],
  credit: [
    [-40, 250, 270, 352, 290, 340, 350, -50],
    [196, 520, 215, 258, 291, 232, 444, 280],
  ],
  invest: [
    [-60, 259, 59, 132, 90, 116, 253, -56],
    [84, 532, 167, 441, 298, 323, 454, 164],
  ],
  crypto: [[-32, -40, 337, 71, 253, 17, 374, 480]],
  payments: [
    [-60, 110, 80, 30, 230, 95, 420, 165],
    [-40, 210, 140, 130, 290, 45, 440, 100],
  ],
  chat: [[-40, 315, 118, 362, 266, 362, 424, 318]],
  welcome: [[-40, 425, 126, 488, 274, 483, 420, 441]],
};
// Paint nested soft strokes into one small surface. No per-frame blur passes.
export function LightRays({ theme = "home" }: { theme?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const palette = useRevolutStore((s) => s.lightPalette);
  useLayoutEffect(() => {
    const canvas = ref.current!,
      ctx = canvas.getContext("2d");
    if (!ctx) return;
    const mode = window.matchMedia("(prefers-reduced-motion: reduce)");
    const scene = canvas.closest("[data-tab-scene]");
    let frame = 0,
      last = -100,
      startedAt: number | null = null,
      visible = true;
    const draw = (time: number) => {
      if (startedAt === null) startedAt = time;
      if (!mode.matches) frame = requestAnimationFrame(draw);
      if (time - last < 31 && !mode.matches) return;
      last = time;
      const elapsed = Math.max(0, time - startedAt);
      const t = mode.matches ? 0 : elapsed / 9000;
      const phase = 2 * Math.PI * t;
      const pink = theme === "points" || theme === "EUR";
      const diffuse = theme === "mist";
      const isHome = theme === "RON" || theme === "home" || theme === "all";
      const beams = paths[theme] || paths.home;
      ctx.clearRect(0, 0, 384, 600);
      ctx.globalCompositeOperation = "lighter";
      beams.forEach((b, index) => {
        const path = new Path2D();
        const drift = Math.sin(phase + index) * 6;
        path.moveTo(b[0], b[1] + drift);
        path.bezierCurveTo(
          b[2] + 2 * drift,
          b[3] - 2 * drift,
          b[4],
          b[5] + drift,
          b[6],
          b[7] - drift,
        );
        const strength =
          theme === "welcome" || theme === "chat"
            ? 0.96
            : isHome
              ? 0.78 + 0.22 * Math.cos(phase)
              : 0.5 + 0.5 * Math.cos(phase);
        // Home always starts at vivid electric royal blue (226) -> indigo/violet (262) -> cyan/teal (184) -> back to blue
        const homeHue =
          226 + 38 * Math.sin(phase * 1.0) - (Math.cos(phase) < 0 ? 18 * Math.abs(Math.cos(phase)) : 0);
        const hue =
          palette === "teal"
            ? 178
            : palette === "blue"
              ? 228
              : theme === "welcome" || theme === "chat"
                ? 230
                : theme === "payments"
                  ? 218 + 52 * Math.sin(phase + index * 2.1)
                  : pink
                    ? 285 + 17 * Math.sin(phase)
                    : theme === "crypto"
                      ? 213
                      : isHome
                        ? homeHue
                        : 211 + 36 * Math.sin(phase - 0.85);
        const gradient = ctx.createLinearGradient(0, 0, 384, 0);
        for (let i = 0; i < 5; i++) {
          const x = i / 4;
          const wave =
            theme === "welcome" || theme === "chat"
              ? 0.96
              : isHome
                ? 0.58 + 0.42 * Math.cos(phase + (0.5 - x) * 1.4)
                : 0.5 + 0.5 * Math.cos(phase + (0.5 - x) * 1.48);
          const shift =
            palette === "dynamic"
              ? theme === "credit"
                ? 42 - 66 * x
                : theme === "invest"
                  ? -42 * x
                  : 22 * x - 11
              : 0;
          gradient.addColorStop(
            x,
            `hsla(${hue + shift},100%,${isHome ? 56 : 52}%,${0.28 + 0.72 * wave})`,
          );
        }
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        function stroke(
          width: number,
          alpha: number,
          paint: CanvasGradient | string,
        ) {
          ctx!.strokeStyle = paint;
          ctx!.globalAlpha = alpha;
          ctx!.lineWidth = width;
          ctx!.stroke(path);
        }
        const intensity = diffuse
          ? 0.36
          : theme === "payments"
            ? 0.62
            : theme === "chat"
              ? 1.3
              : isHome
                ? 1.48
                : 1;
        const spread = diffuse
          ? 260
          : theme === "payments"
            ? 230 + strength * 70
            : theme === "chat"
              ? 140 + strength * 60
              : isHome
                ? 78 + strength * 185
                : 34 + strength * 179;
        for (let i = 32; i > 0; i--)
          stroke(
            spread * (i / 23) ** 1.6,
            intensity * (0.006 + 0.061 * (1 - i / 33)),
            gradient,
          );
        if (!diffuse && theme !== "payments") {
          const core = ctx.createLinearGradient(0, 0, 384, 0);
          for (let i = 0; i <= 6; i++) {
            const v =
              theme === "welcome" || theme === "chat" || isHome
                ? 0.98
                : 0.5 + 0.5 * Math.cos(phase + (0.5 - i / 6) * 1.55);
            core.addColorStop(
              i / 6,
              `rgba(244,249,255,${0.2 + 0.8 * Math.sqrt(v)})`,
            );
          }
          for (let i = 16; i > 0; i--)
            stroke(
              (theme === "chat" || isHome ? 26 + strength * 18 : 3 + strength * 35) *
                (i / 12) ** 1.65,
              theme === "chat" || isHome ? 0.135 : 0.093,
              core,
            );
        }
      });
    };
    function update() {
      cancelAnimationFrame(frame);
      if (
        !visible ||
        document.hidden ||
        scene?.getAttribute("aria-hidden") === "true"
      )
        return;
      last = -100;
      draw(performance.now());
    }
    const obs = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    obs.observe(canvas);
    const changes = new MutationObserver(update);
    if (scene) changes.observe(scene, {
      attributes: true,
      attributeFilter: ["aria-hidden"],
    });
    document.addEventListener("visibilitychange", update);
    mode.addEventListener("change", update);
    update();
    return () => {
      cancelAnimationFrame(frame);
      obs.disconnect();
      changes.disconnect();
      document.removeEventListener("visibilitychange", update);
      mode.removeEventListener("change", update);
    };
  }, [theme, palette]);
  return (
    <div className={"light-rays rays-" + theme} aria-hidden="true">
      <canvas ref={ref} width={384} height={600} />
    </div>
  );
}
