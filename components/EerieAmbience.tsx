"use client";

import { Volume2, VolumeX } from 'lucide-react';
import { useEerieAmbience } from '../hooks/useEerieAmbience';

/**
 * Floating eerie-ambience toggle (synthesized Web Audio; no asset).
 * Minimal, palette-only. Mute state persisted. Sound starts on first
 * user gesture; honoring browser autoplay policy.
 */
export default function EerieAmbience() {
  const { muted, toggleMuted } = useEerieAmbience();

  return (
    <button
      onClick={toggleMuted}
      aria-label={muted ? 'Unmute eerie ambience' : 'Mute eerie ambience'}
      aria-pressed={!muted}
      title={muted ? 'Ambience muted — click to play' : 'Ambience playing — click to mute'}
      className="fixed bottom-4 right-4 z-[70] p-2 rounded-lg bg-[var(--surface-sunken)] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition"
    >
      {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
    </button>
  );
}
