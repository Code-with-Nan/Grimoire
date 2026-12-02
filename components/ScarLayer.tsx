"use client";

/**
 * ScarLayer — persistent full-screen glitch / scar effects.
 *
 * Every overlay is `position: fixed`, `pointer-events: none`, rendered
 * directly into the DOM with no wrapper mutations. Nothing here touches
 * or stacks on top of interactive UI in a way that blocks clicks.
 *
 * Layers (bottom → top, all pointer-events: none):
 *   8995 — noise canvas  (static grain, redrawn every frame)
 *   8996 — oxblood bleed (random crimson radial flashes)
 *   8997 — vignette      (edge darkening, slow breathing)
 *   8998 — horizontal tear (brief clip-path jitter slices)
 *   8999 — RGB split     (two colored ghost divs, screen blend)
 *   9000 — scanlines     (fine horizontal lines, always on)
 */

import { useEffect, useRef } from "react";

// ─── timing constants (ms) ───────────────────────────────────────────────────
const NOISE_ALPHA  = 0.045;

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

/** Calls cb once after a random delay, then reschedules. Returns cleanup fn. */
function schedule(cb: () => void, min: number, max: number): () => void {
  let id: ReturnType<typeof setTimeout>;
  const run = () => { cb(); id = setTimeout(run, rand(min, max)); };
  id = setTimeout(run, rand(min, max));
  return () => clearTimeout(id);
}

/** Trigger an animation class: remove, force reflow, add, remove after dur. */
function pulse(el: HTMLElement | null, cls: string, dur: number) {
  if (!el) return;
  el.classList.remove(cls);
  void el.offsetWidth; // reflow
  el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), dur);
}

// ─── component ───────────────────────────────────────────────────────────────
export default function ScarLayer() {
  const noiseRef   = useRef<HTMLCanvasElement>(null);
  const tearRef    = useRef<HTMLDivElement>(null);
  const bleedRef   = useRef<HTMLDivElement>(null);
  const rgbRedRef  = useRef<HTMLDivElement>(null);
  const rgbBlueRef = useRef<HTMLDivElement>(null);
  const rafRef     = useRef<number>(0);
  const frameRef   = useRef(0);

  // ── Noise grain ────────────────────────────────────────────────────────────
  useEffect(() => {
    const canvas = noiseRef.current;
    if (!canvas) return;

    const resize = () => {
      canvas.width  = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const draw = () => {
      frameRef.current++;
      const { width, height } = canvas;
      const img = ctx.createImageData(width, height);
      const d   = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const v = (Math.random() * 255) | 0;
        d[i] = d[i+1] = d[i+2] = v;
        d[i+3] = Math.random() < 0.14 ? (Math.random() * 200) | 0 : 0;
      }
      ctx.putImageData(img, 0, 0);
      rafRef.current = requestAnimationFrame(draw);
    };
    rafRef.current = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", resize);
    };
  }, []);

  // ── Horizontal tear ────────────────────────────────────────────────────────
  useEffect(() => {
    return schedule(
      () => pulse(tearRef.current, "scar-tearing", JITTER_DUR),
      JITTER_MIN, JITTER_MAX
    );
  }, []);

  // ── Flicker + blur — applied to the main app wrapper ─────────────────────
  useEffect(() => {
    return schedule(() => {
      const wrapper = document.getElementById("scar-wrapper");
      pulse(wrapper as HTMLElement | null, "scar-flicker", FLICKER_DUR);
    }, FLICKER_MIN, FLICKER_MAX);
  }, []);

  useEffect(() => {
    return schedule(() => {
      const wrapper = document.getElementById("scar-wrapper");
      pulse(wrapper as HTMLElement | null, "scar-blur-pulse", BLUR_DUR);
    }, BLUR_MIN, BLUR_MAX);
  }, []);

  // ── RGB split ──────────────────────────────────────────────────────────────
  useEffect(() => {
    return schedule(() => {
      const shift = (2 + Math.random() * 6).toFixed(1) + "px";
      const r = rgbRedRef.current;
      const b = rgbBlueRef.current;
      if (!r || !b) return;
      r.style.setProperty("--scar-shift", shift);
      b.style.setProperty("--scar-shift", shift);
      r.classList.add("scar-active");
      b.classList.add("scar-active");
      setTimeout(() => {
        r.classList.remove("scar-active");
        b.classList.remove("scar-active");
      }, RGB_DUR);
    }, RGB_MIN, RGB_MAX);
  }, []);

  // ── Oxblood bleed ──────────────────────────────────────────────────────────
  useEffect(() => {
    return schedule(
      () => pulse(bleedRef.current, "scar-bleeding", BLEED_DUR),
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
