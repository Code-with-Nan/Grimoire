"use client";

import { useEffect, useReducer, useCallback, useRef } from 'react';
import type { CSSProperties } from 'react';
import {
  X,
  RotateCcw,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Keyboard,
  BookOpen,
} from 'lucide-react';
import { Flashcard } from '../data/types';
import { motion } from 'framer-motion';
import { STUDY_RESULTS_EVENT } from '../hooks/useEerieAmbience';
import { gsap } from 'gsap';

// ─── Types ──────────────────────────────────────────────────────────────────

interface StudyCard {
  card: Flashcard;
  round: number; // which pass this card is in (starts at 1)
}

type Phase = 'studying' | 'results';

interface State {
  queue: StudyCard[];          // cards still to show this pass
  done: Flashcard[];           // cards the user marked "know it"
  requeue: StudyCard[];        // "still learning" pile, promoted after pass ends
  current: StudyCard | null;
  isFlipped: boolean;
  phase: Phase;
  totalCards: number;
  passNumber: number;
}

type Action =
  | { type: 'FLIP' }
  | { type: 'KNOW_IT' }
  | { type: 'STILL_LEARNING' }
  | { type: 'RESTART' };

// ─── Helpers ────────────────────────────────────────────────────────────────

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildInitialState(cards: Flashcard[]): State {
  const shuffled = shuffle(cards).map((card) => ({ card, round: 1 }));
  return {
    queue: shuffled.slice(1),
    done: [],
    requeue: [],
    current: shuffled[0] ?? null,
    isFlipped: false,
    phase: 'studying',
    totalCards: cards.length,
    passNumber: 1,
  };
}

// ─── Reducer ────────────────────────────────────────────────────────────────

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'FLIP':
      if (state.phase !== 'studying' || !state.current) return state;
      return { ...state, isFlipped: true };

    case 'KNOW_IT': {
      if (!state.current || !state.isFlipped) return state;
      const done = [...state.done, state.current.card];
      const nextQueue = state.queue;
      const requeue = state.requeue;

      if (nextQueue.length === 0 && requeue.length === 0) {
        // All cards mastered
        return { ...state, done, current: null, queue: [], phase: 'results' };
      }
      if (nextQueue.length === 0) {
        // Pass over — start a new pass with the requeue pile
        const newPass = shuffle(requeue).map((sc) => ({
          ...sc,
          round: sc.round + 1,
        }));
        return {
          ...state,
          done,
          queue: newPass.slice(1),
          requeue: [],
          current: newPass[0],
          isFlipped: false,
          passNumber: state.passNumber + 1,
        };
      }
      return {
        ...state,
        done,
        queue: nextQueue.slice(1),
        current: nextQueue[0],
        isFlipped: false,
      };
    }

    case 'STILL_LEARNING': {
      if (!state.current || !state.isFlipped) return state;
      const requeue = [...state.requeue, state.current];
      const nextQueue = state.queue;

      if (nextQueue.length === 0) {
        // Pass over — start new pass immediately
        const newPass = shuffle(requeue).map((sc) => ({
          ...sc,
          round: sc.round + 1,
        }));
        return {
          ...state,
          requeue: [],
          queue: newPass.slice(1),
          current: newPass[0],
          isFlipped: false,
          passNumber: state.passNumber + 1,
        };
      }
      return {
        ...state,
        requeue,
        queue: nextQueue.slice(1),
        current: nextQueue[0],
        isFlipped: false,
      };
    }

    case 'RESTART':
      return buildInitialState(
        // reconstruct full deck from done + requeue + current
        [
          ...state.done,
          ...state.requeue.map((sc) => sc.card),
          ...(state.current ? [state.current.card] : []),
          ...state.queue.map((sc) => sc.card),
        ]
      );

    default:
      return state;
  }
}
// ─── Component ───────────────────────────────────────────────────────────────

interface StudyModeProps {
  deckTitle: string;
  cards: Flashcard[];
  onExit: () => void;
}

export default function StudyMode({ deckTitle, cards, onExit }: StudyModeProps) {
  const [state, dispatch] = useReducer(reducer, cards, buildInitialState);

  const { current, isFlipped, phase, done, totalCards, passNumber, requeue, queue } = state;

  // Progress: how many have been acked this overall session
  const remaining = (current ? 1 : 0) + queue.length + requeue.length;
  const masteredCount = done.length;
  const progressPct = Math.round((masteredCount / totalCards) * 100);

  // ── Keyboard shortcuts ──
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (phase === 'results') {
        if (e.key === 'r' || e.key === 'R') dispatch({ type: 'RESTART' });
        if (e.key === 'Escape') onExit();
        return;
      }
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (!isFlipped) dispatch({ type: 'FLIP' });
      }
      if (isFlipped) {
        if (e.key === 'ArrowRight' || e.key === '1') dispatch({ type: 'KNOW_IT' });
        if (e.key === 'ArrowLeft' || e.key === '2') dispatch({ type: 'STILL_LEARNING' });
      }
      if (e.key === 'Escape') onExit();
    },
    [phase, isFlipped, onExit]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // ── GSAP ephemeral entrance for the results medallion ──
  const resultsRef = useRef<HTMLDivElement>(null);

  // Notify eerie ambience: study results (pass OR failed) → distorted + noise, then calm
  useEffect(() => {
    if (phase === 'results') {
      const pct = totalCards > 0 ? Math.round((masteredCount / totalCards) * 100) : 0;
      window.dispatchEvent(
        new CustomEvent(STUDY_RESULTS_EVENT, { detail: { passed: pct === 100 } })
      );
    }
  }, [phase, masteredCount, totalCards]);
  useEffect(() => {
    if (phase === 'results' && resultsRef.current) {
      gsap.fromTo(
        resultsRef.current,
        { scale: 0.6, opacity: 0 },
        { scale: 1, opacity: 1, duration: 0.55, ease: 'back.out(1.6)' }
      );
    }
  }, [phase]);





if (phase === 'results') {
  const pct = Math.round((masteredCount / totalCards) * 100);
  const perfect = pct === 100;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className="fixed inset-0 z-50 text-[#E5DED5] overflow-hidden"
      style={{ background: 'var(--gradient-results)' }}
    >
      <button
        onClick={onExit}
        className="absolute top-8 right-9 text-[#444] hover:text-white transition"
      >
        <X size={19} strokeWidth={1.5} />
      </button>

      <main className="min-h-screen w-full flex flex-col justify-center px-8 sm:px-16 lg:px-24">

        {/* Heading */}
        <motion.h1
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="logo-font text-[#A52A32] text-3xl sm:text-5xl lg:text-6xl mb-6"
        >
          {perfect ? 'It remembers.' : 'It forgets.'}
        </motion.h1>

        {/* Score */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.7 }}
          className="font-serif font-normal leading-[0.85] tracking-[-0.08em] text-[clamp(130px,25vw,340px)]"
        >
          {pct}<span className="text-[#A52A32]">%</span>
        </motion.div>

        {/* Statistics */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="flex gap-12 sm:gap-20 mt-12"
        >
          <div>
            <p className="text-2xl sm:text-3xl tabular-nums">{masteredCount}</p>
            <p className="text-[9px] tracking-widest text-[#555] mt-2">KEPT</p>
          </div>

          <div>
            <p className="text-2xl sm:text-3xl text-[#A52A32] tabular-nums">
              {totalCards - masteredCount}
            </p>
            <p className="text-[9px] tracking-widest text-[#555] mt-2">LOST</p>
          </div>

          <div>
            <p className="text-2xl sm:text-3xl tabular-nums">{passNumber}</p>
            <p className="text-[9px] tracking-widest text-[#555] mt-2">TRIES</p>
          </div>
        </motion.div>

        {/* Actions */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.9 }}
          className="absolute bottom-10 right-9 sm:right-16 flex items-center gap-8"
        >
          <button
            onClick={() => dispatch({ type: 'RESTART' })}
            className="text-xs tracking-[0.2em] text-[#666] hover:text-white transition"
          >
            REPEAT
          </button>

          <button
            onClick={onExit}
            className="text-xs tracking-[0.2em] text-[#A52A32] hover:text-white transition"
          >
            EXIT
          </button>
        </motion.div>

      </main>
    </motion.div>
  );
}

  if (!current) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="fixed inset-0 z-50 bg-[var(--surface-page)] flex flex-col text-[var(--text-primary)]"
    >
      {/* ── Header bar ── */}
      <div className="shrink-0 flex items-center justify-between px-6 py-4 bg-[var(--surface-page)]">
        <div className="flex items-center gap-3">
          <button
            onClick={onExit}
            className="p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition"
            title="Exit study mode (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
          <div>
            <p className="text-xs text-[var(--text-secondary)] font-semibold uppercase tracking-wider">
              Study Mode
            </p>
            <p className="text-sm font-bold text-[var(--text-primary)] leading-tight">{deckTitle}</p>
          </div>
        </div>

        {/* Progress */}
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex flex-col items-end gap-1">
            <span className="text-xs text-[var(--text-secondary)]">
              {masteredCount} / {totalCards} mastered
            </span>
            <div className="w-40 h-1.5 bg-[var(--progress-track)] rounded-full overflow-hidden">
              <div
                className="h-full transition-all duration-300"
                style={{ width: `${progressPct}%`, background: 'var(--gradient-gold)' }}
              />
            </div>
          </div>
          <span className="text-xs font-bold text-[var(--text-tertiary)] bg-[var(--surface-sunken)] px-2.5 py-1 rounded-full">
            Pass {passNumber}
          </span>
        </div>
      </div>

      {/* ── Card stage ── */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-8 gap-6">
        {/* Remaining badge */}
        <p className="text-xs text-[var(--text-tertiary)]">
          {remaining} card{remaining !== 1 ? 's' : ''} remaining this pass
        </p>

        {/* The card */}
        <div
          onClick={() => !isFlipped && dispatch({ type: 'FLIP' })}
        className={`w-full max-w-2xl min-h-72 rounded-3xl border border-[var(--border-card)] flex flex-col justify-between p-10 transition-all duration-200 select-none
            ${isFlipped
              ? 'cursor-default'
              : 'hover:brightness-110 cursor-pointer'
            }`}
          style={{ background: isFlipped ? 'var(--gradient-card-back)' : 'var(--gradient-card-front)' }}
        >
          {/* Label */}
          <span className="text-xs font-bold uppercase tracking-widest text-[var(--text-tertiary)]">
            {isFlipped ? 'Definition' : 'Term'}
          </span>

          {/* Content */}
          <div className="flex-1 flex items-center justify-center py-8">
            <p
              className={`text-center transition-all duration-150 ${isFlipped
                ? 'text-xl sm:text-2xl font-normal text-[var(--text-primary)] leading-relaxed'
                : 'text-2xl sm:text-4xl font-bold text-[var(--text-primary)]'
                }`}
            >
              {isFlipped ? current.card.definition : current.card.term}
            </p>
          </div>

          {/* Flip hint */}
          {!isFlipped && (
            <div className="flex items-center justify-center gap-1.5 text-xs text-[var(--text-tertiary)]">
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reveal</span>
            </div>
          )}
        </div>

        {/* ── Action buttons (shown after flip) ── */}
        {isFlipped ? (
          <div className="flex gap-4">
            <button
              onClick={() => dispatch({ type: 'STILL_LEARNING' })}
              className="flex items-center gap-2.5 px-7 py-3.5 rounded-2xl text-[var(--text-primary)] font-bold text-sm transition hover:brightness-110"
              style={{ background: 'var(--gradient-oxblood)' }}
            >
              <XCircle className="w-5 h-5" />
              Still learning
              <span className="ml-1 text-[10px] text-[var(--text-secondary)] font-normal">← 2</span>
            </button>
            <button
              onClick={() => dispatch({ type: 'KNOW_IT' })}
              className="flex items-center gap-2.5 px-7 py-3.5 rounded-2xl text-[var(--text-sage)] font-bold text-sm transition hover:brightness-110"
              style={{ background: 'var(--gradient-sage)' }}
            >
              <CheckCircle2 className="w-5 h-5" />
              Know it
              <span className="ml-1 text-[10px] text-[var(--text-sage)] font-normal">→ 1</span>
            </button>
          </div>
        ) : (
          <div className="h-14" /> /* spacer so layout doesn't jump */
        )}

        {/* Keyboard hint */}
        <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-tertiary)]">
          <Keyboard className="w-3.5 h-3.5" />
          <span>Space flip &nbsp;·&nbsp; 1 known &nbsp;·&nbsp; 2 learning &nbsp;·&nbsp; Esc exit</span>
        </div>
      </div>
    </motion.div>
  );
}
