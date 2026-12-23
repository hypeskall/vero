"use client";
import { useEffect, useRef } from "react";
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
  chat: [[-40, 430, 155, 506, 320, 504, 420, 446]],
  welcome: [[-40, 425, 126, 488, 274, 483, 420, 441]],
};
// Paint nested soft strokes into one small surface. No per-frame blur passes.
export function LightRays({ theme = "home" }: { theme?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const palette = useRevolutStore((s) => s.lightPalette);
  useEffect(() => {
    const canvas = ref.current!,
      ctx = canvas.getContext("2d");
    if (!ctx) return;
    const mode = window.matchMedia("(prefers-reduced-motion: reduce)");
    const scene = canvas.closest("[data-tab-scene]");
    const root = canvas.closest("main");
    let frame = 0,
      last = -100,
      visible = true;
    const draw = (time: number) => {
      if (!mode.matches && !root?.inert) frame = requestAnimationFrame(draw);
      if (time - last < 31 && !mode.matches) return;
      last = time;
      const t = mode.matches ? 0.35 : time / 8000;
      const phase = 2 * Math.PI * t;
      const pink = theme === "points" || theme === "EUR";
      const diffuse = theme === "mist";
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
          theme === "welcome" ? 0.96 : 0.5 + 0.5 * Math.cos(phase);
        const hue =
          palette === "teal"
            ? 178
            : palette === "blue"
              ? 228
              : theme === "welcome" || theme === "chat"
                ? 232
                : pink
                  ? 285 + 17 * Math.sin(phase)
                  : theme === "crypto"
                    ? 213
                    : 211 + 36 * Math.sin(phase - 0.85);
        const gradient = ctx.createLinearGradient(0, 0, 384, 0);
        for (let i = 0; i < 5; i++) {
          const x = i / 4;
          const wave =
            theme === "welcome"
              ? 0.93
              : 0.5 + 0.5 * Math.cos(phase + (0.5 - x) * 1.48);
          const shift =
            palette === "dynamic"
              ? theme === "credit"
                ? 42 - 66 * x
                : theme === "invest"
                  ? -42 * x
                  : 16 * x - 8
              : 0;
          gradient.addColorStop(
            x,
            `hsla(${hue + shift},100%,52%,${0.18 + 0.82 * wave})`,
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
        const intensity = diffuse ? 0.36 : theme === "RON" ? 1.16 : 1;
        const spread = diffuse ? 260 : (theme === "RON" ? 52 : 34) + strength * 179;
        for (let i = 32; i > 0; i--)
          stroke(
            spread * (i / 23) ** 1.6,
            intensity * (0.006 + 0.061 * (1 - i / 33)),
            gradient,
          );
        if (!diffuse) {
          const core = ctx.createLinearGradient(0, 0, 384, 0);
          for (let i = 0; i <= 6; i++) {
            const v =
              theme === "welcome"
                ? 0.93
                : 0.5 + 0.5 * Math.cos(phase + (0.5 - i / 6) * 1.55);
            core.addColorStop(
              i / 6,
              `rgba(242,248,255,${0.16 + 0.84 * Math.sqrt(v)})`,
            );
          }
          for (let i = 16; i > 0; i--)
            stroke((3 + strength * 35) * (i / 12) ** 1.65, 0.093, core);
        }
      });
    };
    function update() {
      cancelAnimationFrame(frame);
      if (
        !visible ||
        document.hidden ||
        scene?.getAttribute("aria-hidden") === "true" ||
        (root?.inert && last !== -100)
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
    for (const el of [scene, root])
      if (el)
        changes.observe(el, {
          attributes: true,
          attributeFilter: ["aria-hidden", "inert"],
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
