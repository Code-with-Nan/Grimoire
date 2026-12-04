"use client";

import { useState } from 'react';
import { Star, Pencil, Trash2 } from 'lucide-react';
import { Flashcard } from '../data/types';

interface CardListProps {
  cards: Flashcard[];
  currentIndex: number;
  onSelectCard: (index: number) => void;
  onToggleStar: (cardId: string) => void;
  onEditCard: (card: Flashcard) => void;
  onDeleteCard: (cardId: string) => void;
}

export default function CardList({
  cards,
  currentIndex,
  onSelectCard,
  onToggleStar,
  onEditCard,
  onDeleteCard,
}: CardListProps) {
  const [starredOnly, setStarredOnly] = useState(false);
  const starredCount = cards.filter((c) => c.starred).length;
  const visible = starredOnly ? cards.filter((c) => c.starred) : cards;

  return (
    <section>
      {/* Title 24px above the list */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-sm text-[var(--text-secondary)]">
          Cards{' '}
          <span className="text-[var(--text-tertiary)]">
            ({visible.length}
            {starredOnly ? ` of ${cards.length}` : ''})
          </span>
        </h2>
        {(starredCount > 0 || starredOnly) && (
          <button
            onClick={() => setStarredOnly((v) => !v)}
            aria-pressed={starredOnly}
            className={`h-8 px-4 rounded-full text-xs transition flex items-center gap-2 ${
              starredOnly
                ? 'bg-[var(--surface-active)] text-[var(--text-primary)]'
                : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)]'
            }`}
          >
            <Star
              className="w-4 h-4"
              fill={starredOnly ? 'var(--gold)' : 'none'}
            />
            Starred · {starredCount}
          </button>
        )}
      </div>

      {visible.length === 0 ? (
        <p className="text-sm text-[var(--text-tertiary)] py-8 text-center">
          {starredOnly ? 'No starred cards.' : 'No cards yet.'}
        </p>
      ) : (
        <div className="divide-y divide-[var(--border-subtle)]">
          {visible.map((card) => {
            const idx = cards.indexOf(card);
            const active = idx === currentIndex && !starredOnly;
            return (
              <div
                key={card.id}
                className={`group relative h-12 px-4 grid grid-cols-[1fr_1fr_40px] items-center gap-4 cursor-pointer transition-colors ${
                  active ? 'bg-[var(--surface-active)] shadow-[inset_2px_0_0_var(--gold)]' : 'hover:bg-[var(--surface-hover)]'
                }`}
              >
                {/* Full-row select target (kept separate from the action buttons) */}
                <button
                  type="button"
                  onClick={() => onSelectCard(idx)}
                  aria-label={`Select card ${card.term || 'without a term'}`}
                  aria-current={active ? 'true' : undefined}
                  className="absolute inset-0 z-0 w-full h-full cursor-pointer bg-transparent"
                />

                {/* Term — left */}
                <span className="text-sm text-[var(--text-primary)] truncate">
                  {card.term || '—'}
                </span>

                {/* Definition — right */}
                <span className="text-sm text-[var(--text-secondary)] truncate">
                  {card.definition || 'No definition yet'}
                </span>

                {/* Hover actions — appear just left of the star column */}
                <span className="absolute right-16 top-1/2 -translate-y-1/2 z-20 flex items-center gap-2 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 reveal-on-touch transition">
                  <button
                    type="button"
                    onClick={() => onEditCard(card)}
                    aria-label={`Edit card ${card.term || 'without a term'}`}
                    className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
                    title="Edit"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCard(card.id)}
                    aria-label={`Delete card ${card.term || 'without a term'}`}
                    className="text-[var(--text-secondary)] hover:text-[var(--text-on-oxblood)] hover:bg-[var(--oxblood-fill)] rounded transition"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </span>

                {/* Star — far right, 40px column */}
                <span className="relative z-20">
                  <button
                    type="button"
                    onClick={() => onToggleStar(card.id)}
                    aria-label={`${card.starred ? 'Unstar' : 'Star'} card ${card.term || 'without a term'}`}
                    aria-pressed={!!card.starred}
                    className={card.starred ? 'text-[var(--gold)]' : 'text-[var(--star-off)] hover:text-[var(--gold)] transition'}
                    title={card.starred ? 'Unstar' : 'Star'}
                  >
                    <Star className="w-4 h-4" fill={card.starred ? 'var(--gold)' : 'none'} />
                  </button>
                </span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
