"use client";

import { useState } from 'react';
import { Volume2, Star, ChevronLeft, ChevronRight, Shuffle, RotateCcw } from 'lucide-react';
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
    'h-9 px-4 rounded-full text-sm text-[#939BB4] hover:text-white hover:bg-[#1A1D3D] transition flex items-center gap-2';

  return (
    <div className="space-y-4">
      {/* The card */}
      <div
        onClick={handleFlip}
        className="relative w-full aspect-[3/2] min-h-[280px] rounded-2xl bg-[#1A1D3D] hover:bg-[#20244A] p-8 flex items-center justify-center cursor-pointer transition-colors select-none"
      >
        {/* Corner icons — 16px, 16px from corners, quiet until hover */}
        <button
          onClick={(e) => { e.stopPropagation(); }}
          className="absolute top-4 left-4 p-1 rounded-md text-[#939BB4] opacity-50 hover:opacity-100 hover:text-white transition"
          title="Listen (Demo)"
        >
          <Volume2 className="w-4 h-4" />
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); onToggleStar(currentCard.id); }}
          className={`absolute top-4 right-4 p-1 rounded-md transition ${
            currentCard.starred
              ? 'text-[#FFCD1F] opacity-100'
              : 'text-[#939BB4] opacity-50 hover:opacity-100 hover:text-white'
          }`}
          title="Star card"
        >
          <Star className="w-4 h-4" fill={currentCard.starred ? '#FFCD1F' : 'none'} />
        </button>

        {/* Card content — centered both ways */}
        <p
          className={`text-center px-8 leading-[1.3] ${
            isFlipped
              ? 'text-base text-[#D9DDE8] max-w-xl'
              : 'text-[32px] text-white'
          }`}
        >
          {isFlipped ? currentCard.definition : currentCard.term}
        </p>

        {/* First-load hint only */}
        {!flippedOnce && (
          <span className="absolute bottom-4 left-1/2 -translate-x-1/2 text-xs text-[#586380]">
            Click or press F to flip
          </span>
        )}
      </div>

      {/* Progress — single line under the card */}
      <p className="text-center text-xs text-[#586380]">
        Card {currentIndex + 1} of {totalCards}
      </p>

      {/* Controls — one centered row */}
      <div className="flex items-center justify-center gap-4">
        <button
          onClick={onShuffle}
          className={ghostBtn}
          title="Shuffle"
        >
          <Shuffle className="w-4 h-4" />
          <span className="hidden sm:inline">Shuffle</span>
        </button>

        <div className="flex items-center gap-4">
          <button
            onClick={onPrev}
            className="w-10 h-10 rounded-full bg-[#1A1D3D] hover:bg-[#2E3856] text-[#D9DDE8] hover:text-white flex items-center justify-center transition"
            aria-label="Previous card"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="text-sm text-[#939BB4] min-w-16 text-center tabular-nums">
            {currentIndex + 1} / {totalCards}
          </span>
          <button
            onClick={onNext}
            className="w-10 h-10 rounded-full bg-[#1A1D3D] hover:bg-[#2E3856] text-[#D9DDE8] hover:text-white flex items-center justify-center transition"
            aria-label="Next card"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <button
          onClick={handleFlip}
          className={ghostBtn}
          title="Flip card"
        >
          <RotateCcw className="w-4 h-4" />
          Flip
        </button>
      </div>
    </div>
  );
}
