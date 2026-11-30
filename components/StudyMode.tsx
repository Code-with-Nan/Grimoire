"use client";

import { useEffect, useReducer, useCallback } from 'react';
import {
  X,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Trophy,
  ArrowRight,
  Keyboard,
} from 'lucide-react';
import { Flashcard } from '../data/types';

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

  // ── Results screen ──
  if (phase === 'results') {
    const pct = Math.round((masteredCount / totalCards) * 100);
    return (
      <div className="fixed inset-0 z-50 bg-[#040405] flex flex-col items-center justify-center p-6 text-white">
        <button
          onClick={onExit}
          className="absolute top-5 right-5 p-2 rounded-lg text-[#939BB4] hover:text-white hover:bg-[#2E3856] transition"
          title="Exit"
        >
          <X className="w-5 h-5" />
        </button>

        <Trophy className="w-14 h-14 text-[#FFCD1F] mb-5" />

        <h1 className="text-3xl font-extrabold mb-1">Session Complete</h1>
        <p className="text-[#939BB4] text-sm mb-8">{deckTitle}</p>

        {/* Score ring */}
        <div className="relative w-32 h-32 mb-8">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
            <circle cx="60" cy="60" r="52" fill="none" stroke="#1A1D3D" strokeWidth="10" />
            <circle
              cx="60"
              cy="60"
              r="52"
              fill="none"
              stroke="#4255FF"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={`${2 * Math.PI * 52}`}
              strokeDashoffset={`${2 * Math.PI * 52 * (1 - pct / 100)}`}
              className="transition-all duration-700"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-extrabold">{pct}%</span>
            <span className="text-[10px] text-[#939BB4] uppercase tracking-wider">mastered</span>
          </div>
        </div>

        <div className="flex gap-8 mb-10 text-center">
          <div>
            <div className="text-2xl font-bold text-[#4ADE80]">{masteredCount}</div>
            <div className="text-xs text-[#939BB4]">Know it</div>
          </div>
          <div className="w-px bg-[#2E3856]" />
          <div>
            <div className="text-2xl font-bold text-[#F87171]">{totalCards - masteredCount}</div>
            <div className="text-xs text-[#939BB4]">Still learning</div>
          </div>
          <div className="w-px bg-[#2E3856]" />
          <div>
            <div className="text-2xl font-bold text-[#FFCD1F]">{passNumber}</div>
            <div className="text-xs text-[#939BB4]">Passes</div>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={() => dispatch({ type: 'RESTART' })}
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2E3856] hover:bg-[#3B476B] text-sm font-bold transition"
          >
            <RotateCcw className="w-4 h-4" />
            Study again
          </button>
          <button
            onClick={onExit}
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-[#4255FF] hover:bg-[#3546E0] text-sm font-bold transition"
          >
            Back to deck
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <p className="mt-6 text-xs text-[#586380]">
          R to study again &nbsp;·&nbsp; Esc to exit
        </p>
      </div>
    );
  }

  if (!current) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#040405] flex flex-col text-white">
      {/* ── Header bar ── */}
      <div className="shrink-0 flex items-center justify-between px-6 py-4 border-b border-[#1A1D3D]">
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
          className={`w-full max-w-2xl min-h-72 rounded-3xl border flex flex-col justify-between p-10 transition-all duration-200 select-none
            ${isFlipped
              ? 'bg-[#1A1D3D] border-[#4255FF]/40 cursor-default'
              : 'bg-[#0F1024] border-[#2E3856] hover:border-[#4255FF]/60 cursor-pointer'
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
              className="flex items-center gap-2.5 px-7 py-3.5 rounded-2xl border-2 border-[#F87171]/40 bg-[#F87171]/10 hover:bg-[#F87171]/20 text-[#F87171] font-bold text-sm transition"
            >
              <XCircle className="w-5 h-5" />
              Still learning
              <span className="ml-1 text-[10px] text-[#F87171]/50 font-normal">← 2</span>
            </button>
            <button
              onClick={() => dispatch({ type: 'KNOW_IT' })}
              className="flex items-center gap-2.5 px-7 py-3.5 rounded-2xl border-2 border-[#4ADE80]/40 bg-[#4ADE80]/10 hover:bg-[#4ADE80]/20 text-[#4ADE80] font-bold text-sm transition"
            >
              <CheckCircle2 className="w-5 h-5" />
              Know it
              <span className="ml-1 text-[10px] text-[#4ADE80]/50 font-normal">→ 1</span>
            </button>
          </div>
        ) : (
          <div className="h-14" /> /* spacer so layout doesn't jump */
        )}

        {/* Keyboard hint */}
        <div className="flex items-center gap-1.5 text-[11px] text-[#2E3856]">
          <Keyboard className="w-3.5 h-3.5" />
          <span>Space / Enter = flip &nbsp;·&nbsp; 1 / → = Know it &nbsp;·&nbsp; 2 / ← = Still learning &nbsp;·&nbsp; Esc = exit</span>
        </div>
      </div>
    </div>
  );
}
