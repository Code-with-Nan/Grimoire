"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const LS_KEY = "grimoire:eerieSound";

type AudioCtor = typeof AudioContext;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const w = window as typeof window & { webkitAudioContext?: AudioCtor };
  const Ctor = window.AudioContext || w.webkitAudioContext;
  if (!Ctor) return null;
  return new Ctor();
}

/**
 * Synthesized eerie ambience — no audio asset required.
 * A low, detuned drone + sub + filtered noise + slow LFO, breathing under
 * everything. Browsers require a user gesture before audio can start, so
 * playback begins on the first pointer/key press. Provides a mute toggle,
 * persists preference, keeps volume low, and can't produce harsh sound.
 */
export function useEerieAmbience() {
  const ctxRef = useRef<AudioContext | null>(null);
  const masterRef = useRef<GainNode | null>(null);
  const startedRef = useRef(false);
  const stoppersRef = useRef<Array<() => void>>([]);

  const [muted, setMuted] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    try {
      return localStorage.getItem(LS_KEY) === "1";
    } catch {
      return false;
    }
  });

  const applyMute = useCallback((m: boolean) => {
    const ctx = ctxRef.current;
    const master = masterRef.current;
    if (ctx && master) {
      const target = m ? 0 : 0.06;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.linearRampToValueAtTime(target, ctx.currentTime + 0.4);
    }
  }, []);

  const start = useCallback(() => {
    if (startedRef.current) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    startedRef.current = true;
    ctxRef.current = ctx;

    if (ctx.state === "suspended") void ctx.resume();

    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    masterRef.current = master;

    // fade in slowly
    const target = muted ? 0 : 0.06;
    master.gain.linearRampToValueAtTime(target, ctx.currentTime + 3);

    const stoppers: Array<() => void> = [];

    const osc = (freq: number, type: OscillatorType, gain: number) => {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = gain;
      o.connect(g);
      g.connect(master);
      o.start();
      stoppers.push(() => {
        try { o.stop(); } catch { /* noop */ }
      });
    };

    // low detuned drone (two slightly offset sines -> slow beating)
    osc(55, "sine", 0.5);
    osc(55.5, "sine", 0.45);
    // sub octave
    osc(27.5, "sine", 0.35);
    // cold fifth-ish partial, very quiet
    osc(82.4, "triangle", 0.12);
    // a faint dissonant undertone a semitone below, breathing
    osc(51.9, "sine", 0.18);

    // filtered noise — distant "room tone"
    const noiseLen = Math.floor(ctx.sampleRate * 2);
    const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) data[i] = (Math.random() * 2 - 1) * 0.5;
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuf;
    noise.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 320;
    const ng = ctx.createGain();
    ng.gain.value = 0.12;
    noise.connect(lp);
    lp.connect(ng);
    ng.connect(master);
    noise.start();
    stoppers.push(() => {
      try { noise.stop(); } catch { /* noop */ }
    });

    // slow LFO on master gain — gentle swell
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.012;
    lfo.connect(lfoGain);
    lfoGain.connect(master.gain);
    lfo.start();
    stoppers.push(() => {
      try { lfo.stop(); } catch { /* noop */ }
    });

    stoppersRef.current = stoppers;

    // nothing is hidden; provide cleanup on unmount via returned stop
  }, [muted]);

  // start on first user gesture (autoplay policy)
  useEffect(() => {
    if (muted) return; // if muted, still allow toggle to start later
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
    setMuted((m) => {
      const next = !m;
      try { localStorage.setItem(LS_KEY, next ? "1" : "0"); } catch { /* noop */ }
      // ensure audio graph exists; starting on toggle counts as a gesture
      if (!next) start();
      applyMute(next);
      return next;
    });
  }, [applyMute, start]);

  // reflect external changes + persist
  useEffect(() => {
    applyMute(muted);
    try { localStorage.setItem(LS_KEY, muted ? "1" : "0"); } catch { /* noop */ }
  }, [muted, applyMute]);

  // cleanup on unmount
  useEffect(() => {
    return () => {
      stoppersRef.current.forEach((s) => s());
      stoppersRef.current = [];
      const ctx = ctxRef.current;
      if (ctx) void ctx.close();
      ctxRef.current = null;
      masterRef.current = null;
      startedRef.current = false;
    };
  }, []);

  return { muted, toggleMuted };
}
