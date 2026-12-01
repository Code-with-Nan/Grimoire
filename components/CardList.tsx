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
        <h2 className="text-sm text-[#939BB4]">
          Cards <span className="text-[#586380]">({visible.length})</span>
        </h2>
        {starredCount > 0 && (
          <button
            onClick={() => setStarredOnly((v) => !v)}
            className={`h-8 px-4 rounded-full text-xs transition flex items-center gap-2 ${
              starredOnly
                ? 'bg-[#1A1D3D] text-white'
                : 'text-[#586380] hover:text-white hover:bg-[#1A1D3D]'
            }`}
          >
            <Star
              className="w-4 h-4"
              fill={starredOnly ? '#FFCD1F' : 'none'}
            />
            Starred · {starredCount}
          </button>
        )}
      </div>

      {visible.length === 0 ? (
        <p className="text-sm text-[#586380] py-8 text-center">
          {starredOnly ? 'No starred cards in this deck.' : 'No cards yet. Add some above!'}
        </p>
      ) : (
        <div className="divide-y divide-white/[0.08]">
          {visible.map((card) => {
            const idx = cards.indexOf(card);
            const active = idx === currentIndex && !starredOnly;
            return (
              <div
                key={card.id}
                onClick={() => onSelectCard(idx)}
                className={`group relative h-12 px-4 grid grid-cols-[1fr_1fr_40px] items-center gap-4 cursor-pointer transition-colors ${
                  active ? 'bg-white/[0.04]' : 'hover:bg-white/[0.02]'
                }`}
              >
                {/* Term — left */}
                <span className="text-sm text-white truncate">
                  {card.term || '—'}
                </span>

                {/* Definition — right */}
                <span className="text-sm text-[#939BB4] truncate">
                  {card.definition || 'No definition yet'}
                </span>

                {/* Hover actions — appear just left of the star column */}
                <span
                  className="absolute right-16 top-1/2 -translate-y-1/2 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    onClick={() => onEditCard(card)}
                    className="text-[#586380] hover:text-white transition"
                    title="Edit"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onDeleteCard(card.id)}
                    className="text-[#586380] hover:text-red-400 transition"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </span>

                {/* Star — far right, 40px column */}
                <span onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={() => onToggleStar(card.id)}
                    className={card.starred ? 'text-[#FFCD1F]' : 'text-[#586380] hover:text-[#FFCD1F] transition'}
                    title="Star"
                  >
                    <Star className="w-4 h-4" fill={card.starred ? '#FFCD1F' : 'none'} />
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
