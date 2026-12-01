"use client";

import { useEffect, useReducer, useCallback, useRef } from 'react';
import type { CSSProperties } from 'react';
import {
  X,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Trophy,
  ArrowRight,
  Keyboard,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import { Flashcard } from '../data/types';
import Logo from './Logo';
import { motion } from 'framer-motion';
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

// ─── Confetti ────────────────────────────────────────────────────────────────

const CONFETTI_COLORS = [
  'var(--gold)',
  'var(--parchment)',
  'var(--lavender)',
  'var(--sage)',
  'var(--oxblood)',
  'var(--aubergine)',
  'var(--charcoal)',
];

function Confetti() {
  const pieces = Array.from({ length: 18 }, (_, i) => ({
    left: (i * 5.7 + 3) % 97,
    delay: (i * 0.22) % 3,
    duration: 3.2 + (i % 5) * 0.55,
    drift: ((i % 7) - 3) * 24,
    size: 6 + (i % 3) * 3,
    round: i % 2 === 0,
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
  }));

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {pieces.map((p, i) => (
        <span
          key={i}
          className="absolute top-0"
          style={
            {
              left: `${p.left}%`,
              width: p.size,
              height: p.round ? p.size : p.size * 1.8,
              backgroundColor: p.color,
              borderRadius: p.round ? '9999px' : '2px',
              opacity: 0,
              animation: `confetti-fall ${p.duration}s linear ${p.delay}s infinite`,
              '--drift': `${p.drift}px`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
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
    const CIRC = 2 * Math.PI * 52;

    const stats = [
      {
        icon: CheckCircle2,
        value: masteredCount,
        label: 'Remembered',
        color: '#78947D',
      },
      {
        icon: XCircle,
        value: totalCards - masteredCount,
        label: 'Forgotten',
        color: '#A52A32',
      },
      {
        icon: BookOpen,
        value: passNumber,
        label: 'Attempts',
        color: '#B9A59B',
      },
    ];

    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
        className="fixed inset-0 z-50 overflow-y-auto bg-[#000] text-[#E5DAD3]"
      >



        {/* Brand mark */}
        <div className="absolute top-6 left-6 flex items-center gap-3 select-none">
          <span className="text-xl text-[#A52A32]">
            死
          </span>
        </div>

        <button
          onClick={onExit}
          className="absolute top-6 right-6 p-2 rounded-lg text-[#938780] hover:text-[#E5DAD3] hover:bg-[#211719] transition"
          title="Exit (Esc)"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Content */}
        <div className="relative min-h-full flex flex-col items-center justify-center px-6 py-16 sm:py-20">

          {/* Death seal */}
          <div className="relative mb-2" ref={resultsRef}>
            <div
              className="absolute inset-[-24px] rounded-full"
            />

          </div>

          {/* Heading */}
          <div className="animate-rise-in flex flex-col items-center mb-10">
            <h1 className="text-4xl sm:text-7xl font-semibold tracking-tight text-[#A52A32] mb-3 logo-font">
              <span className="text-6xl text-[#A52A32]">
                {perfect ? '終' : '死'}
              </span> {perfect ? 'The vessel accepts it' : 'Log terminated. Subject missing.'}            <span className="text-6xl text-[#A52A32]">
                {perfect ? '終' : '死'}
              </span>


            </h1>

            <p className="text-sm text-[#938780] ">
              &lt;&lt; {deckTitle} &gt;&gt;
            </p>
          </div>

          {/* Score */}
          <div
            className="animate-rise-in relative w-40 h-40 mb-12"
            style={{ animationDelay: '0.15s' }}
          >
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-4xl font-bold tabular-nums">
                {pct}%
              </span>
              <span className="mt-1 text-[10px] text-[#938780] tracking-[0.2em]">
                ನೆನಪಿಸಿಕೊಂಡ
              </span>
            </div>
          </div>

          {/* Statistics */}
          <div className="grid grid-cols-3 gap-3 sm:gap-5 mb-12 w-full max-w-lg">
            {stats.map((s, i) => (
              <div
                key={s.label}
                className="animate-rise-in flex flex-col items-center gap-2 rounded-lg bg-[#151112] border border-[#302123] px-3 py-5"
                style={{ animationDelay: `${0.3 + i * 0.12}s` }}
              >

                <span className="text-2xl font-bold tabular-nums">
                  {s.value}
                </span>

                <span className="text-[10px] text-[#938780]">
                  {s.label}
                </span>
              </div>
            ))}
          </div>

          {/* Actions */}
          <div
            className="animate-rise-in flex flex-col sm:flex-row gap-3"
            style={{ animationDelay: '0.65s' }}
          >
            <button
              onClick={() => dispatch({ type: 'RESTART' })}
              className="flex items-center justify-center gap-2 px-8 py-3.5 rounded-lg bg-[#211719] border border-[#382326] hover:bg-[#302023] text-sm font-semibold transition"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              onClick={onExit}
              className="flex items-center justify-center gap-2 px-8 py-3.5 rounded-lg bg-[#A52A32] hover:bg-[#BD343D] text-white text-sm font-semibold transition"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Footer */}
          <p className="mt-4 text-[11px] tracking-widest text-[#71383A]">
            ಈ ಜ್ಞಾನವನ್ನು ಏನು ಮಾಡುತ್ತಾ?
          </p>
        </div>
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
                className="h-full bg-[var(--gold)] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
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
          className={`w-full max-w-2xl min-h-72 rounded-3xl border border-[var(--border-card)] flex flex-col justify-between p-10 transition-colors duration-200 select-none
            ${isFlipped
              ? 'bg-[var(--surface-card-back)] cursor-default'
              : 'bg-[var(--surface-card)] hover:bg-[var(--surface-hover)] cursor-pointer'
            }`}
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
              className="flex items-center gap-2.5 px-7 py-3.5 rounded-2xl bg-[var(--oxblood-hover)] hover:bg-[var(--oxblood-strong)] text-[var(--text-primary)] font-bold text-sm transition"
            >
              <XCircle className="w-5 h-5" />
              Still learning
              <span className="ml-1 text-[10px] text-[var(--text-secondary)] font-normal">← 2</span>
            </button>
            <button
              onClick={() => dispatch({ type: 'KNOW_IT' })}
              className="flex items-center gap-2.5 px-7 py-3.5 rounded-2xl bg-[var(--sage-soft)] hover:bg-[var(--sage-soft)] text-[var(--text-sage)] font-bold text-sm transition"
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