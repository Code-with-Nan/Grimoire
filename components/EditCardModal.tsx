"use client";

import React, { useState } from 'react';
import { X } from 'lucide-react';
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
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-[#1A1D3D] border border-[#2E3856] rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Edit Card</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#939BB4] hover:text-white hover:bg-[#2E3856]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase text-[#939BB4] mb-1">
              Term (Front)
            </label>
            <input
              type="text"
              required
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              className="w-full bg-[#0A092D] border border-[#2E3856] focus:border-[#4255FF] rounded-lg px-3.5 py-2.5 text-sm text-white outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-[#939BB4] mb-1">
              Definition (Back)
            </label>
            <textarea
              required
              rows={4}
              value={definition}
              onChange={(e) => setDefinition(e.target.value)}
              className="w-full bg-[#0A092D] border border-[#2E3856] focus:border-[#4255FF] rounded-lg px-3.5 py-2.5 text-sm text-white outline-none resize-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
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
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
