"use client";

import React, { useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { FlashcardDeck } from '../data/types';
import { useDialogA11y } from '../hooks/useDialogA11y';
import { motion } from 'framer-motion';

interface CreateDeckModalProps {
  onClose: () => void;
  onCreateDeck: (deck: FlashcardDeck) => void;
}

/**
 * New-deck dialog — its ONLY purpose is to create a new (empty) deck.
 * It does not add cards. Cards are added separately (Add cards dialog /
 * Add Card flow). Minimal, eerie, palette-only.
 */
export default function CreateDeckModal({ onClose, onCreateDeck }: CreateDeckModalProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);

  useDialogA11y({ panelRef, onClose, initialFocusRef: titleInputRef });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const now = Date.now();
    const created: FlashcardDeck = {
      id: `deck-${now}`,
      title: title.trim(),
      category: category.trim() || 'General',
      cardCount: 0,
      lastStudied: 'Never',
      cards: [], // empty deck; cards added separately
    };

    onCreateDeck(created);
  };

  return (
    <motion.div
      key="createDeck"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className="fixed inset-0 bg-[var(--backdrop)] z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <motion.div
        ref={panelRef}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 8 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        className="bg-[var(--surface-modal)] border border-[var(--border-modal)] rounded-2xl w-full max-w-md p-8 shadow-[var(--shadow-modal)]"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 mb-8">
          <h2 id={titleId} className="text-base font-semibold text-[var(--text-primary)]">New deck</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Minimal form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="deck-title" className="block text-xs text-[var(--text-secondary)] mb-2">
              Title
            </label>
            <input
              id="deck-title"
              ref={titleInputRef}
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Untitled"
              className="control-flat rounded-lg w-full px-4 py-3 text-sm"
            />
          </div>

          <div>
            <label htmlFor="deck-category" className="block text-xs text-[var(--text-secondary)] mb-2">
              Category
            </label>
            <input
              id="deck-category"
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="General"
              className="control-flat rounded-lg w-full px-4 py-3 text-sm"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!title.trim()}
              className="px-5 py-2 rounded-lg bg-[var(--gold)] hover:bg-[var(--gold-hover)] disabled:bg-[var(--surface-disabled)] disabled:text-[var(--text-disabled)] disabled:cursor-not-allowed text-xs font-semibold text-[var(--text-on-gold)] transition"
            >
              Create deck
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
