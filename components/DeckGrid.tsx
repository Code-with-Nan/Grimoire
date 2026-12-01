"use client";

import { Trash2, Layers } from 'lucide-react';
import { ActiveNav, FlashcardDeck } from '../data/types';

interface DeckGridProps {
  activeNav: ActiveNav;
  decks: FlashcardDeck[];
  onSelectDeck: (deckId: string) => void;
  onDeleteDeck: (deckId: string) => void;
}

export default function DeckGrid({ activeNav, decks, onSelectDeck, onDeleteDeck }: DeckGridProps) {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-[28px] font-semibold text-white mb-2">
          {activeNav === 'home' ? 'Welcome back' : 'Your library'}
        </h1>
        <p className="text-sm text-[#939BB4]">
          Select a deck to start flipping through its cards.
        </p>
      </div>

      {decks.length === 0 ? (
        <p className="text-sm text-[#586380] py-12 text-center">
          No decks found. Create your first deck!
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {decks.map((deck) => (
            <div
              key={deck.id}
              onClick={() => onSelectDeck(deck.id)}
              className="bg-[#1A1D3D] hover:bg-[#20244A] rounded-2xl p-6 cursor-pointer transition flex flex-col justify-between gap-6 group"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-[#586380] uppercase tracking-widest flex items-center gap-2">
                    <Layers className="w-4 h-4" />
                    {deck.category}
                  </span>
                  <button
                    onClick={(e) => { e.stopPropagation(); onDeleteDeck(deck.id); }}
                    className="p-1.5 rounded-lg text-[#586380] hover:text-red-400 hover:bg-[#2E3856] transition opacity-0 group-hover:opacity-100"
                    title="Delete deck"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <h3 className="text-base text-white">{deck.title}</h3>
              </div>
              <div className="flex items-center justify-between text-xs text-[#939BB4]">
                <span>{deck.cards.length} cards</span>
                <span>Studied {deck.lastStudied}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
