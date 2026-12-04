"use client";

import { useEffect, useRef, useState } from 'react';
import { HORROR_STING_EVENT } from '../hooks/useEerieAmbience';

type CorruptKind = 'invert' | 'lang' | 'popup' | 'shift';

export default function HorrorCorruption({ children, intensity = 0 }: { children: React.ReactNode; intensity?: number }) {
  const [invert, setInvert] = useState(false);
  const [locale, setLocale] = useState<'en' | 'ru' | 'kn'>('en');
  const [popup, setPopup] = useState<string | null>(null);
  const [swaps, setSwaps] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const intensityRef = useRef(intensity);
  useEffect(() => { intensityRef.current = intensity; }, [intensity]);

  // Random corruption bursts. Escalates with intensity. Pointer-events none.
  useEffect(() => {
    let cancelled = false;
    const schedule = () => {
      const i = intensityRef.current;
      const min = 10000 - i * 7000;
      const max = 30000 - i * 20000;
      const wait = min + Math.random() * Math.max(1000, max - min);
      timerRef.current = setTimeout(() => {
        if (cancelled) return;
        const i2 = intensityRef.current;
        const kinds: CorruptKind[] = ['invert', 'lang', 'popup', 'shift'];
        if (i2 > 0.5) kinds.push('invert', 'popup', 'shift');
        if (i2 > 0.8) kinds.push('invert', 'shift');
        const k = kinds[Math.floor(Math.random() * kinds.length)];
        setSwaps((s) => s + 1);

        if (i2 > 0.25 && (k === 'popup' || k === 'invert' || i2 > 0.7)) {
          window.dispatchEvent(new CustomEvent(HORROR_STING_EVENT));
        }

        if (k === 'invert') {
          setInvert(true);
          const dur = 220 + Math.random() * (250 + i2 * 500);
          setTimeout(() => setInvert(false), dur);
        } else if (k === 'lang') {
          setLocale(Math.random() > 0.5 ? 'ru' : 'kn');
          setMessage(Math.random() > 0.5 ? 'signal contaminated' : 'memory leak detected');
          setTimeout(() => { setLocale('en'); setMessage(null); }, 1400 + i2 * 1200);
        } else if (k === 'popup') {
          const msgs = [
            'object 19 is awake',
            'объект 19 пробудился',
            'ವಸ್ತು 19 ಜಾಗೃತ',
            'bones melting',
            'leaked',
            'b. b. .b.b .',
            'do not forget',
            'it remembers you',
            'why did you come back',
            'the file is still open',
          ];
          setPopup(msgs[Math.floor(Math.random() * msgs.length)]);
          setTimeout(() => setPopup(null), 1200 + i2 * 1000);
        } else if (k === 'shift') {
          window.dispatchEvent(new CustomEvent('grimoire:shift'));
          setMessage('color drift');
          setTimeout(() => setMessage(null), 1200 + i2 * 800);
        }

        schedule();
      }, wait);
    };
    schedule();
    return () => {
      cancelled = true;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <div className={`min-h-screen ${invert ? 'invert hue-rotate-180' : ''} transition-[filter] duration-100`}>
      {popup && (
        <div className="pointer-events-none fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[100] px-5 py-3 rounded-lg border border-[var(--border-modal)] bg-black/90 text-white/80 text-xs tracking-[0.35em] uppercase shadow-2xl">
          {popup}
        </div>
      )}
      {locale !== 'en' && (
        <div className="pointer-events-none fixed top-4 right-4 z-[100] text-[10px] text-[var(--star-off)] tracking-widest font-mono">
          {locale === 'ru' ? 'язык изменён' : 'ಭಾಷೆ ಬದಲಾಗಿದೆ'}
        </div>
      )}
      {message && (
        <div className="pointer-events-none fixed bottom-16 left-4 z-[100] text-[10px] text-[var(--oxblood)] tracking-[0.25em] uppercase font-mono animate-pulse">
          {message}
        </div>
      )}
      {swaps > 0 && (
        <div className="pointer-events-none fixed bottom-4 left-4 z-[100] text-[10px] text-[var(--text-tertiary)] italic font-mono">
          signal drift {swaps}
        </div>
      )}
      {children}
    </div>
  );
}

