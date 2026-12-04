"use client";

import { useState } from 'react';
import { Volume2, Star, ChevronLeft, ChevronRight, Shuffle, RotateCcw } from 'lucide-react';
import { motion } from 'framer-motion';
import { Flashcard } from '../data/types';

interface FlashcardStageProps {
  currentCard: Flashcard;
  currentIndex: number;
  totalCards: number;
  isFlipped: boolean;
  onFlip: () => void;
  onNext: () => void;
  onPrev: () => void;
  onShuffle: () => void;
  onToggleStar: (cardId: string) => void;
}

const MASTERY: Record<string, { label: string; className: string }> = {
  new: { label: 'New', className: 'text-[var(--text-tertiary)]' },
  learning: { label: 'Learning', className: 'text-[var(--oxblood)]' },
  mastered: { label: 'Mastered', className: 'text-[var(--gold)]' },
};

export default function FlashcardStage({
  currentCard,
  currentIndex,
  totalCards,
  isFlipped,
  onFlip,
  onNext,
  onPrev,
  onShuffle,
  onToggleStar,
}: FlashcardStageProps) {
  const [flippedOnce, setFlippedOnce] = useState(false);

  const handleFlip = () => {
    setFlippedOnce(true);
    onFlip();
  };

  const ghostBtn =
    'h-9 px-4 rounded-full text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition flex items-center gap-2';

  return (
    <div className="space-y-8">
      {/* The card */}
      <div
        className={`relative w-full aspect-[3/2] min-h-[280px] rounded-2xl border border-[var(--border-card)] transition-colors select-none ${isFlipped ? '' : 'hover:brightness-110'}`}
        style={{ background: isFlipped ? 'var(--gradient-card-back)' : 'var(--gradient-card-front)' }}
      >
        {/* Full-card flip target, separate from the corner actions */}
        <button
          type="button"
          onClick={handleFlip}
          aria-label={isFlipped ? 'Show term' : 'Show definition'}
          aria-pressed={isFlipped}
          className="absolute inset-0 z-0 w-full h-full rounded-2xl cursor-pointer bg-transparent"
        />

        <div className="relative z-10 h-full p-12 flex items-center justify-center pointer-events-none">
          {/* Card content — centered both ways */}
          <div className="w-full" aria-live="polite">
            <motion.p
              key={isFlipped ? 'back' : 'front'}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.18 }}
              className={`text-center px-8 leading-[1.3] ${
                isFlipped
                  ? 'text-base text-[var(--text-primary)] max-w-xl mx-auto'
                  : 'text-[32px] text-[var(--text-primary)]'
              }`}
            >
              {isFlipped ? currentCard.definition : currentCard.term}
            </motion.p>
          </div>

          {/* First-load hint only */}
          {!flippedOnce && (
            <span className="absolute bottom-4 left-1/2 -translate-x-1/2 text-xs text-[var(--text-tertiary)]">
              Flip
            </span>
          )}
        </div>

        {/* Mastery badge */}
        <div className="absolute bottom-4 left-4 z-20 pointer-events-none">
          <span className={`text-[10px] uppercase tracking-[0.2em] ${MASTERY[currentCard.mastery ?? 'new'].className}`}>
            {MASTERY[currentCard.mastery ?? 'new'].label}
          </span>
        </div>

        {/* Corner icons — 16px, 16px from corners, quiet until hover */}
        <button
          type="button"
          aria-label="Listen (demo, not available)"
          aria-disabled="true"
          className="absolute top-4 left-4 z-20 p-1 rounded-md text-[var(--text-secondary)] opacity-50 hover:opacity-100 hover:text-[var(--text-primary)] transition"
          title="Listen (Demo)"
        >
          <Volume2 className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => onToggleStar(currentCard.id)}
          aria-label={`${currentCard.starred ? 'Unstar' : 'Star'} card ${currentCard.term || 'without a term'}`}
          aria-pressed={!!currentCard.starred}
          className={`absolute top-4 right-4 z-20 p-1 rounded-md transition ${
            currentCard.starred
              ? 'text-[var(--gold)] opacity-100'
              : 'text-[var(--star-off)] hover:text-[var(--gold)]'
          }`}
          title={currentCard.starred ? 'Unstar card' : 'Star card'}
        >
          <Star className="w-4 h-4" fill={currentCard.starred ? 'var(--gold)' : 'none'} />
        </button>
      </div>


      {/* Controls — one centered row */}
      <div className="flex items-center justify-center gap-6">
        <button
          type="button"
          onClick={onShuffle}
          className={ghostBtn}
          aria-label="Shuffle cards"
          title="Shuffle"
        >
          <Shuffle className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onPrev}
            className="w-10 h-10 rounded-full bg-[var(--surface-sunken)] hover:bg-[var(--surface-hover)] text-[var(--text-primary)] hover:text-[var(--text-primary)] flex items-center justify-center transition"
            aria-label="Previous card"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span
            aria-label={`Card ${currentIndex + 1} of ${totalCards}`}
            aria-live="polite"
            className="text-sm text-[var(--text-secondary)] min-w-16 text-center tabular-nums"
          >
            {currentIndex + 1} / {totalCards}
          </span>
          <button
            type="button"
            onClick={onNext}
            className="w-10 h-10 rounded-full bg-[var(--surface-sunken)] hover:bg-[var(--surface-hover)] text-[var(--text-primary)] hover:text-[var(--text-primary)] flex items-center justify-center transition"
            aria-label="Next card"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleFlip}
          className={ghostBtn}
          aria-label="Flip card"
          title="Flip card"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
