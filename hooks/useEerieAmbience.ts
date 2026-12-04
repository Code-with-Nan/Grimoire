"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const LS_KEY = "grimoire:eerieSound";
const KALLU_SRC = "/Kallu.wav";
const ROOM_SRC = "/Room486.wav";
const DOLL_SRC = "/doll.wav";

const CALM_GAIN = 0.35;
const STUDY_GAIN = 0.32;
const DISTORTION_CALM = 0;
const DISTORTION_STUDY = 95;
const DISTORTION_CREEP_MAX = 55; // outside study, rises with intensity

export const STUDY_RESULTS_EVENT = "grimoire:study-results";
export const STUDY_MODE_EVENT = "grimoire:study-mode"; // detail: { active: boolean }
export const HORROR_STING_EVENT = "grimoire:sting";
export const INTENSITY_EVENT = "grimoire:intensity"; // detail: { value: number }

type AudioCtor = typeof AudioContext;

function makeDistortionCurve(amount: number): Float32Array<ArrayBuffer> {
  const n = 44100;
  const curve = new Float32Array(new ArrayBuffer(n * 4));
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = amount === 0 ? x : ((3 + amount) * x) / (Math.PI + amount * Math.abs(x));
  }
  return curve;
}

function makeNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * 2);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

function makeImpulseResponse(ctx: AudioContext, duration = 2.8, decay = 3.5): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * duration);
  const impulse = ctx.createBuffer(2, length, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
    }
  }
  return impulse;
}

export function useEerieAmbience() {
  const ctxRef = useRef<AudioContext | null>(null);
  const masterRef = useRef<GainNode | null>(null);
  const distortionRef = useRef<WaveShaperNode | null>(null);
  const convolverRef = useRef<ConvolverNode | null>(null);
  const reverbGainRef = useRef<GainNode | null>(null);
  const dryGainRef = useRef<GainNode | null>(null);
  const noiseGainRef = useRef<GainNode | null>(null);

  const kalluRef = useRef<HTMLAudioElement | null>(null);
  const roomRef = useRef<HTMLAudioElement | null>(null);
  const kalluSourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const roomSourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const kalluGainRef = useRef<GainNode | null>(null);
  const roomGainRef = useRef<GainNode | null>(null);

  const startedRef = useRef(false);
  const studyModeRef = useRef(false);
  const intensityRef = useRef(0);
  const modeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [muted, setMuted] = useState(false);
  const mutedRef = useRef(muted);

  useEffect(() => {
    let stored = false;
    try { stored = localStorage.getItem(LS_KEY) === "1"; } catch { /* ignore */ }
    mutedRef.current = stored;
    setMuted(stored);
  }, []);
  useEffect(() => { mutedRef.current = muted; }, [muted]);

  const ramp = useCallback((param: AudioParam, value: number, ctx: AudioContext, t = 0.6) => {
    param.cancelScheduledValues(ctx.currentTime);
    param.linearRampToValueAtTime(value, ctx.currentTime + t);
  }, []);

  const applyMix = useCallback(() => {
    const ctx = ctxRef.current;
    const master = masterRef.current;
    const distortion = distortionRef.current;
    const reverbGain = reverbGainRef.current;
    const dryGain = dryGainRef.current;
    const noiseGain = noiseGainRef.current;
    const kalluGain = kalluGainRef.current;
    const roomGain = roomGainRef.current;
    if (!ctx || !master || !distortion || !reverbGain || !dryGain || !noiseGain || !kalluGain || !roomGain) return;
    if (mutedRef.current) return;

    const study = studyModeRef.current;
    const intensity = intensityRef.current;

    // Study: Room486 distorted + reverbed. Rest: Kallu calm (creep rises with intensity).
    if (study) {
      ramp(kalluGain.gain, 0, ctx, 0.8);
      ramp(roomGain.gain, 1, ctx, 0.8);
      distortion.curve = makeDistortionCurve(DISTORTION_STUDY);
      ramp(reverbGain.gain, 0.55 + intensity * 0.2, ctx, 0.8); // wet
      ramp(dryGain.gain, 0.6, ctx, 0.8);
      ramp(noiseGain.gain, 0.04 + intensity * 0.10, ctx, 0.8);
      ramp(master.gain, STUDY_GAIN, ctx, 0.8);
      void roomRef.current?.play().catch(() => {});
      kalluRef.current?.pause();
    } else {
      ramp(kalluGain.gain, 1, ctx, 0.8);
      ramp(roomGain.gain, 0, ctx, 0.8);
      const creep = DISTORTION_CREEP_MAX * intensity;
      distortion.curve = makeDistortionCurve(creep);
      ramp(reverbGain.gain, 0.08 + intensity * 0.35, ctx, 0.8);
      ramp(dryGain.gain, 0.95, ctx, 0.8);
      ramp(noiseGain.gain, intensity * 0.06, ctx, 0.8);
      ramp(master.gain, CALM_GAIN, ctx, 0.8);
      void kalluRef.current?.play().catch(() => {});
      roomRef.current?.pause();
    }
  }, [ramp]);

  const ensureGraph = useCallback(() => {
    if (ctxRef.current || typeof window === "undefined") return;
    const w = window as typeof window & { webkitAudioContext?: AudioCtor };
    const Ctor = window.AudioContext || w.webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    ctxRef.current = ctx;

    const kallu = new Audio(KALLU_SRC);
    kallu.loop = true;
    kallu.preload = "none";
    kallu.crossOrigin = "anonymous";
    kalluRef.current = kallu;

    const room = new Audio(ROOM_SRC);
    room.loop = true;
    room.preload = "none";
    room.crossOrigin = "anonymous";
    roomRef.current = room;

    const kalluSource = ctx.createMediaElementSource(kallu);
    const roomSource = ctx.createMediaElementSource(room);
    kalluSourceRef.current = kalluSource;
    roomSourceRef.current = roomSource;

    const kalluGain = ctx.createGain(); kalluGain.gain.value = 1;
    const roomGain = ctx.createGain(); roomGain.gain.value = 0;
    kalluGainRef.current = kalluGain;
    roomGainRef.current = roomGain;

    const sourceMix = ctx.createGain();
    kalluSource.connect(kalluGain).connect(sourceMix);
    roomSource.connect(roomGain).connect(sourceMix);

    const distortion = ctx.createWaveShaper();
    distortion.curve = makeDistortionCurve(DISTORTION_CALM);
    distortion.oversample = "4x";
    distortionRef.current = distortion;

    // Dry + reverb (convolver) mix
    const dryGain = ctx.createGain(); dryGain.gain.value = 0.95;
    const reverbGain = ctx.createGain(); reverbGain.gain.value = 0.08;
    dryGainRef.current = dryGain;
    reverbGainRef.current = reverbGain;

    const convolver = ctx.createConvolver();
    convolver.buffer = makeImpulseResponse(ctx, 3.2, 2.8);
    convolverRef.current = convolver;

    // Noise bed
    const noise = ctx.createBufferSource();
    noise.buffer = makeNoiseBuffer(ctx);
    noise.loop = true;
    const noiseGain = ctx.createGain(); noiseGain.gain.value = 0;
    noise.connect(noiseGain);
    noise.start();
    noiseGainRef.current = noiseGain;

    const master = ctx.createGain(); master.gain.value = 0;
    masterRef.current = master;

    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -18;
    limiter.knee.value = 24;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.25;

    sourceMix.connect(distortion);
    distortion.connect(dryGain);
    distortion.connect(convolver);
    convolver.connect(reverbGain);

    dryGain.connect(master);
    reverbGain.connect(master);
    noiseGain.connect(master);
    master.connect(limiter);
    limiter.connect(ctx.destination);
  }, []);

  const start = useCallback(() => {
    try { ensureGraph(); } catch { return; }
    const ctx = ctxRef.current;
    if (!ctx) return;
    if (ctx.state === "suspended") void ctx.resume().catch(() => {});
    if (!startedRef.current) {
      startedRef.current = true;
      applyMix();
    } else {
      applyMix();
    }
  }, [ensureGraph, applyMix]);

  // Listen for study mode changes, intensity updates, and results stings.
  useEffect(() => {
    const onMode = (e: Event) => {
      const detail = (e as CustomEvent<{ active: boolean }>).detail;
      studyModeRef.current = !!detail?.active;
      start();
      applyMix();
    };
    const onIntensity = (e: Event) => {
      const detail = (e as CustomEvent<{ value: number }>).detail;
      intensityRef.current = Math.max(0, Math.min(1, detail?.value ?? 0));
      if (startedRef.current && !mutedRef.current) applyMix();
    };
    const onResults = () => {
      // brief extra distortion swell on results
      const ctx = ctxRef.current;
      const distortion = distortionRef.current;
      const noiseGain = noiseGainRef.current;
      if (!ctx || !distortion || !noiseGain || mutedRef.current) return;
      distortion.curve = makeDistortionCurve(120);
      ramp(noiseGain.gain, 0.08, ctx, 0.1);
      if (modeTimerRef.current) clearTimeout(modeTimerRef.current);
      modeTimerRef.current = setTimeout(() => applyMix(), 3500);
    };

    window.addEventListener(STUDY_MODE_EVENT, onMode as EventListener);
    window.addEventListener(INTENSITY_EVENT, onIntensity as EventListener);
    window.addEventListener(STUDY_RESULTS_EVENT, onResults as EventListener);
    return () => {
      window.removeEventListener(STUDY_MODE_EVENT, onMode as EventListener);
      window.removeEventListener(INTENSITY_EVENT, onIntensity as EventListener);
      window.removeEventListener(STUDY_RESULTS_EVENT, onResults as EventListener);
    };
  }, [applyMix, ramp, start]);

  // Doll sting (one-shot) for horror moments.
  useEffect(() => {
    const onSting = () => {
      if (mutedRef.current) return;
      start();
      const ctx = ctxRef.current;
      if (!ctx) return;
      const a = new Audio(DOLL_SRC);
      a.volume = Math.min(0.7, 0.25 + intensityRef.current * 0.45);
      a.play().catch(() => {});
      // also momentarily spike distortion on the bed
      const distortion = distortionRef.current;
      if (distortion) {
        distortion.curve = makeDistortionCurve(90 + intensityRef.current * 40);
        setTimeout(() => applyMix(), 700);
      }
    };
    window.addEventListener(HORROR_STING_EVENT, onSting as EventListener);
    return () => window.removeEventListener(HORROR_STING_EVENT, onSting as EventListener);
  }, [applyMix, start]);

  // Autoplay gesture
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

  const toggleMuted = useCallback(() => {
    const next = !mutedRef.current;
    mutedRef.current = next;
    setMuted(next);
    try { localStorage.setItem(LS_KEY, next ? "1" : "0"); } catch { /* ignore */ }
    const ctx = ctxRef.current;
    const master = masterRef.current;
    if (next) {
      if (ctx && master) ramp(master.gain, 0, ctx, 0.2);
      kalluRef.current?.pause();
      roomRef.current?.pause();
      return;
    }
    start();
    applyMix();
  }, [applyMix, ramp, start]);

  // Cleanup
  useEffect(() => {
    return () => {
      if (modeTimerRef.current) clearTimeout(modeTimerRef.current);
      [kalluRef.current, roomRef.current].forEach((a) => { try { a?.pause(); if (a) { a.src = ""; a.load(); } } catch { /* */ } });
      const ctx = ctxRef.current;
      if (ctx) void ctx.close().catch(() => {});
      ctxRef.current = null;
    };
  }, []);

  return { muted, toggleMuted };
}

