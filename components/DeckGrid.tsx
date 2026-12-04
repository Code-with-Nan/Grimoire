"use client";

import { useMemo, useState } from 'react';
import { Trash2, Layers, Pin, Copy, Download, ArrowUpDown, Search } from 'lucide-react';
import { ActiveNav, DeckSort, FlashcardDeck } from '../data/types';
import { formatLastStudied } from '../data/format';

interface DeckGridProps {
  activeNav: ActiveNav;
  decks: FlashcardDeck[];
  onSelectDeck: (deckId: string) => void;
  onDeleteDeck: (deckId: string) => void;
  onDuplicateDeck: (deckId: string) => void;
  onTogglePin: (deckId: string) => void;
  onExportDeck: (deckId: string) => void;
}

function masteryPct(deck: FlashcardDeck): number {
  if (deck.cards.length === 0) return 0;
  const mastered = deck.cards.filter((c) => c.mastery === 'mastered').length;
  return Math.round((mastered / deck.cards.length) * 100);
}

export default function DeckGrid({ activeNav, decks, onSelectDeck, onDeleteDeck, onDuplicateDeck, onTogglePin, onExportDeck }: DeckGridProps) {
  const [sort, setSort] = useState<DeckSort>('recent');
  const [category, setCategory] = useState<string>('all');
  const [query, setQuery] = useState('');

  const categories = useMemo(() => {
    const set = new Set<string>();
    decks.forEach((d) => set.add(d.category || 'General'));
    return ['all', ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [decks]);

  const visible = useMemo(() => {
    let list = [...decks];
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter((d) =>
        d.title.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q) ||
        (d.description ?? '').toLowerCase().includes(q)
      );
    }
    if (category !== 'all') list = list.filter((d) => d.category === category);

    list.sort((a, b) => {
      // pinned first always
      if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
      switch (sort) {
        case 'name':
          return a.title.localeCompare(b.title);
        case 'cards':
          return b.cards.length - a.cards.length;
        case 'mastery':
          return masteryPct(b) - masteryPct(a);
        case 'recent':
        default: {
          const ta = a.lastStudiedAt ? Date.parse(a.lastStudiedAt) : 0;
          const tb = b.lastStudiedAt ? Date.parse(b.lastStudiedAt) : 0;
          return tb - ta;
        }
      }
    });
    return list;
  }, [decks, query, category, sort]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] tracking-[0.35em] text-[var(--text-tertiary)] uppercase mb-2">Archive // {activeNav}</p>
          <h1 className="gothic text-[34px] text-[var(--text-primary)] leading-tight">
            {activeNav === 'home' ? 'Subject Records' : 'Protocol Archive'}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-2">
            {decks.length} deck{decks.length === 1 ? '' : 's'} · {decks.reduce((n, d) => n + d.cards.length, 0)} cards total. Handle with care.
          </p>
        </div>
      </div>

      {/* Organizing controls */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1 max-w-md">
          <Search className="w-3.5 h-3.5 text-[var(--text-tertiary)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter decks..."
            aria-label="Filter decks"
            className="w-full h-9 pl-9 pr-3 rounded-lg bg-[var(--surface-input)] border border-[var(--border-control)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] outline-none focus:border-[var(--focus)]"
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <label className="flex items-center gap-2 text-xs text-[var(--text-tertiary)]">
            <ArrowUpDown className="w-3.5 h-3.5" />
            <select value={sort} onChange={(e) => setSort(e.target.value as DeckSort)} className="h-9 px-3 rounded-lg bg-[var(--surface-input)] border border-[var(--border-control)] text-xs text-[var(--text-primary)] outline-none focus:border-[var(--focus)]">
              <option value="recent">Recently studied</option>
              <option value="name">Name</option>
              <option value="cards">Card count</option>
              <option value="mastery">Mastery</option>
            </select>
          </label>
          <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category" className="h-9 px-3 rounded-lg bg-[var(--surface-input)] border border-[var(--border-control)] text-xs text-[var(--text-primary)] outline-none focus:border-[var(--focus)]">
            {categories.map((c) => (
              <option key={c} value={c}>{c === 'all' ? 'All categories' : c}</option>
            ))}
          </select>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="py-16 text-center border border-dashed border-[var(--border-subtle)] rounded-2xl">
          <p className="text-sm text-[var(--text-tertiary)]">
            {decks.length === 0 ? 'No protocols found. The archive is empty.' : 'No decks match this filter.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {visible.map((deck) => {
            const pct = masteryPct(deck);
            const mastered = deck.cards.filter((c) => c.mastery === 'mastered').length;
            return (
              <div key={deck.id} className="relative rounded-2xl p-6 transition flex flex-col group border border-[var(--border-subtle)] hover:border-[var(--border-card)]" style={{ background: 'var(--gradient-deck)' }}>
                <button type="button" onClick={() => onSelectDeck(deck.id)} aria-label={`Open deck ${deck.title}`} className="absolute inset-0 z-0 w-full h-full rounded-2xl cursor-pointer bg-transparent" />

                <div className="relative z-10 flex flex-1 flex-col justify-between gap-5 pointer-events-none">
                  <div>
                    <div className="flex items-center justify-between mb-2 gap-3">
                      <span className="text-[10px] text-[var(--text-tertiary)] uppercase tracking-[0.2em] flex items-center gap-2 min-w-0">
                        <Layers className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{deck.category}</span>
                      </span>
                      {deck.pinned && <Pin className="w-3.5 h-3.5 text-[var(--gold)] shrink-0" />}
                    </div>
                    <h3 className="text-base text-[var(--text-primary)] font-medium leading-snug">{deck.title}</h3>
                    {deck.description && <p className="mt-2 text-xs text-[var(--text-secondary)] line-clamp-2">{deck.description}</p>}
                  </div>

                  <div className="space-y-3">
                    <div>
                      <div className="flex items-center justify-between text-[11px] text-[var(--text-tertiary)] mb-1.5">
                        <span>{mastered}/{deck.cards.length} mastered</span>
                        <span>{pct}%</span>
                      </div>
                      <div className="h-1 rounded-full bg-[var(--progress-track)] overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: 'var(--gradient-gold)' }} />
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                      <span>{deck.cards.length} card{deck.cards.length === 1 ? '' : 's'}</span>
                      <span>Studied {formatLastStudied(deck)}</span>
                    </div>
                  </div>
                </div>

                <div className="absolute top-4 right-4 z-20 flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 reveal-on-touch transition">
                  <button type="button" onClick={() => onTogglePin(deck.id)} aria-label={deck.pinned ? `Unpin ${deck.title}` : `Pin ${deck.title}`} className={`p-1.5 rounded-lg transition ${deck.pinned ? 'text-[var(--gold)] hover:bg-[var(--surface-hover)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)]'}`} title={deck.pinned ? 'Unpin' : 'Pin'}>
                    <Pin className="w-4 h-4" />
                  </button>
                  <button type="button" onClick={() => onExportDeck(deck.id)} aria-label={`Export ${deck.title}`} className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition" title="Export deck">
                    <Download className="w-4 h-4" />
                  </button>
                  <button type="button" onClick={() => onDuplicateDeck(deck.id)} aria-label={`Duplicate ${deck.title}`} className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition" title="Duplicate">
                    <Copy className="w-4 h-4" />
                  </button>
                  <button type="button" onClick={() => onDeleteDeck(deck.id)} aria-label={`Delete deck ${deck.title}`} className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-on-oxblood)] hover:bg-[var(--oxblood-fill)] transition" title="Delete deck">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
