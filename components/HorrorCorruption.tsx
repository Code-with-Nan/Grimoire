"use client";

import { useEffect, useRef, useState } from 'react';

type CorruptKind = 'invert' | 'lang' | 'popup' | 'shift';

export default function HorrorCorruption({ children }: { children: React.ReactNode }) {
  const [invert, setInvert] = useState(false);
  const [locale, setLocale] = useState<'en' | 'ru' | 'kn'>('en');
  const [popup, setPopup] = useState<string | null>(null);
  const [swaps, setSwaps] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Random corruption bursts. Functional: pointer-events none, auto-clears.
  useEffect(() => {
    let cancelled = false;
    const schedule = () => {
      const wait = 8000 + Math.random() * 22000; // ~8s … 30s
      timerRef.current = setTimeout(() => {
        if (cancelled) return;
        const k: CorruptKind = (['invert', 'lang', 'popup', 'shift'] as CorruptKind[])[Math.floor(Math.random() * 4)];
        setSwaps((s) => s + 1);

        if (k === 'invert') {
          setInvert(true);
          setTimeout(() => setInvert(false), 250 + Math.random() * 350);
        } else if (k === 'lang') {
          setLocale(Math.random() > 0.5 ? 'ru' : 'kn');
          setMessage(Math.random() > 0.5 ? 'signal contaminated' : 'memory leak detected');
          setTimeout(() => { setLocale('en'); setMessage(null); }, 1800);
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
          ];
          setPopup(msgs[Math.floor(Math.random() * msgs.length)]);
          setTimeout(() => setPopup(null), 1400);
        } else if (k === 'shift') {
          // Trigger the global color shifting mechanism.
          window.dispatchEvent(new CustomEvent('grimoire:shift'));
          setMessage('color drift');
          setTimeout(() => setMessage(null), 1600);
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
