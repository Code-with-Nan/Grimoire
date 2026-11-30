"use client";

import { Trash2 } from 'lucide-react';
import { ActiveNav, FlashcardDeck } from '../data/types';

interface DeckGridProps {
  activeNav: ActiveNav;
  decks: FlashcardDeck[];
  onSelectDeck: (deckId: string) => void;
  onDeleteDeck: (deckId: string) => void;
}

export default function DeckGrid({ activeNav, decks, onSelectDeck, onDeleteDeck }: DeckGridProps) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white mb-1">
          {activeNav === 'home' ? 'Welcome back to Grimoire' : 'Your Flashcard Library'}
        </h1>
        <p className="text-sm text-[#939BB4]">
          Select any deck below to start flipping through your flashcards.
        </p>
      </div>

      {decks.length === 0 ? (
        <p className="text-sm text-[#586380] py-10 text-center">
          No decks yet. Create your first deck!
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {decks.map((deck) => (
            <div
              key={deck.id}
              onClick={() => onSelectDeck(deck.id)}
              className="bg-[#1A1D3D] hover:bg-[#22264F] border border-[#2E3856] hover:border-[#4255FF] rounded-2xl p-5 cursor-pointer transition flex flex-col justify-between gap-4 group relative"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-[#7583FF] uppercase tracking-wider">
                    {deck.category}
                  </span>
                  <button
                    onClick={(e) => { e.stopPropagation(); onDeleteDeck(deck.id); }}
                    className="p-1 rounded text-[#586380] hover:text-red-400 hover:bg-red-400/10 transition opacity-0 group-hover:opacity-100"
                    title="Delete deck"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <h3 className="text-lg font-bold text-white">{deck.title}</h3>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-[#2E3856]/70 text-xs text-[#939BB4]">
                <span className="px-2.5 py-1 rounded-full bg-[#2E3856] text-white font-semibold">
                  {deck.cards.length} cards
                </span>
                <span>Studied {deck.lastStudied}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
