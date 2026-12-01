"use client";

import React, { useState } from 'react';
import { X, Plus, Trash2, Layers, ClipboardPaste, PenLine } from 'lucide-react';
import { FlashcardDeck, Flashcard } from '../data/types';

interface CreateDeckModalProps {
  onClose: () => void;
  onCreateDeck: (deck: FlashcardDeck) => void;
}

interface DraftCard {
  term: string;
  definition: string;
}

/** Parse lines like "term - definition", "term: definition", "term	:: definition" */
function parsePastedCards(text: string): DraftCard[] {
  const out: DraftCard[] = [];
  text.split(/\r?\n/).forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    const match = trimmed.match(/^(.+?)\s*(?:\t+|-{1,2}|—|–|::|:|;)\s*(.+)$/);
    if (match) {
      out.push({ term: match[1].trim(), definition: match[2].trim() });
    }
  });
  return out;
}

export default function CreateDeckModal({ onClose, onCreateDeck }: CreateDeckModalProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [cards, setCards] = useState<DraftCard[]>([{ term: '', definition: '' }]);
  const [mode, setMode] = useState<'manual' | 'paste'>('manual');
  const [pasted, setPasted] = useState('');

  const updateCard = (idx: number, field: keyof DraftCard, value: string) => {
    setCards((prev) =>
      prev.map((c, i) => (i === idx ? { ...c, [field]: value } : c))
    );
  };

  const addCard = () => setCards((prev) => [...prev, { term: '', definition: '' }]);

  const removeCard = (idx: number) =>
    setCards((prev) => prev.filter((_, i) => i !== idx));

  const importPasted = () => {
    const parsed = parsePastedCards(pasted);
    if (parsed.length === 0) return;
    setCards((prev) => [...prev.filter((c) => c.term.trim() || c.definition.trim()), ...parsed]);
    setPasted('');
    setMode('manual');
  };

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

  const readyCount = cards.filter((c) => c.term.trim() && c.definition.trim()).length;
  const parsedPreview = parsePastedCards(pasted);

  return (
    <div
      className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Create flashcard deck"
    >
      <div className="bg-[#1A1D3D] rounded-3xl w-full max-w-xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-6 pt-5 pb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-[#4255FF] flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-white leading-tight truncate">
                Craft a deck
              </h2>
              <p className="text-xs text-[#939BB4] mt-0.5">Name your deck, then add cards</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-2 rounded-xl text-[#939BB4] hover:text-white hover:bg-[#2E3856] transition shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col min-h-0 flex-1 px-6">
          {/* Meta */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 shrink-0">
            <div>
              <label htmlFor="deck-title" className="block text-[12.5px] font-bold  tracking-widest text-[#939BB4] mb-1.5">
                Deck Title *
              </label>
              <input
                id="deck-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Organic Chemistry"
                className="control-flat rounded-xl p-4"
              />
            </div>
            <div>
              <label htmlFor="deck-category" className="block text-[12.5px] font-bold  tracking-widest text-[#939BB4] mb-1.5 ">
                Subject / Category
              </label>
              <input
                id="deck-category"
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g., Chemistry"
                className="control-flat rounded-xl p-4"
              />
            </div>
          </div>

          {/* Mode switch */}
          <div className="flex items-center gap-1 mt-4 p-1 rounded-2xl bg-[#0A092D] w-fit shrink-0">
            <button
              type="button"
              onClick={() => setMode('manual')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${mode === 'manual' ? 'bg-[#4255FF] text-white' : 'text-[#939BB4] hover:text-white'
                }`}
            >
              <PenLine className="w-3.5 h-3.5" />
              Manual
            </button>
            <button
              type="button"
              onClick={() => setMode('paste')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${mode === 'paste' ? 'bg-[#4255FF] text-white' : 'text-[#939BB4] hover:text-white'
                }`}
            >
              <ClipboardPaste className="w-3.5 h-3.5" />
              Quick paste
            </button>
          </div>

          {mode === 'paste' ? (
            <div className="flex flex-col gap-3 pt-4 flex-1 min-h-0">
              <p className="text-xs text-[#939BB4] leading-relaxed">
                One card per line. Separate term and definition with
                <span className="text-[#D9DDE8]"> - </span>, <span className="text-[#D9DDE8]">:</span>, or a tab.
              </p>
              <textarea
                rows={8}
                value={pasted}
                onChange={(e) => setPasted(e.target.value)}
                placeholder={'Aorta - Carries oxygenated blood from the heart\nVena cava : Returns blood to the heart'}
                className="control-flat rounded-2xl flex-1 resize-none text-sm leading-relaxed p-4"
              />
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-[#586380]">
                  {parsedPreview.length} card{parsedPreview.length !== 1 ? 's' : ''} detected
                </span>
                <button
                  type="button"
                  onClick={importPasted}
                  disabled={parsedPreview.length === 0}
                  className="px-4 py-2 rounded-xl bg-[#4255FF] hover:bg-[#3546E0] disabled:bg-[#2E3856] disabled:text-[#586380] text-xs font-bold text-white transition disabled:cursor-not-allowed"
                >
                  Add
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col min-h-0 flex-1 pt-4">
              <div className="flex items-center justify-between gap-2 mb-2.5 shrink-0">
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#7583FF]">
                  Cards · {readyCount} ready
                </span>
                <button
                  type="button"
                  onClick={addCard}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#0A092D] text-[11px] font-bold text-[#7583FF] hover:text-white hover:bg-[#2E3856] transition shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add card
                </button>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pb-4">
                {cards.map((card, idx) => {
                  const ready = card.term.trim() && card.definition.trim();
                  return (
                    <div
                      key={idx}
                      className={`group rounded-2xl p-3 transition-colors ${ready ? 'bg-[#2E3856]' : 'bg-[#0A092D]'
                        }`}
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className={`w-6 h-6 rounded-lg text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5 ${ready ? 'bg-[#4255FF] text-white' : 'bg-[#1A1D3D] text-[#939BB4]'
                            }`}
                        >
                          {idx + 1}
                        </span>

                        <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div>
                            <label htmlFor={`card-term-${idx}`} className="block text-[10px] font-bold tracking-widest text-[#586380] mb-1  ">
                              Front · Term
                            </label>
                            <textarea
                              id={`card-term-${idx}`}
                              value={card.term}
                              onChange={(e) => updateCard(idx, 'term', e.target.value)}
                              placeholder="Front "
                              className="control-flat rounded-lg py-4 px-4 text-sm text-[#D9DDE8] resize-none  "
                            />
                          </div>
                          <div>
                            <label htmlFor={`card-def-${idx}`} className="block text-[10px] font-bold uppercase tracking-widest text-[#586380] mb-1">
                              Back · Definition
                            </label>
                            <textarea
                              id={`card-def-${idx}`}
                              rows={2}
                              value={card.definition}
                              onChange={(e) => updateCard(idx, 'definition', e.target.value)}
                              placeholder="Back "
                              className="control-flat rounded-lg py-4 px-4 text-sm text-[#D9DDE8] resize-none "
                            />
                          </div>
                        </div>

                        {cards.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeCard(idx)}
                            aria-label={`Remove card ${idx + 1}`}
                            className="p-1.5 rounded-lg text-[#586380] hover:text-red-400 hover:bg-[#1A1D3D] transition shrink-0 mt-0.5 opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-between gap-3 py-4 shrink-0">
            <p className="text-[11px] text-[#586380]">
              {readyCount === 0
                ? 'A card is saved when both front and back are filled.'
                : `${readyCount} card${readyCount !== 1 ? 's' : ''} ready to be created.`}
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-bold text-[#939BB4] hover:text-white hover:bg-[#2E3856] transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!title.trim() || readyCount === 0}
                className="px-5 py-2 rounded-xl bg-[#4255FF] hover:bg-[#3546E0] disabled:bg-[#2E3856] disabled:text-[#586380] disabled:cursor-not-allowed text-xs font-bold text-white transition"
              >
                Create Deck
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
