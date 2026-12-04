"use client";

/**
 * ScarLayer — persistent full-screen glitch / scar effects.
 *
 * Every overlay is `position: fixed`, `pointer-events: none`, rendered
 * directly into the DOM with no wrapper mutations. Nothing here touches
 * or stacks on top of interactive UI in a way that blocks clicks.
 *
 * Layers (bottom → top, all pointer-events: none):
 *   8995 — noise canvas  (cached grain, redrawn at a low rate)
 *   8996 — oxblood bleed (random crimson radial flashes)
 *   8997 — vignette      (edge darkening, slow breathing)
 *   8998 — horizontal tear (brief clip-path jitter slices)
 *   8999 — RGB split     (two colored ghost divs, screen blend)
 *   9000 — scanlines     (fine horizontal lines, always on)
 */

import { useEffect, useRef } from "react";

// ─── timing constants (ms) ───────────────────────────────────────────────────
const NOISE_ALPHA      = 0.045;
const NOISE_TILE       = 256;
const NOISE_TILES      = 4;
const NOISE_FRAME_MS   = 100; // 10 fps is enough for quiet film grain
const REDUCED_MOTION   = "(prefers-reduced-motion: reduce)";

const JITTER_MIN   = 4_000;
const JITTER_MAX   = 10_000;
const JITTER_DUR   = 220;

const FLICKER_MIN  = 6_000;
const FLICKER_MAX  = 16_000;
const FLICKER_DUR  = 280;

const BLUR_MIN     = 9_000;
const BLUR_MAX     = 22_000;
const BLUR_DUR     = 380;

const RGB_MIN      = 3_000;
const RGB_MAX      = 8_000;
const RGB_DUR      = 150;

const BLEED_MIN    = 14_000;
const BLEED_MAX    = 30_000;
const BLEED_DUR    = 560;

// ─── helpers ─────────────────────────────────────────────────────────────────
function rand(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function prefersReducedMotion() {
  return window.matchMedia(REDUCED_MOTION).matches;
}

/** Small, reusable grain tile. Generated once instead of every frame. */
function makeNoiseTile(size: number): HTMLCanvasElement | null {
  const tile = document.createElement("canvas");
  tile.width = size;
  tile.height = size;
  const ctx = tile.getContext("2d");
  if (!ctx) return null;

  const img = ctx.createImageData(size, size);
  const data = img.data;
  for (let i = 0; i < data.length; i += 4) {
    const value = (Math.random() * 255) | 0;
    data[i] = data[i + 1] = data[i + 2] = value;
    data[i + 3] = Math.random() < 0.14 ? (Math.random() * 200) | 0 : 0;
  }
  ctx.putImageData(img, 0, 0);
  return tile;
}

/** Calls cb once after a random delay, then reschedules. Returns cleanup fn. */
function schedule(cb: () => void, min: number, max: number): () => void {
  let id: ReturnType<typeof setTimeout>;
  const run = () => { cb(); id = setTimeout(run, rand(min, max)); };
  id = setTimeout(run, rand(min, max));
  return () => clearTimeout(id);
}

/** Trigger an animation class: remove, force reflow, add, remove after dur. */
function pulse(
  el: HTMLElement | null,
  cls: string,
  dur: number,
  timers: Set<ReturnType<typeof setTimeout>>
) {
  if (!el) return;
  el.classList.remove(cls);
  void el.offsetWidth; // reflow
  el.classList.add(cls);
  const id = setTimeout(() => {
    el.classList.remove(cls);
    timers.delete(id);
  }, dur);
  timers.add(id);
}

// ─── component ───────────────────────────────────────────────────────────────
export default function ScarLayer() {
  const noiseRef   = useRef<HTMLCanvasElement>(null);
  const tearRef    = useRef<HTMLDivElement>(null);
  const bleedRef   = useRef<HTMLDivElement>(null);
  const rgbRedRef  = useRef<HTMLDivElement>(null);
  const rgbBlueRef = useRef<HTMLDivElement>(null);
  const timersRef  = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());

  // ── Noise grain ────────────────────────────────────────────────────────────
  useEffect(() => {
    const canvas = noiseRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceQuery = window.matchMedia(REDUCED_MOTION);
    let reduced = reduceQuery.matches;
    let visible = document.visibilityState === "visible";
    let raf = 0;
    let resizeRaf = 0;
    let lastDraw = 0;
    let frame = 0;

    // Small tiles are generated once, then reused as repeating patterns.
    // Keeping the canvas at CSS-pixel resolution avoids DPR-scaled cost.
    const patterns = Array.from({ length: NOISE_TILES }, () =>
      makeNoiseTile(NOISE_TILE)
    )
      .filter((tile): tile is HTMLCanvasElement => tile !== null)
      .map((tile) => ctx.createPattern(tile, "repeat"))
      .filter((pattern): pattern is CanvasPattern => pattern !== null);

    if (patterns.length === 0) return;

    const draw = (force = false) => {
      if (!force && (!visible || reduced)) return;
      ctx.globalCompositeOperation = "copy";
      ctx.fillStyle = patterns[frame % patterns.length];
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = "source-over";
      frame++;
    };

    const loop = (time: number) => {
      if (time - lastDraw >= NOISE_FRAME_MS) {
        lastDraw = time;
        draw();
      }
      raf = requestAnimationFrame(loop);
    };

    const start = () => {
      if (!raf && !reduced && visible) {
        lastDraw = 0;
        raf = requestAnimationFrame(loop);
      }
    };

    const stop = () => {
      if (!raf) return;
      cancelAnimationFrame(raf);
      raf = 0;
    };

    const resize = () => {
      canvas.width = Math.max(1, window.innerWidth);
      canvas.height = Math.max(1, window.innerHeight);
      if (!reduced) draw(true);
    };

    const onResize = () => {
      if (resizeRaf) return;
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = 0;
        resize();
      });
    };

    const onVisibility = () => {
      visible = document.visibilityState === "visible";
      if (visible && !reduced) {
        draw(true);
        start();
      } else {
        stop();
      }
    };

    const onMotion = () => {
      reduced = reduceQuery.matches;
      if (reduced) {
        stop();
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      } else {
        draw(true);
        start();
      }
    };

    resize();
    start();
    window.addEventListener("resize", onResize, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    reduceQuery.addEventListener("change", onMotion);

    return () => {
      stop();
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
      reduceQuery.removeEventListener("change", onMotion);
    };
  }, []);

  // Clear any class-removal timers that are still pending on unmount.
  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach(clearTimeout);
      timers.clear();
    };
  }, []);

  // ── Horizontal tear ────────────────────────────────────────────────────────
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const timers = timersRef.current;
    return schedule(
      () => pulse(tearRef.current, "scar-tearing", JITTER_DUR, timers),
      JITTER_MIN, JITTER_MAX
    );
  }, []);

  // ── Flicker + blur — applied to the main app wrapper ─────────────────────
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const timers = timersRef.current;
    return schedule(() => {
      const wrapper = document.getElementById("scar-wrapper");
      pulse(wrapper as HTMLElement | null, "scar-flicker", FLICKER_DUR, timers);
    }, FLICKER_MIN, FLICKER_MAX);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const timers = timersRef.current;
    return schedule(() => {
      const wrapper = document.getElementById("scar-wrapper");
      pulse(wrapper as HTMLElement | null, "scar-blur-pulse", BLUR_DUR, timers);
    }, BLUR_MIN, BLUR_MAX);
  }, []);

  // ── RGB split ──────────────────────────────────────────────────────────────
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const timers = timersRef.current;
    return schedule(() => {
      const shift = (2 + Math.random() * 6).toFixed(1) + "px";
      const r = rgbRedRef.current;
      const b = rgbBlueRef.current;
      if (!r || !b) return;
      r.style.setProperty("--scar-shift", shift);
      b.style.setProperty("--scar-shift", shift);
      r.classList.add("scar-active");
      b.classList.add("scar-active");
      const id = setTimeout(() => {
        r.classList.remove("scar-active");
        b.classList.remove("scar-active");
        timers.delete(id);
      }, RGB_DUR);
      timers.add(id);
    }, RGB_MIN, RGB_MAX);
  }, []);

  // ── Oxblood bleed ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const timers = timersRef.current;
    return schedule(
      () => pulse(bleedRef.current, "scar-bleeding", BLEED_DUR, timers),
      BLEED_MIN, BLEED_MAX
    );
  }, []);

  return (
    <>
      {/* Noise grain — z 8995 */}
      <canvas
        ref={noiseRef}
        className="scar-noise-canvas"
        aria-hidden
        style={{ opacity: NOISE_ALPHA }}
      />

      {/* Oxblood bleed — z 8996 */}
      <div ref={bleedRef} className="scar-bleed" aria-hidden />

      {/* Vignette — z 8997 */}
      <div className="scar-vignette" aria-hidden />

      {/* Horizontal tear — z 8998 */}
      <div ref={tearRef} className="scar-tear" aria-hidden />

      {/* RGB split ghost divs — z 8999 */}
      <div ref={rgbRedRef}  className="scar-rgb-red"  aria-hidden />
      <div ref={rgbBlueRef} className="scar-rgb-blue" aria-hidden />

      {/* Scanlines — z 9000 */}
      <div className="scar-scanlines" aria-hidden />
    </>
  );
}
