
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
  const finishedRef = useRef(false);

  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    finishedRef.current = false;

    // Animation completion is not a reliable gate for the whole app: a
    // stalled or failed timeline must not leave the loader on screen forever.
    const finish = () => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      doneRef.current?.();
    };

    const fallbackTimer = setTimeout(finish, reduced ? 1_500 : 4_000);
    let ctx: ReturnType<typeof gsap.context> | undefined;

    try {
      ctx = gsap.context(() => {
        const letters = gsap.utils.toArray<HTMLElement>(
          titleRef.current?.querySelectorAll('.g-letter') ?? []
        );

        const blink = blinkRef.current;

        const tl = gsap.timeline({
          onComplete: finish,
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
    } catch {
      finish();
    }

    return () => {
      clearTimeout(fallbackTimer);
      try {
        ctx?.revert();
      } catch {
        /* noop */
      }
    };
  }, []);

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[var(--loader-bg)] overflow-hidden"
      role="status"
      aria-live="polite"
      aria-label="Loading Grimoire"
    >
      {/* Wordmark */}
      <div
        ref={titleRef}
        className="relative z-10 select-none gothic logo-font text-6xl sm:text-8xl tracking-wide text-[var(--loader-crimson)]"
        style={{
          textShadow: '0 0 35px var(--loader-glow-soft)',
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
          backgroundColor: 'var(--loader-flash)',
          backgroundImage: `
            radial-gradient(ellipse at 15% 20%, var(--loader-glow-strong), transparent 48%),
            radial-gradient(ellipse at 85% 75%, var(--loader-glow-strong), transparent 50%),
            radial-gradient(ellipse at 50% 110%, var(--loader-glow-deep), transparent 45%),
            radial-gradient(ellipse at 75% 5%, var(--loader-glow-soft), transparent 35%)
          `,
        }}
        aria-hidden
      />
    </div>
  );
}
