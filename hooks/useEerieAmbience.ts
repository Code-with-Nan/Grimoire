"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const LS_KEY = "grimoire:eerieSound";
const SRC = "/Kallu.wav"; // assets/Kallu.wav served from /public

// Calm baseline (low volume). Distorted mode is NOT louder than calm.
const CALM_GAIN = 0.4;
const STRESSED_GAIN = 0.3; // slightly reduced in distorted mode for ear safety
const NOISE_CALM = 0.0;
const NOISE_STRESSED = 0.06; // low; not harsh
const DISTORTION_CALM = 0;
const DISTORTION_STRESSED = 70; // WaveShaper amount
const GLITCH_MIN_MS = 60_000; // ~1 minute
const GLITCH_MAX_MS = 23 * 60 * 60 * 1000; // ~23 hours
const RESULTS_DISTORT_MS = 4000;

// Custom event fired by StudyMode results (pass OR failed) to distort the music.
export const STUDY_RESULTS_EVENT = "grimoire:study-results";

type AudioCtor = typeof AudioContext;

function makeDistortionCurve(amount: number): Float32Array<ArrayBuffer> {
  const n = 44100;
  const curve = new Float32Array(new ArrayBuffer(n * 4));
  const k = amount;
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = k === 0 ? x : ((3 + k) * x) / (Math.PI + k * Math.abs(x));
  }
  return curve;
}

function makeNoise(ctx: AudioContext): AudioBufferSourceNode {
  const len = Math.floor(ctx.sampleRate * 2);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  return src;
}

/**
 * Background ambience using `kallu.wav` (assets/Kallu.wav → /public/Kallu.wav).
 * - Calm looped low-volume baseline via Web Audio (`createMediaElementSource`).
 * - **Study results (pass OR failed):** `STUDY_RESULTS_EVENT` → distorted + noise, then back to calm.
 *   (NOT actually ear-piercing; safe caps + limiter; see notes.)
 * - **Random breaks:** brief distortion glitch then continue, at random intervals (~1 min … ~23 h).
 * - Gesture start (autoplay policy), mute toggle, persisted, cleanup on unmount.
 * NOTE: cannot honor literal "ear-deafening" safely; distortion + noise + NOT louder + compressor.
 */
export function useEerieAmbience() {
  const ctxRef = useRef<AudioContext | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const masterRef = useRef<GainNode | null>(null);
  const distortionRef = useRef<WaveShaperNode | null>(null);
  const noiseGainRef = useRef<GainNode | null>(null);
  const noiseRef = useRef<AudioBufferSourceNode | null>(null);
  const startedRef = useRef(false);
  const modeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const glitchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Start from the server-safe default, then load the persisted preference after
  // mount so the server and first client render stay identical.
  const [muted, setMuted] = useState(false);
  const mutedRef = useRef(muted);
  useEffect(() => {
    let stored = false;
    try {
      stored = localStorage.getItem(LS_KEY) === "1";
    } catch {
      // Storage can be unavailable; keep the unmuted default.
    }
    mutedRef.current = stored;
    setMuted(stored);
  }, []);
  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  const ramp = useCallback((param: AudioParam, value: number, ctx: AudioContext, t = 0.25) => {
    param.cancelScheduledValues(ctx.currentTime);
    param.linearRampToValueAtTime(value, ctx.currentTime + t);
  }, []);

  // ── distorted vs calm ──
  const applyMode = useCallback(
    (stressed: boolean) => {
      const ctx = ctxRef.current;
      const master = masterRef.current;
      const distortion = distortionRef.current;
      const noiseGain = noiseGainRef.current;
      if (!ctx || !master || !distortion || !noiseGain) return;
      if (mutedRef.current) return;
      distortion.curve = makeDistortionCurve(stressed ? DISTORTION_STRESSED : DISTORTION_CALM);
      ramp(master.gain, stressed ? STRESSED_GAIN : CALM_GAIN, ctx);
      ramp(noiseGain.gain, stressed ? NOISE_STRESSED : NOISE_CALM, ctx);
    },
    [ramp]
  );

  const setStressed = useCallback(
    (on: boolean, autoRestoreMs?: number) => {
      applyMode(on);
      if (modeTimerRef.current) clearTimeout(modeTimerRef.current);
      if (on && autoRestoreMs != null) {
        modeTimerRef.current = setTimeout(() => applyMode(false), autoRestoreMs);
      }
    },
    [applyMode]
  );

  // brief distortion "glitch" then continue
  const triggerGlitch = useCallback(() => {
    if (mutedRef.current) return;
    applyMode(true);
    if (modeTimerRef.current) clearTimeout(modeTimerRef.current);
    modeTimerRef.current = setTimeout(() => applyMode(false), gsapRandom(220, 650));
  }, [applyMode]);

  // ── random breaks, irregular: ~1 min … ~23 h ──
  const scheduleRandomGlitch = useCallback(function sched() {
    const wait = gsapRandom(GLITCH_MIN_MS, GLITCH_MAX_MS);
    glitchTimerRef.current = setTimeout(() => {
      triggerGlitch();
      sched(); // reschedule with a fresh random delay
    }, wait);

  }, [triggerGlitch]);

  // ── build graph + element ──
  const ensureGraph = useCallback(() => {
    if (ctxRef.current || typeof window === "undefined") return;
    const w = window as typeof window & { webkitAudioContext?: AudioCtor };
    const Ctor = window.AudioContext || w.webkitAudioContext;
    if (!Ctor) return;

    const ctx = new Ctor();
    ctxRef.current = ctx;

    // The WAV is ~32 MB. Do not fetch it until the graph is created by an
    // intentional gesture; keep one element for the lifetime of the graph.
    const audio = new Audio();
    audio.loop = true;
    audio.preload = "none";
    audio.crossOrigin = "anonymous";
    audio.volume = 1; // gain handled by Web Audio master
    audio.src = SRC;
    audioRef.current = audio;

    const source = ctx.createMediaElementSource(audio);

    const distortion = ctx.createWaveShaper();
    distortion.curve = makeDistortionCurve(DISTORTION_CALM);
    distortion.oversample = "4x";

    const noise = makeNoise(ctx);
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = NOISE_CALM;
    noise.connect(noiseGain);
    noise.start();
    noiseRef.current = noise;

    const master = ctx.createGain();
    master.gain.value = 0; // fade in

    // safety limiter — nothing can exceed a safe ceiling
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -18;
    limiter.knee.value = 24;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.25;

    source.connect(distortion);
    distortion.connect(master);
    noiseGain.connect(master);
    master.connect(limiter);
    limiter.connect(ctx.destination);

    masterRef.current = master;
    distortionRef.current = distortion;
    noiseGainRef.current = noiseGain;

    // fade in calm
    master.gain.linearRampToValueAtTime(CALM_GAIN, ctx.currentTime + 3);
  }, []);

  const start = useCallback(() => {
    try {
      ensureGraph();
    } catch {
      return;
    }
    const ctx = ctxRef.current;
    const audio = audioRef.current;
    if (!ctx) return;
    if (ctx.state === "suspended") void ctx.resume().catch(() => {});
    if (!startedRef.current) {
      startedRef.current = true;
      applyMode(false);
      scheduleRandomGlitch();
    }
    if (mutedRef.current) return;
    void audio?.play().catch(() => {});
  }, [ensureGraph, applyMode, scheduleRandomGlitch]);

  // Release all audio resources when the component unmounts.
  useEffect(() => {
    return () => {
      if (modeTimerRef.current) clearTimeout(modeTimerRef.current);
      if (glitchTimerRef.current) clearTimeout(glitchTimerRef.current);
      try { noiseRef.current?.stop(); } catch { /* noop */ }
      const audio = audioRef.current;
      try { audio?.pause(); if (audio) { audio.src = ""; audio.load(); } } catch { /* noop */ }
      const ctx = ctxRef.current;
      if (ctx) void ctx.close().catch(() => {});
      ctxRef.current = null;
      audioRef.current = null;
      masterRef.current = null;
      distortionRef.current = null;
      noiseGainRef.current = null;
      noiseRef.current = null;
      startedRef.current = false;
    };
  }, []);

  // start on first user gesture (autoplay policy)
  useEffect(() => {
    if (muted) return;
    const begin = () => {
      start();
      window.removeEventListener("pointerdown", begin);
      window.removeEventListener("keydown", begin);
    };
    window.addEventListener("pointerdown", begin, { once: true });
    window.addEventListener("keydown", begin, { once: true });
    return () => {
      window.removeEventListener("pointerdown", begin);
      window.removeEventListener("keydown", begin);
    };
  }, [muted, start]);

  // StudyMode results (pass OR failed) → distorted + noise, then calm
  useEffect(() => {
    const onResults = () => setStressed(true, RESULTS_DISTORT_MS);
    window.addEventListener(STUDY_RESULTS_EVENT, onResults);
    return () => window.removeEventListener(STUDY_RESULTS_EVENT, onResults);
  }, [setStressed]);

  const toggleMuted = useCallback(() => {
    const next = !mutedRef.current;
    mutedRef.current = next;
    setMuted(next);
    try { localStorage.setItem(LS_KEY, next ? "1" : "0"); } catch { /* noop */ }

    const ctx = ctxRef.current;
    const master = masterRef.current;
    const audio = audioRef.current;

    if (next) {
      if (ctx && master) ramp(master.gain, 0, ctx);
      audio?.pause();
      return;
    }

    // Unmuting is an intentional gesture: build the graph lazily if needed.
    start();
    if (ctx && master) ramp(master.gain, CALM_GAIN, ctx);
  }, [ramp, start]);

  return { muted, toggleMuted };
}

function gsapRandom(min: number, max: number): number {
  return min + Math.random() * (max - min);
}
