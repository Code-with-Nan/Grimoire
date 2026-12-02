
"use client";

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

const WORD = 'Grimoire';

export default function GrimoireLoader({
  onDone,
}: {
  onDone?: () => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const blinkRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef(onDone);

  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const ctx = gsap.context(() => {
      const letters = gsap.utils.toArray<HTMLElement>(
        titleRef.current?.querySelectorAll('.g-letter') ?? []
      );

      const blink = blinkRef.current;

      const tl = gsap.timeline({
        onComplete: () => doneRef.current?.(),
      });

      // The word slowly emerges.
      tl.fromTo(
        letters,
        {
          opacity: 0,
          y: 8,
        },
        {
          opacity: 1,
          y: 0,
          duration: reduced ? 0.3 : 0.9,
          stagger: reduced ? 0 : 0.12,
          ease: 'power2.out',
        }
      );

      if (reduced) return;

      tl.to({}, { duration: 0.65 });

      // One sudden blood-red flash.
      if (blink) {
        tl.set(blink, { opacity: 0 })
          .to(blink, {
            opacity: 1,
            duration: 0.055,
            ease: 'none',
          })
          .to(blink, {
            opacity: 0,
            duration: 0.12,
            ease: 'none',
          })
          .to({}, { duration: 0.25 });
      }
    }, rootRef);

    return () => ctx.revert();
  }, []);

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black overflow-hidden"
      role="status"
      aria-live="polite"
      aria-label="Loading Grimoire"
    >
      {/* Wordmark */}
      <div
        ref={titleRef}
        className="relative z-10 select-none gothic logo-font text-6xl sm:text-8xl tracking-wide text-[#941C27]"
        style={{
          textShadow: '0 0 35px rgba(120, 0, 12, 0.18)',
        }}
        aria-hidden
      >
        {WORD.split('').map((ch, i) => (
          <span
            key={i}
            className="g-letter inline-block"
            style={{ opacity: 0 }}
          >
            {ch}
          </span>
        ))}
      </div>

      {/* Single crimson flash */}
      <div
        ref={blinkRef}
        className="pointer-events-none absolute inset-0 opacity-0"
        style={{
          backgroundColor: '#650008',
          backgroundImage: `
            radial-gradient(ellipse at 15% 20%, rgba(130,0,12,0.95), transparent 48%),
            radial-gradient(ellipse at 85% 75%, rgba(100,0,8,0.95), transparent 50%),
            radial-gradient(ellipse at 50% 110%, rgba(160,0,15,0.8), transparent 45%),
            radial-gradient(ellipse at 75% 5%, rgba(70,0,5,0.9), transparent 35%)
          `,
        }}
        aria-hidden
      />
    </div>
  );
}
