"use client";

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { HORROR_STING_EVENT } from '../hooks/useEerieAmbience';

const IMAGES = [
  '/bottom-decoration.png',
  '/dark-botanical.png',
  '/fading-page.png',
  '/forgotten-page.png',
  '/glowing-page.png',
  '/grimoire-banner.png',
  '/1_8nwbcRB45hY-qneRoqgbZg.jpg',
  '/8q9x1srbfq0h1.jpg',
  '/images (1).jpg',
  '/images (2).jpg',
  '/images (3).jpg',
  '/images (4).jpg',
  '/images.jpg',
];

export default function RandomImageFlash({ intensity = 0 }: { intensity?: number }) {
  const [img, setImg] = useState<string | null>(null);
  const [flicker, setFlicker] = useState(false);
  const intensityRef = useRef(intensity);
  useEffect(() => { intensityRef.current = intensity; }, [intensity]);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;

    let showTimer: ReturnType<typeof setTimeout>;
    let hideTimer: ReturnType<typeof setTimeout>;
    let flickerTimer: ReturnType<typeof setTimeout>;

    const schedule = () => {
      const i = intensityRef.current;
      const min = 20000 - i * 14000;
      const max = 40000 - i * 24000;
      const wait = min + Math.random() * Math.max(1000, max - min);
      showTimer = setTimeout(() => {
        const pick = IMAGES[Math.floor(Math.random() * IMAGES.length)];
        setImg(pick);
        setFlicker(Math.random() > (0.6 - intensityRef.current * 0.3));
        if (intensityRef.current > 0.2) window.dispatchEvent(new CustomEvent(HORROR_STING_EVENT));

        if (Math.random() > (0.75 - intensityRef.current * 0.25)) {
          flickerTimer = setTimeout(() => {
            setImg(null);
            setTimeout(() => setImg(IMAGES[Math.floor(Math.random() * IMAGES.length)]), 120);
          }, 450);
        }
        hideTimer = setTimeout(() => {
          setImg(null);
          setFlicker(false);
          schedule();
        }, 800 + Math.random() * (700 + intensityRef.current * 800));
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
