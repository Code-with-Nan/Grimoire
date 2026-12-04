"use client";

import { Trash2, Layers } from 'lucide-react';
import { ActiveNav, FlashcardDeck } from '../data/types';
import { formatLastStudied } from '../data/format';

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
              className="relative rounded-2xl p-6 cursor-pointer transition flex flex-col group"
              style={{ background: 'var(--gradient-deck)' }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLDivElement).style.background = 'var(--gradient-deck-hover)'; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.background = 'var(--gradient-deck)'; }}
            >
              {/* Full-card select target (kept separate from the delete action) */}
              <button
                type="button"
                onClick={() => onSelectDeck(deck.id)}
                aria-label={`Open deck ${deck.title}`}
                className="absolute inset-0 z-0 w-full h-full rounded-2xl cursor-pointer bg-transparent"
              />

              <div className="relative z-10 flex flex-1 flex-col justify-between gap-6 pointer-events-none">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-[var(--text-tertiary)] uppercase tracking-widest flex items-center gap-2">
                      <Layers className="w-4 h-4" />
                      {deck.category}
                    </span>
                  </div>
                  <h3 className="text-base text-[var(--text-primary)]">{deck.title}</h3>
                </div>
                <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                  <span>{deck.cards.length} cards</span>
                  <span>Studied {formatLastStudied(deck)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onDeleteDeck(deck.id)}
                aria-label={`Delete deck ${deck.title}`}
                className="absolute top-6 right-6 z-20 p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-on-oxblood)] hover:bg-[var(--oxblood-fill)] transition opacity-0 group-hover:opacity-100 focus-visible:opacity-100 reveal-on-touch"
                title="Delete deck"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
