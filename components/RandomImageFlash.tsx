"use client";

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { HORROR_STING_EVENT } from '../hooks/useEerieAmbience';
import image1 from "@/assets/image1.jpg";
import image2 from "@/assets/image2.jpg";
import image3 from "@/assets/image3.jpg";
import image4 from "@/assets/image4.jpg";
import image5 from "@/assets/image5.jpg";
import image6 from "@/assets/image6.jpg";
import image7 from "@/assets/image7.jpg";
import image8 from "@/assets/image8.jpg";
import image9 from "@/assets/image9.jpg";
import image10 from "@/assets/image10.jpg";
import image11 from "@/assets/image11.png";
import image12 from "@/assets/image12.png";
import image13 from "@/assets/image13.png";
import image14 from "@/assets/image14.png";
import image15 from "@/assets/image15.png";
import image16 from "@/assets/image16.png";


const IMAGES = [
  image1,
  image2,
  image3,
  image4,
  image5,
  image6,
  image7,
  image8,
  image9,
  image10,
  image11,
  image12,
  image13,
  image14,
  image15,
  image16,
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
