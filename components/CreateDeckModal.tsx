"use client";

import React, { useState } from 'react';
import { X, Plus, Trash2 } from 'lucide-react';
import { FlashcardDeck, Flashcard } from '../data/types';

interface CreateDeckModalProps {
  onClose: () => void;
  onCreateDeck: (deck: FlashcardDeck) => void;
}

interface DraftCard {
  term: string;
  definition: string;
}

export default function CreateDeckModal({ onClose, onCreateDeck }: CreateDeckModalProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [cards, setCards] = useState<DraftCard[]>([{ term: '', definition: '' }]);

  const updateCard = (idx: number, field: keyof DraftCard, value: string) => {
    setCards((prev) =>
      prev.map((c, i) => (i === idx ? { ...c, [field]: value } : c))
    );
  };

  const addCard = () => setCards((prev) => [...prev, { term: '', definition: '' }]);

  const removeCard = (idx: number) =>
    setCards((prev) => prev.filter((_, i) => i !== idx));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validCards = cards.filter((c) => c.term.trim() && c.definition.trim());
    if (!title.trim() || validCards.length === 0) return;

    const now = Date.now();
    const created: FlashcardDeck = {
      id: `deck-${now}`,
      title: title.trim(),
      category: category.trim() || 'General',
      cardCount: validCards.length,
      lastStudied: 'Never',
      cards: validCards.map((c, i): Flashcard => ({
        id: `card-${now}-${i}`,
        term: c.term.trim(),
        definition: c.definition.trim(),
      })),
    };

    onCreateDeck(created);
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-[#1A1D3D] border border-[#2E3856] rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between shrink-0">
          <h2 className="text-lg font-bold text-white">Create Flashcard Deck</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#939BB4] hover:text-white hover:bg-[#2E3856]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 overflow-hidden">
          {/* Meta */}
          <div className="grid grid-cols-2 gap-3 shrink-0">
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-xs font-bold uppercase text-[#939BB4] mb-1">
                Deck Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Organic Chemistry"
                className="w-full bg-[#0A092D] border border-[#2E3856] focus:border-[#4255FF] rounded-lg px-3.5 py-2.5 text-sm text-white outline-none"
              />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-xs font-bold uppercase text-[#939BB4] mb-1">
                Subject / Category
              </label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g., Chemistry"
                className="w-full bg-[#0A092D] border border-[#2E3856] focus:border-[#4255FF] rounded-lg px-3.5 py-2.5 text-sm text-white outline-none"
              />
            </div>
          </div>

          {/* Cards */}
          <div className="flex flex-col gap-3 overflow-y-auto pr-1" style={{ maxHeight: '340px' }}>
            <div className="flex items-center justify-between shrink-0">
              <p className="text-xs font-bold text-[#7583FF] uppercase tracking-wider">
                Cards ({cards.filter((c) => c.term.trim()).length})
              </p>
              <button
                type="button"
                onClick={addCard}
                className="flex items-center gap-1.5 text-xs font-bold text-[#4255FF] hover:text-[#7583FF] transition"
              >
                <Plus className="w-3.5 h-3.5" />
                Add card
              </button>
            </div>

            {cards.map((card, idx) => (
              <div
                key={idx}
                className="bg-[#0A092D] border border-[#2E3856] rounded-xl p-4 space-y-2.5 relative group"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-bold uppercase text-[#586380]">
                    Card {idx + 1}
                  </span>
                  {cards.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeCard(idx)}
                      className="p-1 rounded text-[#586380] hover:text-red-400 hover:bg-red-400/10 transition opacity-0 group-hover:opacity-100"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={card.term}
                  onChange={(e) => updateCard(idx, 'term', e.target.value)}
                  placeholder="Front (Term)"
                  className="w-full bg-transparent border-b border-[#2E3856] focus:border-[#4255FF] py-1.5 text-sm text-white outline-none placeholder-[#586380]"
                />
                <textarea
                  rows={2}
                  value={card.definition}
                  onChange={(e) => updateCard(idx, 'definition', e.target.value)}
                  placeholder="Back (Definition)"
                  className="w-full bg-transparent border-b border-[#2E3856] focus:border-[#4255FF] py-1.5 text-sm text-[#D9DDE8] outline-none resize-none placeholder-[#586380]"
                />
              </div>
            ))}
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-2 shrink-0 border-t border-[#2E3856]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-bold text-[#939BB4] hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#4255FF] hover:bg-[#3546E0] text-xs font-bold text-white transition"
            >
              Create Deck
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
