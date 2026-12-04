"use client";

import { useEffect, useState } from "react";

/**
 * Creepy progression: starts normal, then glitches, then escalates to level 100.
 * Returns { level: 0..100, intensity: 0..1 }.
 */
export function useHorrorIntensity() {
  const [level, setLevel] = useState(0);

  useEffect(() => {
    const started = Date.now();
    const tick = () => {
      const elapsed = (Date.now() - started) / 1000; // seconds
      // 0-60s: mostly normal (0->10), then ramps up, hits 100 around ~10 min
      let l = 0;
      if (elapsed < 20) l = (elapsed / 20) * 5; // 0-5 very calm
      else if (elapsed < 60) l = 5 + ((elapsed - 20) / 40) * 15; // 5-20 light glitches
      else if (elapsed < 180) l = 20 + ((elapsed - 60) / 120) * 30; // 20-50 unsettling
      else if (elapsed < 360) l = 50 + ((elapsed - 180) / 180) * 30; // 50-80 intense
      else if (elapsed < 600) l = 80 + ((elapsed - 360) / 240) * 20; // 80-100 max
      else l = 100;
      setLevel(Math.min(100, Math.floor(l)));
    };
    tick();
    const id = setInterval(tick, 2000);
    return () => clearInterval(id);
  }, []);

  return { level, intensity: level / 100 };
}

export function intensityLabel(level: number): string {
  if (level < 5) return "normal";
  if (level < 20) return "unstable";
  if (level < 40) return "glitching";
  if (level < 60) return "corrupted";
  if (level < 80) return "severe";
  if (level < 100) return "critical";
  return "breach 100";
}
