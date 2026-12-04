"use client";

import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  Plus,
  Zap,
  Layers,
  Search,
  CornerDownLeft,
  ArrowUp,
  ArrowDown,
  Home,
  FolderOpen,
  BookText,
} from 'lucide-react';
import { FlashcardDeck } from '../data/types';
import { useDialogA11y } from '../hooks/useDialogA11y';
import { motion } from 'framer-motion';

export interface PaletteAction {
  id: string;
  label: string;
  hint?: string;
  icon: 'create' | 'study' | 'home' | 'library' | 'flashcards' | 'card';
  run: () => void;
}

interface CommandPaletteProps {
  onClose: () => void;
  decks: FlashcardDeck[];
  actions: PaletteAction[];
  onSelectDeck: (deckId: string) => void;
  onSelectCard: (deckId: string, cardIndex: number) => void;
}

const ICONS: Record<PaletteAction['icon'], ReactNode> = {
  create: <Plus className="w-4 h-4" />,
  study: <Zap className="w-4 h-4" />,
  home: <Home className="w-4 h-4" />,
  library: <FolderOpen className="w-4 h-4" />,
  flashcards: <Layers className="w-4 h-4" />,
  card: <BookText className="w-4 h-4" />,
};

type Row =
  | { kind: 'action'; action: PaletteAction }
  | { kind: 'deck'; deck: FlashcardDeck }
  | { kind: 'card'; deckId: string; deckTitle: string; cardIndex: number; term: string; definition: string };

export default function CommandPalette({
  onClose,
  decks,
  actions,
  onSelectDeck,
  onSelectCard,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useDialogA11y({ panelRef, onClose, initialFocusRef: inputRef });

  const rows = useMemo<Row[]>(() => {
    const q = query.trim().toLowerCase();
    const out: Row[] = [];

    // Actions
    const matchedActions = q
      ? actions.filter((a) => a.label.toLowerCase().includes(q))
      : actions;
    matchedActions.forEach((a) => out.push({ kind: 'action', action: a }));

    // Decks
    const matchedDecks = q
      ? decks.filter(
          (d) =>
            d.title.toLowerCase().includes(q) || d.category.toLowerCase().includes(q)
        )
      : decks;
    matchedDecks.forEach((d) => out.push({ kind: 'deck', deck: d }));

    // Cards (only when searching)
    if (q) {
      decks.forEach((d) => {
        d.cards.forEach((c, i) => {
          if (
            c.term.toLowerCase().includes(q) ||
            c.definition.toLowerCase().includes(q)
          ) {
            out.push({
              kind: 'card',
              deckId: d.id,
              deckTitle: d.title,
              cardIndex: i,
              term: c.term,
              definition: c.definition,
            });
          }
        });
      });
    }

    return out.slice(0, 24);
  }, [query, actions, decks]);

  const activate = (row: Row) => {
    if (row.kind === 'action') {
      onClose();
      row.action.run();
    } else if (row.kind === 'deck') {
      onClose();
      onSelectDeck(row.deck.id);
    } else {
      onClose();
      onSelectCard(row.deckId, row.cardIndex);
    }
  };

  const activeIndex = rows.length === 0 ? 0 : Math.min(cursor, rows.length - 1);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (rows.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setCursor((c) => Math.min(c + 1, rows.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setCursor((c) => Math.max(c - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (rows[activeIndex]) activate(rows[activeIndex]);
    }
  };

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>('[data-active="true"]')?.scrollIntoView({
      block: 'nearest',
    });
  }, [activeIndex]);

  let lastKind = '';

  return (
    <motion.div
      key="commandPalette"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className="fixed inset-0 z-[60] bg-[var(--backdrop)] flex items-start justify-center pt-[12vh] px-4"
      onClick={onClose}
    >
      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 8 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        className="w-full max-w-xl bg-[var(--surface-modal)] border border-[var(--border-modal)] rounded-2xl overflow-hidden shadow-[var(--shadow-modal)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-5 top-1/2 -translate-y-1/2" />
          <input
            ref={inputRef}
            role="combobox"
            aria-expanded="true"
            aria-controls="command-palette-results"
            aria-autocomplete="list"
            aria-activedescendant={rows.length > 0 ? `palette-row-${activeIndex}` : undefined}
            aria-label="Search commands, decks, and cards"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setCursor(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search…"
            className="control-flat w-full text-sm rounded-none py-4 pl-12 pr-14"
          />
          <span className="absolute right-5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-[var(--text-tertiary)] uppercase">
            Esc
          </span>
        </div>

        {/* Results */}
        <div
          ref={listRef}
          id="command-palette-results"
          role="listbox"
          aria-label="Command palette results"
          tabIndex={-1}
          className="max-h-[46vh] overflow-y-auto p-2"
        >
          {rows.length === 0 && (
            <p role="status" className="text-sm text-[var(--text-tertiary)] text-center py-10">
              No matches.
            </p>
          )}
          {rows.map((row, i) => {
            const showHeader = row.kind !== lastKind;
            lastKind = row.kind;
            const active = i === activeIndex;
            const label =
              row.kind === 'action'
                ? row.action.label
                : row.kind === 'deck'
                  ? row.deck.title
                  : row.term;
            const sub =
              row.kind === 'action'
                ? row.action.hint
                : row.kind === 'deck'
                  ? `${row.deck.cards.length} cards · ${row.deck.category}`
                  : `in ${row.deckTitle} — ${row.definition.slice(0, 60)}`;
            return (
              <div key={`${row.kind}-${i}`} role="presentation">
                {showHeader && (
                  <p
                    role="presentation"
                    className="px-3 pt-3 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-[var(--text-tertiary)]"
                  >
                    {row.kind === 'action' ? 'Commands' : row.kind === 'deck' ? 'Decks' : 'Cards'}
                  </p>
                )}
                <button
                  id={`palette-row-${i}`}
                  type="button"
                  role="option"
                  aria-selected={active}
                  tabIndex={-1}
                  data-active={active}
                  onMouseEnter={() => setCursor(i)}
                  onClick={() => activate(row)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl text-left transition ${
                    active ? 'bg-[var(--gold-select)] shadow-[inset_2px_0_0_var(--gold)]' : 'hover:bg-[var(--surface-hover)]'
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${
                      active ? 'bg-[var(--gold-ring)] text-[var(--text-primary)]' : 'bg-[var(--surface-sunken)] text-[var(--text-muted)]'
                    }`}
                  >
                    {row.kind === 'action'
                      ? ICONS[row.action.icon]
                      : row.kind === 'deck'
                        ? <FolderOpen className="w-4 h-4" />
                        : <BookText className="w-4 h-4" />}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className={`block text-sm font-semibold truncate ${active ? 'text-[var(--text-primary)]' : 'text-[var(--text-primary)]'}`}>
                      {label}
                    </span>
                    {sub && (
                      <span className={`block text-xs truncate ${active ? 'text-[var(--text-secondary)]' : 'text-[var(--text-tertiary)]'}`}>
                        {sub}
                      </span>
                    )}
                  </span>
                  {active && <CornerDownLeft className="w-3.5 h-3.5 text-[var(--text-primary)] shrink-0" />}
                </button>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="flex items-center gap-4 px-5 py-3 bg-[var(--surface-sunken)] text-[10px] font-semibold text-[var(--text-tertiary)]">
          <span className="flex items-center gap-1">
            <ArrowUp className="w-3 h-3" />
            <ArrowDown className="w-3 h-3" />
            navigate
          </span>
          <span className="flex items-center gap-1">
            <CornerDownLeft className="w-3 h-3" />
            select
          </span>
          <span className="ml-auto">Ctrl + K</span>
        </div>
      </motion.div>
    </motion.div>
  );
}
