"use client";

import {
  RotateCcw,
  Volume2,
  Star,
  ChevronLeft,
  ChevronRight,
  Shuffle,
} from 'lucide-react';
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
  return (
    <div className="space-y-4">
      {/* Card */}
      <div
        onClick={onFlip}
        className="relative w-full min-h-[340px] bg-[#1A1D3D] hover:bg-[#20244A] border border-[#2E3856] rounded-2xl p-8 flex flex-col justify-between cursor-pointer transition-all shadow-xl select-none"
      >
        {/* Top Controls */}
        <div className="flex items-center justify-between text-[#939BB4]">
          <span className="text-xs font-bold uppercase tracking-widest">
            {isFlipped ? 'Definition' : 'Term'}
          </span>
          <div
            className="flex items-center gap-2"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="p-2 rounded-full hover:bg-[#2E3856] hover:text-white transition"
              title="Listen (Demo)"
            >
              <Volume2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => onToggleStar(currentCard.id)}
              className={`p-2 rounded-full hover:bg-[#2E3856] transition ${
                currentCard.starred
                  ? 'text-[#FFCD1F]'
                  : 'text-[#939BB4] hover:text-white'
              }`}
              title="Star card"
            >
              <Star
                className="w-4 h-4"
                fill={currentCard.starred ? '#FFCD1F' : 'none'}
              />
            </button>
          </div>
        </div>

        {/* Card Content */}
        <div className="my-auto py-6 text-center">
          <p
            className={`${
              isFlipped
                ? 'text-xl sm:text-2xl text-[#D9DDE8] font-normal leading-relaxed'
                : 'text-2xl sm:text-4xl text-white font-bold'
            }`}
          >
            {isFlipped ? currentCard.definition : currentCard.term}
          </p>
        </div>

        {/* Flip Hint */}
        <div className="text-center text-xs text-[#939BB4] flex items-center justify-center gap-1.5">
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Click card to flip</span>
        </div>
      </div>

      {/* Nav Bar */}
      <div className="flex items-center justify-between bg-[#1A1D3D] border border-[#2E3856] rounded-xl px-4 py-3">
        <button
          onClick={onShuffle}
          className="p-2 rounded-lg text-[#939BB4] hover:text-white hover:bg-[#2E3856] transition flex items-center gap-1.5 text-xs font-semibold"
          title="Shuffle"
        >
          <Shuffle className="w-4 h-4" />
          <span className="hidden sm:inline">Shuffle</span>
        </button>

        <div className="flex items-center gap-4">
          <button
            onClick={onPrev}
            className="w-10 h-10 rounded-full border border-[#2E3856] hover:border-[#4255FF] hover:bg-[#2E3856] flex items-center justify-center transition"
            aria-label="Previous card"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="text-sm font-bold text-[#D9DDE8] min-w-[60px] text-center">
            {currentIndex + 1} / {totalCards}
          </span>
          <button
            onClick={onNext}
            className="w-10 h-10 rounded-full border border-[#2E3856] hover:border-[#4255FF] hover:bg-[#2E3856] flex items-center justify-center transition"
            aria-label="Next card"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <button
          onClick={onFlip}
          className="px-3 py-1.5 rounded-lg bg-[#4255FF] hover:bg-[#3546E0] text-xs font-bold transition"
        >
          Flip
        </button>
      </div>
    </div>
  );
}
