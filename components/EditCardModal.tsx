"use client";

import React, { useState } from 'react';
import { X, Pencil } from 'lucide-react';
import { Flashcard } from '../data/types';

interface EditCardModalProps {
  card: Flashcard;
  onClose: () => void;
  onSave: (patch: Pick<Flashcard, 'term' | 'definition'>) => void;
}

export default function EditCardModal({ card, onClose, onSave }: EditCardModalProps) {
  const [term, setTerm] = useState(card.term);
  const [definition, setDefinition] = useState(card.definition);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!term.trim() || !definition.trim()) return;
    onSave({ term: term.trim(), definition: definition.trim() });
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Edit card"
    >
      <div className="bg-[#1A1D3D] rounded-3xl max-w-md w-full p-6">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-[#4255FF] flex items-center justify-center shrink-0">
              <Pencil className="w-4 h-4 text-white" />
            </div>
            <h2 className="text-base font-bold text-white">Edit Card</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-2 rounded-xl text-[#939BB4] hover:text-white hover:bg-[#2E3856] transition shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="edit-term" className="block text-[11px] font-bold uppercase tracking-widest text-[#939BB4] mb-1.5">
              Term (Front)
            </label>
            <input
              id="edit-term"
              type="text"
              required
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              className="control-flat rounded-xl"
            />
          </div>

          <div>
            <label htmlFor="edit-def" className="block text-[11px] font-bold uppercase tracking-widest text-[#939BB4] mb-1.5">
              Definition (Back)
            </label>
            <textarea
              id="edit-def"
              required
              rows={4}
              value={definition}
              onChange={(e) => setDefinition(e.target.value)}
              className="control-flat rounded-xl text-[#D9DDE8] resize-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-[#939BB4] hover:text-white hover:bg-[#2E3856] transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#4255FF] hover:bg-[#3546E0] text-xs font-bold text-white transition"
            >
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
