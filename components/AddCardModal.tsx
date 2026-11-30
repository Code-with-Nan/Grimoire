"use client";

import React, { useState } from 'react';
import { X, Plus, Trash2 } from 'lucide-react';
import { Flashcard } from '../data/types';

interface AddCardModalProps {
  deckTitle: string;
  onClose: () => void;
  onAdd: (cards: Omit<Flashcard, 'id'>[]) => void;
}

interface DraftCard {
  term: string;
  definition: string;
}

export default function AddCardModal({ deckTitle, onClose, onAdd }: AddCardModalProps) {
  const [cards, setCards] = useState<DraftCard[]>([{ term: '', definition: '' }]);

  const update = (idx: number, field: keyof DraftCard, value: string) =>
    setCards((prev) => prev.map((c, i) => (i === idx ? { ...c, [field]: value } : c)));

  const addRow = () => setCards((prev) => [...prev, { term: '', definition: '' }]);
  const removeRow = (idx: number) => setCards((prev) => prev.filter((_, i) => i !== idx));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const valid = cards.filter((c) => c.term.trim() && c.definition.trim());
    if (valid.length === 0) return;
    onAdd(valid.map((c) => ({ term: c.term.trim(), definition: c.definition.trim() })));
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-[#1A1D3D] border border-[#2E3856] rounded-2xl max-w-lg w-full p-6 shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between shrink-0 mb-5">
          <div>
            <h2 className="text-lg font-bold text-white">Add Cards</h2>
            <p className="text-xs text-[#939BB4] mt-0.5">to &ldquo;{deckTitle}&rdquo;</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#939BB4] hover:text-white hover:bg-[#2E3856]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 overflow-hidden">
          <div className="overflow-y-auto space-y-3 pr-1" style={{ maxHeight: '400px' }}>
            {cards.map((card, idx) => (
              <div
                key={idx}
                className="bg-[#0A092D] border border-[#2E3856] rounded-xl p-4 space-y-2.5 group"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-bold uppercase text-[#586380]">
                    Card {idx + 1}
                  </span>
                  {cards.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeRow(idx)}
                      className="p-1 rounded text-[#586380] hover:text-red-400 hover:bg-red-400/10 transition opacity-0 group-hover:opacity-100"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={card.term}
                  onChange={(e) => update(idx, 'term', e.target.value)}
                  placeholder="Front (Term)"
                  className="w-full bg-transparent border-b border-[#2E3856] focus:border-[#4255FF] py-1.5 text-sm text-white outline-none placeholder-[#586380]"
                />
                <textarea
                  rows={2}
                  value={card.definition}
                  onChange={(e) => update(idx, 'definition', e.target.value)}
                  placeholder="Back (Definition)"
                  className="w-full bg-transparent border-b border-[#2E3856] focus:border-[#4255FF] py-1.5 text-sm text-[#D9DDE8] outline-none resize-none placeholder-[#586380]"
                />
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addRow}
            className="flex items-center gap-2 text-xs font-bold text-[#4255FF] hover:text-[#7583FF] transition self-start"
          >
            <Plus className="w-3.5 h-3.5" />
            Another card
          </button>

          <div className="flex justify-end gap-2 pt-2 border-t border-[#2E3856] shrink-0">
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
              Add {cards.filter((c) => c.term.trim()).length || ''} Card
              {cards.filter((c) => c.term.trim()).length !== 1 ? 's' : ''}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
