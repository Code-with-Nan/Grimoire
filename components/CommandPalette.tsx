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

  // Focus the input on mount
  useEffect(() => {
    requestAnimationFrame(() => inputRef.current?.focus());
  }, []);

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

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setCursor((c) => Math.min(c + 1, rows.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setCursor((c) => Math.max(c - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (rows[cursor]) activate(rows[cursor]);
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>('[data-active="true"]')?.scrollIntoView({
      block: 'nearest',
    });
  }, [cursor]);

  let lastKind = '';

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/60 flex items-start justify-center pt-[12vh] px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-[#1A1D3D] rounded-3xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-[#586380] absolute left-5 top-1/2 -translate-y-1/2" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setCursor(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search decks, cards, or type a command…"
            className="control-flat w-full text-sm rounded-none py-4 pl-12 pr-14"
          />
          <span className="absolute right-5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-[#586380] uppercase">
            Esc
          </span>
        </div>

        {/* Results */}
        <div ref={listRef} className="max-h-[46vh] overflow-y-auto p-2">
          {rows.length === 0 && (
            <p className="text-sm text-[#586380] text-center py-10">No matches.</p>
          )}
          {rows.map((row, i) => {
            const showHeader = row.kind !== lastKind;
            lastKind = row.kind;
            const active = i === cursor;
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
              <div key={`${row.kind}-${i}`}>
                {showHeader && (
                  <p className="px-3 pt-3 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-[#586380]">
                    {row.kind === 'action' ? 'Commands' : row.kind === 'deck' ? 'Decks' : 'Cards'}
                  </p>
                )}
                <button
                  data-active={active}
                  onMouseEnter={() => setCursor(i)}
                  onClick={() => activate(row)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl text-left transition ${
                    active ? 'bg-[#4255FF]' : 'hover:bg-[#2E3856]'
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${
                      active ? 'bg-white/15 text-white' : 'bg-[#2E3856] text-[#939BB4]'
                    }`}
                  >
                    {row.kind === 'action'
                      ? ICONS[row.action.icon]
                      : row.kind === 'deck'
                        ? <FolderOpen className="w-4 h-4" />
                        : <BookText className="w-4 h-4" />}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className={`block text-sm font-semibold truncate ${active ? 'text-white' : 'text-[#D9DDE8]'}`}>
                      {label}
                    </span>
                    {sub && (
                      <span className={`block text-xs truncate ${active ? 'text-white/70' : 'text-[#586380]'}`}>
                        {sub}
                      </span>
                    )}
                  </span>
                  {active && <CornerDownLeft className="w-3.5 h-3.5 text-white/70 shrink-0" />}
                </button>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="flex items-center gap-4 px-5 py-3 bg-[#0A092D] text-[10px] font-semibold text-[#586380]">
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
      </div>
    </div>
  );
}
