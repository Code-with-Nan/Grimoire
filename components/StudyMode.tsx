"use client";

import { useEffect, useReducer, useCallback, useRef } from 'react';
import {
  X,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Keyboard,
} from 'lucide-react';
import { Flashcard, StudySessionResult } from '../data/types';
import { motion, useReducedMotion } from 'framer-motion';
import { STUDY_RESULTS_EVENT } from '../hooks/useEerieAmbience';
import { useDialogA11y } from '../hooks/useDialogA11y';
import { gsap } from 'gsap';

// ─── Types ──────────────────────────────────────────────────────────────────

interface StudyCard {
  card: Flashcard;
  round: number; // which pass this card is in (starts at 1)
}

type Phase = 'studying' | 'results';

const MAX_ROUNDS = 2;

interface State {
  queue: StudyCard[];          // cards still to show this pass
  done: Flashcard[];           // cards the user marked "know it"
  lost: Flashcard[];           // cards that used both attempts without being known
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
    lost: [],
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

      const canRetry = state.current.round < MAX_ROUNDS;
      const requeue = canRetry
        ? [...state.requeue, state.current]
        : state.requeue;
      const lost = canRetry
        ? state.lost
        : [...state.lost, state.current.card];
      const nextQueue = state.queue;

      if (nextQueue.length === 0 && requeue.length === 0) {
        // Every card has now been mastered or has used its final attempt.
        return {
          ...state,
          lost,
          current: null,
          queue: [],
          requeue: [],
          isFlipped: false,
          phase: 'results',
        };
      }

      if (nextQueue.length === 0) {
        // Pass over — start the single retry pass with the requeue pile
        const newPass = shuffle(requeue).map((sc) => ({
          ...sc,
          round: sc.round + 1,
        }));
        return {
          ...state,
          lost,
          requeue: [],
          queue: newPass.slice(1),
          current: newPass[0],
          isFlipped: false,
          passNumber: state.passNumber + 1,
        };
      }

      return {
        ...state,
        lost,
        requeue,
        queue: nextQueue.slice(1),
        current: nextQueue[0],
        isFlipped: false,
      };
    }

    case 'RESTART':
      return buildInitialState(
        // reconstruct full deck from done + lost + requeue + current + queue
        [
          ...state.done,
          ...state.lost,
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
  onComplete?: (result: StudySessionResult) => void;
}

export default function StudyMode({
  deckTitle,
  cards,
  onExit,
  onComplete,
}: StudyModeProps) {
  const [state, dispatch] = useReducer(reducer, cards, buildInitialState);
  const reduceMotion = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);
  const cardControlRef = useRef<HTMLButtonElement>(null);
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);

  useDialogA11y({ panelRef, onClose: onExit, initialFocusRef: cardControlRef });

  const { current, isFlipped, phase, done, lost, totalCards, passNumber, queue } = state;

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  // Progress: unique cards mastered in this overall session
  const remaining = (current ? 1 : 0) + queue.length;
  const masteredCount = done.length;
  const lostCount = lost.length;
  const progressPct =
    totalCards > 0 && masteredCount === totalCards
      ? 100
      : totalCards > 0
        ? Math.min(99, Math.round((masteredCount / totalCards) * 100))
        : 0;

  // ── Keyboard shortcuts ──
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      const target = e.target instanceof HTMLElement ? e.target : null;
      if (
        target &&
        (target.isContentEditable ||
          target.closest(
            'input, textarea, select, [contenteditable="true"], [contenteditable=""], [contenteditable="plaintext-only"]'
          ))
      ) {
        return;
      }

      if (phase === 'results') {
        if (e.key === 'r' || e.key === 'R') dispatch({ type: 'RESTART' });
        return;
      }

      // Space/Enter on a focused control should activate that control natively.
      const isControl = target?.closest('button, a, [role="button"], [role="link"]');
      if (isControl && (e.key === ' ' || e.key === 'Enter')) return;

      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (!isFlipped) dispatch({ type: 'FLIP' });
        return;
      }

      if (isFlipped) {
        if (e.key === 'ArrowRight' || e.key === '1') {
          e.preventDefault();
          dispatch({ type: 'KNOW_IT' });
        }
        if (e.key === 'ArrowLeft' || e.key === '2') {
          e.preventDefault();
          dispatch({ type: 'STILL_LEARNING' });
        }
      }
    },
    [phase, isFlipped]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // ── GSAP ephemeral entrance for the results medallion ──
  const resultsRef = useRef<HTMLDivElement>(null);

  // Notify eerie ambience: study results (pass OR failed) → distorted + noise, then calm
  useEffect(() => {
    if (phase !== 'results') return;
    window.dispatchEvent(
      new CustomEvent(STUDY_RESULTS_EVENT, {
        detail: { passed: totalCards > 0 && masteredCount === totalCards },
      })
    );
  }, [phase, masteredCount, totalCards]);

  // Record exactly one completed session per run. A restart starts a new run.
  useEffect(() => {
    if (phase === 'studying') {
      completedRef.current = false;
      return;
    }

    if (completedRef.current) return;
    completedRef.current = true;
    onCompleteRef.current?.({
      totalCards,
      mastered: masteredCount,
      lost: lostCount,
      passes: passNumber,
    });
  }, [phase, totalCards, masteredCount, lostCount, passNumber]);
  useEffect(() => {
    if (phase !== 'results' || !resultsRef.current) return;

    if (reduceMotion) {
      gsap.set(resultsRef.current, { clearProps: 'transform,opacity' });
      return;
    }

    const tween = gsap.fromTo(
      resultsRef.current,
      { scale: 0.6, opacity: 0 },
      { scale: 1, opacity: 1, duration: 0.55, ease: 'back.out(1.6)' }
    );

    return () => {
      tween.kill();
    };
  }, [phase, reduceMotion]);

  // Keep focus in a meaningful place when the view or current card changes.
  useEffect(() => {
    if (phase === 'results') {
      panelRef.current?.focus();
    } else {
      cardControlRef.current?.focus();
    }
  }, [phase, current?.card.id, current?.round]);





if (phase === 'results') {
  const perfect = totalCards > 0 && masteredCount === totalCards;
  const pct = perfect
    ? 100
    : totalCards > 0
      ? Math.min(99, Math.round((masteredCount / totalCards) * 100))
      : 0;

  return (
    <motion.div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Study results: ${pct}% mastered`}
      tabIndex={-1}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduceMotion ? 0.15 : 0.5 }}
      className="fixed inset-0 z-50 text-[var(--text-primary)] overflow-hidden"
      style={{ background: 'var(--gradient-results)' }}
    >
      <button
        type="button"
        onClick={onExit}
        aria-label="Exit study mode"
        className="absolute top-8 right-9 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition"
      >
        <X size={19} strokeWidth={1.5} />
      </button>

      <main className="min-h-screen w-full flex flex-col justify-center px-8 sm:px-16 lg:px-24">

        {/* Heading */}
        <motion.h1
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: reduceMotion ? 0 : 0.2, duration: reduceMotion ? 0.15 : 0.3 }}
          className={`logo-font text-3xl sm:text-5xl lg:text-6xl mb-6 ${perfect ? 'text-[var(--success)]' : 'text-[var(--error)]'}`}
        >
          {perfect ? 'It remembers.' : 'It forgets.'}
        </motion.h1>

        {/* Score */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            delay: reduceMotion ? 0 : 0.35,
            duration: reduceMotion ? 0.2 : 0.7,
          }}
          className="font-serif font-normal leading-[0.85] tracking-[-0.08em] text-[clamp(130px,25vw,340px)]"
        >
          {pct}<span className={perfect ? 'text-[var(--success)]' : 'text-[var(--error)]'}>%</span>
        </motion.div>

        {/* Statistics */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: reduceMotion ? 0 : 0.7, duration: reduceMotion ? 0.15 : 0.3 }}
          className="flex gap-12 sm:gap-20 mt-12"
        >
          <div>
            <p className="text-2xl sm:text-3xl tabular-nums text-[var(--success)]">{masteredCount}</p>
            <p className="text-[9px] tracking-widest text-[var(--text-muted)] mt-2">KEPT</p>
          </div>

          <div>
            <p className="text-2xl sm:text-3xl text-[var(--error)] tabular-nums">
              {lostCount}
            </p>
            <p className="text-[9px] tracking-widest text-[var(--text-muted)] mt-2">LOST</p>
          </div>

          <div>
            <p className="text-2xl sm:text-3xl tabular-nums">{passNumber}</p>
            <p className="text-[9px] tracking-widest text-[var(--text-muted)] mt-2">TRIES</p>
          </div>
        </motion.div>

        {/* Actions */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: reduceMotion ? 0 : 0.9, duration: reduceMotion ? 0.15 : 0.3 }}
          className="absolute bottom-10 right-9 sm:right-16 flex items-center gap-8"
        >
          <button
            type="button"
            onClick={() => dispatch({ type: 'RESTART' })}
            className="text-xs tracking-[0.2em] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
          >
            REPEAT
          </button>

          <button
            type="button"
            onClick={onExit}
            className="text-xs tracking-[0.2em] text-[var(--text-error)] hover:text-[var(--text-primary)] transition"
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
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Study mode: ${deckTitle}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduceMotion ? 0.15 : 0.3 }}
      className="fixed inset-0 z-50 bg-[var(--surface-page)] flex flex-col text-[var(--text-primary)]"
    >
      {/* ── Header bar ── */}
      <div className="shrink-0 flex items-center justify-between px-6 py-4 bg-[var(--surface-page)]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onExit}
            aria-label="Exit study mode"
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
            <div
              role="progressbar"
              aria-label="Study progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPct}
              className="w-40 h-1.5 bg-[var(--progress-track)] rounded-full overflow-hidden"
            >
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
          className={`relative w-full max-w-2xl min-h-72 rounded-3xl border border-[var(--border-card)] flex flex-col justify-between p-10 transition-all duration-200 select-none
            ${isFlipped
              ? ''
              : 'hover:brightness-110'
            }`}
          style={{ background: isFlipped ? 'var(--gradient-card-back)' : 'var(--gradient-card-front)' }}
        >
          {/* Full-card reveal target, separate from the action buttons */}
          <button
            ref={cardControlRef}
            type="button"
            onClick={() => !isFlipped && dispatch({ type: 'FLIP' })}
            aria-label={isFlipped ? 'Definition revealed' : 'Reveal definition'}
            aria-pressed={isFlipped}
            className={`absolute inset-0 z-0 w-full h-full rounded-3xl bg-transparent ${
              isFlipped ? 'cursor-default' : 'cursor-pointer'
            }`}
          />

          {/* Label */}
          <span className="relative z-10 pointer-events-none text-xs font-bold uppercase tracking-widest text-[var(--text-tertiary)]">
            {isFlipped ? 'Definition' : 'Term'}
          </span>

          {/* Content */}
          <div className="relative z-10 pointer-events-none flex-1 flex items-center justify-center py-8">
            <p
              aria-live="polite"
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
            <div className="relative z-10 pointer-events-none flex items-center justify-center gap-1.5 text-xs text-[var(--text-tertiary)]">
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reveal</span>
            </div>
          )}
        </div>

        {/* ── Action buttons (shown after flip) ── */}
        {isFlipped ? (
          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => dispatch({ type: 'STILL_LEARNING' })}
              className="flex items-center gap-2.5 px-7 py-3.5 rounded-2xl text-[var(--text-on-oxblood)] font-bold text-sm transition hover:brightness-95"
              style={{ background: 'var(--gradient-oxblood)' }}
            >
              <XCircle className="w-5 h-5" />
              Still learning
              <span className="ml-1 text-[10px] text-[var(--text-on-oxblood)] font-normal">← 2</span>
            </button>
            <button
              type="button"
              onClick={() => dispatch({ type: 'KNOW_IT' })}
              className="flex items-center gap-2.5 px-7 py-3.5 rounded-2xl text-[var(--text-on-success)] font-bold text-sm transition hover:brightness-105"
              style={{ background: 'var(--gradient-sage)' }}
            >
              <CheckCircle2 className="w-5 h-5" />
              Know it
              <span className="ml-1 text-[10px] text-[var(--text-on-success)] font-normal">→ 1</span>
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
