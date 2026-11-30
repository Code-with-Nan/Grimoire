"use client";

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
  return (
    <div className="space-y-3 pt-2">
      <h2 className="text-base font-bold text-[#D9DDE8]">
        Cards in this deck ({cards.length})
      </h2>
      {cards.length === 0 ? (
        <p className="text-sm text-[#586380] py-4 text-center">
          No cards yet. Add some above!
        </p>
      ) : (
        <div className="space-y-2.5">
          {cards.map((card, idx) => (
            <div
              key={card.id}
              onClick={() => onSelectCard(idx)}
              className={`p-4 rounded-xl bg-[#1A1D3D] border transition cursor-pointer group ${
                idx === currentIndex
                  ? 'border-[#4255FF]'
                  : 'border-[#2E3856] hover:border-[#586380]'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                {/* Term */}
                <div className="sm:w-1/3 font-semibold text-sm text-white border-b sm:border-b-0 sm:border-r border-[#2E3856] pb-2 sm:pb-0 sm:pr-4">
                  {card.term}
                </div>
                {/* Definition + actions */}
                <div className="sm:w-2/3 text-sm text-[#D9DDE8] flex items-center justify-between gap-3">
                  <span className="flex-1 line-clamp-2">{card.definition}</span>
                  <div
                    className="flex items-center gap-1.5 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      onClick={() => onToggleStar(card.id)}
                      className={card.starred ? 'text-[#FFCD1F]' : 'text-[#586380] hover:text-white transition'}
                      title="Star"
                    >
                      <Star className="w-4 h-4" fill={card.starred ? '#FFCD1F' : 'none'} />
                    </button>
                    <button
                      onClick={() => onEditCard(card)}
                      className="text-[#586380] hover:text-[#7583FF] transition opacity-0 group-hover:opacity-100"
                      title="Edit"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => onDeleteCard(card.id)}
                      className="text-[#586380] hover:text-red-400 transition opacity-0 group-hover:opacity-100"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
