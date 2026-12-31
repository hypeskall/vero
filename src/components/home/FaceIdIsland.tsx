"use client";
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";

/**
 * Renders the user-supplied HQ Apple Face ID video (/face-id.mp4) aligned to
 * the iPhone 15 Dynamic Island with aggressive white-fringe removal.
 */
export function FaceIdIsland() {
  const reduced = useReducedMotion();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (reduced) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    const work = document.createElement("canvas");
    const wctx = work.getContext("2d", { willReadFrequently: true });
    if (!wctx) return;

    let raf = 0;
    let crop: { x: number; y: number; w: number; h: number } | null = null;

    const detectCrop = (vw: number, vh: number) => {
      work.width = vw;
      work.height = vh;
      wctx.drawImage(video, 0, 0, vw, vh);
      const data = wctx.getImageData(0, 0, vw, vh).data;
      let minX = vw,
        minY = vh,
        maxX = 0,
        maxY = 0;
      const yLimit = Math.floor(vh * 0.88);
      // Locate the centered white square first
      for (let y = 0; y < yLimit; y += 2) {
        for (let x = 0; x < vw; x += 2) {
          const i = (y * vw + x) * 4;
          if (data[i] > 220 && data[i + 1] > 220 && data[i + 2] > 220) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (maxX > minX + 40 && maxY > minY + 40) {
        // Refine to the dark squircle inside that white square so zero white border enters
        let sMinX = maxX,
          sMinY = maxY,
          sMaxX = minX,
          sMaxY = minY;
        for (let y = minY; y <= maxY; y += 2) {
          for (let x = minX; x <= maxX; x += 2) {
            const i = (y * vw + x) * 4;
            if (data[i] < 40 && data[i + 1] < 40 && data[i + 2] < 40) {
              if (x < sMinX) sMinX = x;
              if (x > sMaxX) sMaxX = x;
              if (y < sMinY) sMinY = y;
              if (y > sMaxY) sMaxY = y;
            }
          }
        }
        if (sMaxX > sMinX + 30 && sMaxY > sMinY + 30) {
          const size = Math.max(sMaxX - sMinX, sMaxY - sMinY);
          const cx = (sMinX + sMaxX) / 2;
          const cy = (sMinY + sMaxY) / 2;
          return {
            x: Math.max(0, Math.round(cx - size / 2)),
            y: Math.max(0, Math.round(cy - size / 2)),
            w: Math.min(vw, Math.round(size)),
            h: Math.min(vh, Math.round(size)),
          };
        }
        const size = Math.max(maxX - minX, maxY - minY);
        const cx = (minX + maxX) / 2;
        const cy = (minY + maxY) / 2;
        return {
          x: Math.max(0, Math.round(cx - size / 2)),
          y: Math.max(0, Math.round(cy - size / 2)),
          w: Math.min(vw, Math.round(size)),
          h: Math.min(vh, Math.round(size)),
        };
      }
      const fallback = Math.min(vw, vh) * 0.45;
      return {
        x: Math.round((vw - fallback) / 2),
        y: Math.round((vh - fallback) / 2),
        w: Math.round(fallback),
        h: Math.round(fallback),
      };
    };

    const renderFrame = () => {
      if (video.readyState >= 2 && video.videoWidth > 0) {
        if (!crop) crop = detectCrop(video.videoWidth, video.videoHeight);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(
          video,
          crop.x,
          crop.y,
          crop.w,
          crop.h,
          0,
          0,
          canvas.width,
          canvas.height,
        );
        const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const d = frame.data;
        for (let i = 0; i < d.length; i += 4) {
          const r = d[i],
            g = d[i + 1],
            b = d[i + 2];
          const isGreen = g - Math.max(r, b) > 16;
          if (isGreen) continue;
          const minC = Math.min(r, g, b);
          // Aggressively strip white & anti-aliased grey halo pixels
          if (minC > 95) {
            d[i + 3] = 0;
          } else if (minC > 42) {
            d[i + 3] = Math.round(((95 - minC) / 53) * 255);
          }
        }
        ctx.putImageData(frame, 0, 0);
        if (!ready) setReady(true);
      }
      if (!video.ended && !video.paused) {
        raf = requestAnimationFrame(renderFrame);
      }
    };

    const onPlay = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(renderFrame);
    };

    video.addEventListener("play", onPlay);
    video.addEventListener("loadeddata", renderFrame);
    void video.play().catch(() => {});

    return () => {
      cancelAnimationFrame(raf);
      video.removeEventListener("play", onPlay);
      video.removeEventListener("loadeddata", renderFrame);
    };
  }, [reduced, ready]);

  return (
    <div className="faceid-island-anchor" aria-hidden="true">
      <video
        ref={videoRef}
        src="/face-id.mp4"
        muted
        playsInline
        preload="auto"
        className="sr-only"
      />
      {!ready && <div className="faceid-pill-fallback" />}
      <canvas
        ref={canvasRef}
        width={240}
        height={240}
        className={`faceid-video-canvas ${ready ? "is-ready" : ""}`}
      />
    </div>
  );
}
