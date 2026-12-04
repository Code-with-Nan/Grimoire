"use client";

import { useEffect } from 'react';

const STORY_LINES_EN =
  "There was a classified research facility in Soviet Russia. People were secretly taken there and registered as test subjects for experiments involving nuclear substances. One of these subjects was a man named Grimoire, who was registered under the designation Object 19. He was administered several experimental drugs as part of a medical trial. The treatment was unsuccessful. Following the experiments, his bones began to soften and lose their structural integrity. They could no longer properly reconnect. He was subsequently transferred to an isolated room and kept there. This application was developed to help him retain and recover his memories. Its purpose was to preserve information about his identity and previous experiences. The application was later abandoned. The facility's records were no longer maintained, and the project was discontinued. At some point, an unknown individual obtained and leaked the application. The identity of this individual remains unknown. The leak was intentional. Someone released it. We do not know who. b. b. .b.b.";

export default function HorrorIntro({ onDone }: { onDone?: () => void }) {
  useEffect(() => {
    const enter = () => onDone?.();
    window.addEventListener("pointerdown", enter, { once: true });
    window.addEventListener("keydown", enter, { once: true });
    return () => {
      window.removeEventListener("pointerdown", enter);
      window.removeEventListener("keydown", enter);
    };
  }, [onDone]);

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black text-[var(--text-primary)] overflow-hidden select-none cursor-pointer"
      role="button"
      aria-label="Enter Grimoire"
      tabIndex={0}
    >
      {/* Atmospheric gradient backdrop — no external image dependency */}
      <div className="absolute inset-0 opacity-30" style={{
        background: 'radial-gradient(ellipse at 30% 40%, #3a1a1a 0%, transparent 60%), radial-gradient(ellipse at 70% 60%, #1a1a2e 0%, transparent 55%)',
      }} />
      <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/40 to-black/85" />

      <div className="relative z-10 w-full max-w-[68ch] px-6 text-center">
        <p className="text-[10px] tracking-[0.5em] text-white/35 uppercase mb-8 font-mono">recovered record // object 19</p>
        <h1 className="gothic text-5xl sm:text-7xl text-white/90 mb-8">Grimoire</h1>
        <p className="text-sm sm:text-[15px] leading-7 text-white/65 font-mono">
          {STORY_LINES_EN}
        </p>
        <p className="mt-10 text-[10px] tracking-[0.35em] text-white/35 uppercase animate-pulse">
          click anywhere to enter
        </p>
      </div>
    </div>
  );
}
