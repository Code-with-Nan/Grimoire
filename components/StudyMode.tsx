"use client";

import { useEffect, useReducer, useCallback } from 'react';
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

const CONFETTI_COLORS = ['#FFCD1F', '#4255FF', '#4ADE80', '#F87171', '#9F7AEA'];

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

  // ── Results screen ──
  if (phase === 'results') {
    const pct = Math.round((masteredCount / totalCards) * 100);
    const perfect = pct === 100;
    const CIRC = 2 * Math.PI * 52;

    const stats = [
      {
        icon: CheckCircle2,
        value: masteredCount,
        label: 'Know it',
        color: '#4ADE80',
      },
      {
        icon: XCircle,
        value: totalCards - masteredCount,
        label: 'Still learning',
        color: '#F87171',
      },
      {
        icon: BookOpen,
        value: passNumber,
        label: 'Passes',
        color: '#FFCD1F',
      },
    ];

    return (
      <div className="fixed inset-0 z-50 overflow-y-auto bg-[#0A092D] text-white">
        {/* Ambient background */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: perfect
              ? 'radial-gradient(ellipse 80% 60% at 50% 0%, rgba(255,205,31,0.10), transparent 60%), radial-gradient(ellipse 70% 60% at 50% 100%, rgba(66,85,255,0.12), transparent 60%)'
              : 'radial-gradient(ellipse 70% 55% at 50% 30%, rgba(66,85,255,0.12), transparent 60%)',
          }}
        />

        {perfect && <Confetti />}

        {/* Brand mark */}
        <div className="absolute top-6 left-6 flex items-center gap-2.5 select-none">
          <Logo size={30} />
          <span className="logo-font text-xl text-[#939BB4] tracking-wide">Grimoire</span>
        </div>

        <button
          onClick={onExit}
          className="absolute top-6 right-6 p-2 rounded-xl text-[#939BB4] hover:text-white hover:bg-[#2E3856] transition"
          title="Exit (Esc)"
        >
          <X className="w-5 h-5" />
        </button>

        {/* ── Content column ── */}
        <div className="relative min-h-full flex flex-col items-center justify-center px-6 py-16 sm:py-20">
          {/* Animated trophy medallion */}
          <div className="relative mb-10">
            {/* Pulsing halo */}
            <div
              className="absolute inset-[-28px] rounded-full animate-halo-pulse"
              style={{
                background: 'radial-gradient(circle, rgba(255,205,31,0.28), transparent 65%)',
              }}
            />
            {/* Medallion disc */}
            <div
              className="relative w-28 h-28 rounded-full flex items-center justify-center border border-[#FFCD1F]/30"
              style={{
                background:
                  'linear-gradient(160deg, rgba(255,205,31,0.16), rgba(66,85,255,0.10) 60%, rgba(26,29,61,0.9))',
              }}
            >
              {/* Shine sweep across the cup */}
              <div className="absolute inset-0 rounded-full overflow-hidden">
                <div
                  className="animate-shine-sweep absolute top-0 bottom-0 w-1/3"
                  style={{
                    background:
                      'linear-gradient(90deg, transparent, rgba(255,255,255,0.28), transparent)',
                  }}
                />
              </div>
              <div className="animate-trophy-pop">
                <Trophy
                  className="animate-trophy-float w-14 h-14 text-[#FFCD1F]"
                  style={{ filter: 'drop-shadow(0 0 12px rgba(255,205,31,0.55))' }}
                />
              </div>
              {/* Orbiting sparkles */}
              <Sparkles
                className="animate-sparkle absolute -top-1.5 -right-1.5 w-5 h-5 text-[#FFCD1F]"
                style={{ animationDelay: '0.2s' }}
              />
              <Sparkles
                className="animate-sparkle absolute -bottom-1 -left-2 w-4 h-4 text-[#9F7AEA]"
                style={{ animationDelay: '0.9s' }}
              />
              <Sparkles
                className="animate-sparkle absolute top-2 -left-3 w-3.5 h-3.5 text-[#4255FF]"
                style={{ animationDelay: '1.5s' }}
              />
            </div>
          </div>

          {/* Headline */}
          <div className="animate-rise-in flex flex-col items-center mb-10">
            <h1 className="font-display text-4xl sm:text-5xl text-white mb-3">
              {perfect ? 'Perfect Recall' : 'Session Complete'}
            </h1>
            <p className="flex items-center gap-2 text-sm text-[#939BB4]">
              <span className="w-8 h-px bg-[#2E3856]" />
              {deckTitle}
              <span className="w-8 h-px bg-[#2E3856]" />
            </p>
          </div>

          {/* Score ring */}
          <div
            className="animate-rise-in relative w-40 h-40 mb-12"
            style={{ animationDelay: '0.15s' }}
          >
            <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
              <circle cx="60" cy="60" r="52" fill="none" stroke="#1A1D3D" strokeWidth="9" />
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke={perfect ? '#FFCD1F' : '#4255FF'}
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={`${CIRC}`}
                strokeDashoffset={`${CIRC * (1 - pct / 100)}`}
                className="animate-ring-draw transition-all duration-700"
                style={{
                  filter: perfect
                    ? 'drop-shadow(0 0 8px rgba(255,205,31,0.5))'
                    : 'drop-shadow(0 0 6px rgba(66,85,255,0.45))',
                }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-4xl font-extrabold tabular-nums">{pct}%</span>
              <span className="mt-1 text-[10px] text-[#939BB4] uppercase tracking-[0.2em]">
                mastered
              </span>
            </div>
          </div>

          {/* Stat tiles */}
          <div className="grid grid-cols-3 gap-4 sm:gap-5 mb-12 w-full max-w-lg">
            {stats.map((s, i) => (
              <div
                key={s.label}
                className="animate-rise-in flex flex-col items-center gap-2 rounded-2xl bg-[#12153A] border border-[#1F2347] px-4 py-5"
                style={{ animationDelay: `${0.3 + i * 0.12}s` }}
              >
                <s.icon className="w-4 h-4" style={{ color: s.color }} />
                <span className="text-2xl font-bold tabular-nums">{s.value}</span>
                <span className="text-[11px] text-[#939BB4]">{s.label}</span>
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
              className="flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl bg-[#2E3856] hover:bg-[#3B476B] text-sm font-bold transition"
            >
              <RotateCcw className="w-4 h-4" />
              Study again
            </button>
            <button
              onClick={onExit}
              className="flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl bg-[#4255FF] hover:bg-[#3546E0] text-sm font-bold transition hover:shadow-[0_0_24px_rgba(66,85,255,0.4)]"
            >
              Back to deck
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <p
            className="animate-rise-in mt-10 text-xs text-[#586380]"
            style={{ animationDelay: '0.8s' }}
          >
            R to study again &nbsp;·&nbsp; Esc to exit
          </p>
        </div>
      </div>
    );
  }

  if (!current) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#0A092D] flex flex-col text-white">
      {/* ── Header bar ── */}
      <div className="shrink-0 flex items-center justify-between px-6 py-4 bg-[#040505]">
        <div className="flex items-center gap-3">
          <button
            onClick={onExit}
            className="p-2 rounded-lg text-[#939BB4] hover:text-white hover:bg-[#2E3856] transition"
            title="Exit study mode (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
          <div>
            <p className="text-xs text-[#939BB4] font-semibold uppercase tracking-wider">
              Study Mode
            </p>
            <p className="text-sm font-bold text-white leading-tight">{deckTitle}</p>
          </div>
        </div>

        {/* Progress */}
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex flex-col items-end gap-1">
            <span className="text-xs text-[#939BB4]">
              {masteredCount} / {totalCards} mastered
            </span>
            <div className="w-40 h-1.5 bg-[#1A1D3D] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#4255FF] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
          <span className="text-xs font-bold text-[#586380] bg-[#1A1D3D] px-2.5 py-1 rounded-full">
            Pass {passNumber}
          </span>
        </div>
      </div>

      {/* ── Card stage ── */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-8 gap-6">
        {/* Remaining badge */}
        <p className="text-xs text-[#586380]">
          {remaining} card{remaining !== 1 ? 's' : ''} remaining this pass
        </p>

        {/* The card */}
        <div
          onClick={() => !isFlipped && dispatch({ type: 'FLIP' })}
          className={`w-full max-w-2xl min-h-72 rounded-3xl flex flex-col justify-between p-10 transition-colors duration-200 select-none
            ${isFlipped
              ? 'bg-[#2E3856] cursor-default'
              : 'bg-[#1A1D3D] hover:bg-[#20244A] cursor-pointer'
            }`}
        >
          {/* Label */}
          <span className="text-xs font-bold uppercase tracking-widest text-[#586380]">
            {isFlipped ? 'Definition' : 'Term'}
          </span>

          {/* Content */}
          <div className="flex-1 flex items-center justify-center py-8">
            <p
              className={`text-center transition-all duration-150 ${
                isFlipped
                  ? 'text-xl sm:text-2xl font-normal text-[#D9DDE8] leading-relaxed'
                  : 'text-2xl sm:text-4xl font-bold text-white'
              }`}
            >
              {isFlipped ? current.card.definition : current.card.term}
            </p>
          </div>

          {/* Flip hint */}
          {!isFlipped && (
            <div className="flex items-center justify-center gap-1.5 text-xs text-[#586380]">
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Click or press Space to reveal</span>
            </div>
          )}
        </div>

        {/* ── Action buttons (shown after flip) ── */}
        {isFlipped ? (
          <div className="flex gap-4">
            <button
              onClick={() => dispatch({ type: 'STILL_LEARNING' })}
              className="flex items-center gap-2.5 px-7 py-3.5 rounded-2xl bg-[#F87171]/15 hover:bg-[#F87171]/25 text-[#F87171] font-bold text-sm transition"
            >
              <XCircle className="w-5 h-5" />
              Still learning
              <span className="ml-1 text-[10px] text-[#F87171]/60 font-normal">← 2</span>
            </button>
            <button
              onClick={() => dispatch({ type: 'KNOW_IT' })}
              className="flex items-center gap-2.5 px-7 py-3.5 rounded-2xl bg-[#4ADE80]/15 hover:bg-[#4ADE80]/25 text-[#4ADE80] font-bold text-sm transition"
            >
              <CheckCircle2 className="w-5 h-5" />
              Know it
              <span className="ml-1 text-[10px] text-[#4ADE80]/60 font-normal">→ 1</span>
            </button>
          </div>
        ) : (
          <div className="h-14" /> /* spacer so layout doesn't jump */
        )}

        {/* Keyboard hint */}
        <div className="flex items-center gap-1.5 text-[11px] text-[#586380]">
          <Keyboard className="w-3.5 h-3.5" />
          <span>Space / Enter = flip &nbsp;·&nbsp; 1 / → = Know it &nbsp;·&nbsp; 2 / ← = Still learning &nbsp;·&nbsp; Esc = exit</span>
        </div>
      </div>
    </div>
  );
}
