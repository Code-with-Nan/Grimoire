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
        <h1 className="text-[28px] font-semibold text-[var(--text-primary)] mb-2">
          {activeNav === 'home' ? 'Welcome back' : 'Your library'}
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Select a deck.
        </p>
      </div>

      {decks.length === 0 ? (
        <p className="text-sm text-[var(--text-tertiary)] py-12 text-center">
          No decks found.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {decks.map((deck) => (
            <div
              key={deck.id}
              onClick={() => onSelectDeck(deck.id)}
              className="rounded-2xl p-6 cursor-pointer transition flex flex-col justify-between gap-6 group"
              style={{ background: 'var(--gradient-deck)' }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLDivElement).style.background = 'var(--gradient-deck-hover)'; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.background = 'var(--gradient-deck)'; }}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-[var(--text-tertiary)] uppercase tracking-widest flex items-center gap-2">
                    <Layers className="w-4 h-4" />
                    {deck.category}
                  </span>
                  <button
                    onClick={(e) => { e.stopPropagation(); onDeleteDeck(deck.id); }}
                    className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-on-oxblood)] hover:bg-[var(--oxblood-fill)] transition opacity-0 group-hover:opacity-100"
                    title="Delete deck"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <h3 className="text-base text-[var(--text-primary)]">{deck.title}</h3>
              </div>
              <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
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
