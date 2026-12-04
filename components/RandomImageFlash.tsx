"use client";

import { useEffect, useState } from 'react';
import Image from 'next/image';

// All assets served from /public (copied from /assets)
const IMAGES = [
  // readme / theme art
  '/bottom-decoration.png',
  '/dark-botanical.png',
  '/fading-page.png',
  '/forgotten-page.png',
  '/glowing-page.png',
  '/grimoire-banner.png',
  // archive photos / found footage
  '/1_8nwbcRB45hY-qneRoqgbZg.jpg',
  '/8q9x1srbfq0h1.jpg',
  '/images (1).jpg',
  '/images (2).jpg',
  '/images (3).jpg',
  '/images (4).jpg',
  '/images.jpg',
];

/**
 * While the user is using the app, randomly (~12–35s) flash a found image
 * full-screen for a brief moment, then restore. Horror atmosphere, but it
 * never blocks input (pointer-events none) and respects reduced motion.
 */
export default function RandomImageFlash() {
  const [img, setImg] = useState<string | null>(null);
  const [flicker, setFlicker] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;

    let showTimer: ReturnType<typeof setTimeout>;
    let hideTimer: ReturnType<typeof setTimeout>;
    let flickerTimer: ReturnType<typeof setTimeout>;

    const schedule = () => {
      const wait = 12000 + Math.random() * 23000; // ~12s … 35s
      showTimer = setTimeout(() => {
        const pick = IMAGES[Math.floor(Math.random() * IMAGES.length)];
        setImg(pick);
        setFlicker(Math.random() > 0.5);
        // occasional double-flicker
        if (Math.random() > 0.7) {
          flickerTimer = setTimeout(() => {
            setImg(null);
            setTimeout(() => setImg(IMAGES[Math.floor(Math.random() * IMAGES.length)]), 120);
          }, 500);
        }
        hideTimer = setTimeout(() => {
          setImg(null);
          setFlicker(false);
          schedule();
        }, 900 + Math.random() * 900);
      }, wait);
    };

    schedule();
    return () => {
      clearTimeout(showTimer);
      clearTimeout(hideTimer);
      clearTimeout(flickerTimer);
    };
  }, []);

  if (!img) return null;

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-[200] flex items-center justify-center bg-black/95 ${flicker ? 'animate-scar-flicker' : ''}`}
      aria-hidden
    >
      <div className="relative">
        <Image
          src={img}
          alt=""
          width={1400}
          height={1400}
          sizes="100vw"
          className="max-h-[92vh] max-w-[92vw] object-contain opacity-90 sepia-[0.2] contrast-125"
          draggable={false}
          priority={false}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/40" />
      </div>
      <p className="absolute bottom-6 left-6 text-[10px] tracking-[0.35em] text-white/25 font-mono uppercase">
        recovered fragment // do not distribute
      </p>
    </div>
  );
}
