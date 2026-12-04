"use client";

import React, { useEffect, useId, useRef, useState } from 'react';
import { X, Plus } from 'lucide-react';
import { motion } from 'framer-motion';
import { Flashcard } from '../data/types';
import { useDialogA11y } from '../hooks/useDialogA11y';

interface AddCardModalProps {
  deckTitle: string;
  onClose: () => void;
  onAdd: (cards: Omit<Flashcard, 'id'>[]) => void;
}

interface DraftCard {
  term: string;
  definition: string;
}

const INPUT_BASE =
  'w-full px-4 rounded-xl bg-[var(--surface-input)] border border-[var(--border-control)] text-base text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] outline-none transition hover:border-[var(--border-control-hover)] focus:border-[var(--focus)] focus:shadow-[var(--focus-ring)]';

/** Definition textarea: starts at 48px and auto-grows with content */
function AutoTextarea({
  value,
  onChange,
  placeholder,
  labelId,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  labelId: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = '48px';
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  return (
    <textarea
      ref={ref}
      id={labelId}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      rows={1}
      className={`${INPUT_BASE} h-auto min-h-12 py-3 resize-none overflow-hidden leading-6`}
    />
  );
}

export default function AddCardModal({ deckTitle, onClose, onAdd }: AddCardModalProps) {
  const [cards, setCards] = useState<DraftCard[]>([{ term: '', definition: '' }]);
  const titleId = useId();
  const deckTitleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const firstInputRef = useRef<HTMLInputElement>(null);

  useDialogA11y({ panelRef, onClose, initialFocusRef: firstInputRef });

  const update = (idx: number, field: keyof DraftCard, value: string) =>
    setCards((prev) => prev.map((c, i) => (i === idx ? { ...c, [field]: value } : c)));

  const addRow = () => setCards((prev) => [...prev, { term: '', definition: '' }]);

  const removeRow = (idx: number) =>
    setCards((prev) => prev.filter((_, i) => i !== idx));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const valid = cards.filter((c) => c.term.trim() && c.definition.trim());
    if (valid.length === 0) return;
    onAdd(valid.map((c) => ({ term: c.term.trim(), definition: c.definition.trim() })));
  };

  const handleFormKeyDown = (e: React.KeyboardEvent<HTMLFormElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      e.currentTarget.requestSubmit();
    }
  };

  const validCount = cards.filter((c) => c.term.trim() && c.definition.trim()).length;
  const multi = cards.length > 1;

  return (
    <motion.div
      key="addCard"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className="fixed inset-0 z-50 bg-[var(--backdrop)] backdrop-blur-[6px] flex items-end sm:items-center sm:justify-center p-4 sm:p-8 pb-0 sm:pb-8"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={deckTitleId}
      onClick={onClose}
    >
      <motion.div
        ref={panelRef}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 8 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        className="w-full sm:max-w-[560px] bg-[var(--surface-modal)] border border-[var(--border-modal)] rounded-t-[20px] sm:rounded-[20px] shadow-[var(--shadow-modal)] p-8 max-h-[92vh] sm:max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4">
          <h2 id={titleId} className="text-[20px] font-semibold text-[var(--text-primary)]">New cards</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p id={deckTitleId} className="mt-1 text-sm text-[var(--text-secondary)]">in &ldquo;{deckTitle}&rdquo;</p>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          onKeyDown={handleFormKeyDown}
          className="flex flex-col min-h-0 flex-1 mt-6"
        >
          <div className="flex-1 min-h-0 overflow-y-auto">
            <div className="space-y-6">
              {cards.map((card, idx) => (
                <div key={idx} className="group relative flex gap-4">
                  {/* Row number — fixed 24px gutter, multiple rows only */}
                  {multi && (
                    <span
                      aria-hidden
                      className="w-6 shrink-0 pt-6 text-xs text-[var(--text-tertiary)] text-center tabular-nums"
                    >
                      {idx + 1}
                    </span>
                  )}

                  {/* Term / Definition — equal columns */}
                  <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                    <div>
                      <label
                        htmlFor={`card-term-${idx}`}
                        className="block text-xs text-[var(--text-secondary)] mb-2"
                      >
                        Term
                      </label>
                      <input
                        id={`card-term-${idx}`}
                        ref={idx === 0 ? firstInputRef : undefined}
                        type="text"
                        value={card.term}
                        onChange={(e) => update(idx, 'term', e.target.value)}
                        placeholder="e.g. hidden"
                        className={`${INPUT_BASE} h-12`}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`card-def-${idx}`}
                        className="block text-xs text-[var(--text-secondary)] mb-2"
                      >
                        Definition
                      </label>
                      <AutoTextarea
                        labelId={`card-def-${idx}`}
                        value={card.definition}
                        onChange={(v) => update(idx, 'definition', v)}
                        placeholder="e.g. not visible"
                      />
                    </div>
                  </div>

                  {/* Remove — hover only, multiple rows only */}
                  {multi && (
                    <button
                      type="button"
                      onClick={() => removeRow(idx)}
                      aria-label={`Remove card ${idx + 1}`}
                      className="absolute right-0 top-0 sm:static shrink-0 w-4 h-4 sm:mt-6 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-on-oxblood)] hover:bg-[var(--oxblood-fill)] transition opacity-0 group-hover:opacity-100 focus-visible:opacity-100 reveal-on-touch"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Add another row */}
            <button
              type="button"
              onClick={addRow}
              className="w-full h-11 mt-4 rounded-xl border border-dashed border-[var(--border-control)] text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-control-hover)] transition flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Add card
            </button>
          </div>

          {/* Footer */}
          <div className="mt-8 pt-6 border-t border-[var(--border-subtle)] flex items-center justify-between gap-4">
            <span className="text-sm text-[var(--text-sage)]">
              {validCount} of {cards.length} ready
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="h-10 px-4 rounded-xl text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={validCount === 0}
                className="h-10 min-w-[120px] px-4 rounded-xl bg-[var(--gold)] hover:bg-[var(--gold-hover)] text-sm font-semibold text-[var(--text-on-gold)] transition disabled:bg-[var(--surface-disabled)] disabled:text-[var(--text-disabled)] disabled:cursor-not-allowed"
              >
                Add {validCount || ''} card{validCount !== 1 ? 's' : ''}
              </button>
            </div>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
