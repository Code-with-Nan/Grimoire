"use client";

import { BookOpen, CheckCircle2 } from 'lucide-react';
import { FlashcardDeck } from '../data/types';

interface RightPanelProps {
  activeDeck: FlashcardDeck;
  currentIndex: number;
  onCreateDeck: () => void;
}

export default function RightPanel({
  activeDeck,
  currentIndex,
  onCreateDeck,
}: RightPanelProps) {
  const starredCount = activeDeck.cards.filter((c) => c.starred).length;
  const progress = Math.round(((currentIndex + 1) / activeDeck.cards.length) * 100);

  return (
    <div className="lg:col-span-4 space-y-5">
      {/* Quick Study Card */}
      <div className="bg-[#1A1D3D] border border-[#2E3856] rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#4255FF]/20 text-[#7583FF] flex items-center justify-center">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-white">Pure Flashcard Focus</h3>
            <p className="text-xs text-[#939BB4]">Zero distractions, just recall</p>
          </div>
        </div>
        <p className="text-xs text-[#D9DDE8] leading-relaxed">
          Grimoire strips away clutter so you can focus 100% on active recall with clean, fast
          flashcard decks.
        </p>
        <button
          onClick={onCreateDeck}
          className="w-full py-2.5 rounded-full bg-[#4255FF] hover:bg-[#3546E0] text-xs font-bold text-white transition"
        >
          Create a New Deck
        </button>
      </div>

      {/* Session Stats Card */}
      <div className="bg-gradient-to-b from-[#232754] to-[#1A1D3D] border border-[#2E3856] rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-[#FFCD1F]">
            Session Stats
          </span>
          <CheckCircle2 className="w-4 h-4 text-[#FFCD1F]" />
        </div>
        <div>
          <div className="text-2xl font-extrabold text-white">
            {starredCount} / {activeDeck.cards.length}
          </div>
          <p className="text-xs text-[#939BB4] mt-0.5">
            Starred cards for priority review in &ldquo;{activeDeck.title}&rdquo;
          </p>
        </div>
        <div className="w-full bg-[#0A092D] h-2 rounded-full overflow-hidden">
          <div
            className="bg-[#4255FF] h-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="text-[11px] text-[#939BB4]">
          Card {currentIndex + 1} of {activeDeck.cards.length} viewed
        </p>
      </div>
    </div>
  );
}
