"use client";

import { useMemo, useState } from 'react';
import { Star, Pencil, Trash2, Search, ArrowUpDown, RotateCcw } from 'lucide-react';
import { Flashcard, CardFilter } from '../data/types';

interface CardListProps {
  cards: Flashcard[];
  currentIndex: number;
  onSelectCard: (index: number) => void;
  onToggleStar: (cardId: string) => void;
  onEditCard: (card: Flashcard) => void;
  onDeleteCard: (cardId: string) => void;
  onUnstarAll?: () => void;
  onClearCards?: () => void;
  onResetProgress?: () => void;
}

type SortKey = 'original' | 'az' | 'starred' | 'mastery';

const MASTERY_LABEL: Record<string, string> = { new: 'New', learning: 'Learning', mastered: 'Mastered' };
const MASTERY_DOT: Record<string, string> = { new: 'bg-[var(--text-tertiary)]', learning: 'bg-[var(--oxblood)]', mastered: 'bg-[var(--gold)]' };

export default function CardList({
  cards,
  currentIndex,
  onSelectCard,
  onToggleStar,
  onEditCard,
  onDeleteCard,
  onUnstarAll,
  onResetProgress,
}: CardListProps) {
  const [filter, setFilter] = useState<CardFilter>('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortKey>('original');

  const starredCount = cards.filter((c) => c.starred).length;
  const masteredCount = cards.filter((c) => c.mastery === 'mastered').length;
  const learningCount = cards.filter((c) => c.mastery === 'learning').length;

  const visible = useMemo(() => {
    let list = cards.map((c, originalIndex) => ({ c, originalIndex }));
    const q = query.trim().toLowerCase();
    if (q) list = list.filter(({ c }) => c.term.toLowerCase().includes(q) || c.definition.toLowerCase().includes(q));
    if (filter === 'starred') list = list.filter(({ c }) => c.starred);
    if (filter === 'learning') list = list.filter(({ c }) => c.mastery === 'learning');
    if (filter === 'new') list = list.filter(({ c }) => !c.mastery || c.mastery === 'new');
    if (filter === 'mastered') list = list.filter(({ c }) => c.mastery === 'mastered');

    if (sort === 'az') list.sort((a, b) => a.c.term.localeCompare(b.c.term));
    if (sort === 'starred') list.sort((a, b) => Number(!!b.c.starred) - Number(!!a.c.starred));
    if (sort === 'mastery') {
      const rank: Record<string, number> = { mastered: 0, learning: 1, new: 2 };
      list.sort((a, b) => (rank[a.c.mastery ?? 'new'] ?? 2) - (rank[b.c.mastery ?? 'new'] ?? 2));
    }
    return list;
  }, [cards, query, filter, sort]);

  const filters: { id: CardFilter; label: string; count?: number }[] = [
    { id: 'all', label: 'All', count: cards.length },
    { id: 'starred', label: 'Starred', count: starredCount },
    { id: 'learning', label: 'Learning', count: learningCount },
    { id: 'mastered', label: 'Mastered', count: masteredCount },
    { id: 'new', label: 'New', count: cards.length - masteredCount - learningCount },
  ];

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm text-[var(--text-secondary)]">
            Cards <span className="text-[var(--text-tertiary)]">({visible.length}{visible.length !== cards.length ? ` of ${cards.length}` : ''})</span>
          </h2>
          <p className="text-[11px] text-[var(--text-tertiary)] mt-1">
            <span className="text-[var(--gold)]">{masteredCount} mastered</span>
            <span className="mx-2">·</span>
            <span>{learningCount} learning</span>
            <span className="mx-2">·</span>
            <span>{starredCount} starred</span>
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {onResetProgress && cards.length > 0 && (
            <button onClick={onResetProgress} className="h-8 px-3 rounded-full text-xs text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition flex items-center gap-1.5" title="Reset mastery progress">
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
          )}
          {starredCount > 0 && onUnstarAll && (
            <button onClick={onUnstarAll} className="h-8 px-3 rounded-full text-xs text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition" title="Clear all stars">
              Unstar all
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-[var(--text-tertiary)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search cards..."
            aria-label="Search cards in this deck"
            className="w-full h-9 pl-9 pr-3 rounded-lg bg-[var(--surface-input)] border border-[var(--border-control)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] outline-none focus:border-[var(--focus)]"
          />
        </div>
        <label className="flex items-center gap-2 text-xs text-[var(--text-tertiary)]">
          <ArrowUpDown className="w-3.5 h-3.5" />
          <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className="h-9 px-3 rounded-lg bg-[var(--surface-input)] border border-[var(--border-control)] text-xs text-[var(--text-primary)] outline-none focus:border-[var(--focus)]">
            <option value="original">Original order</option>
            <option value="az">A–Z</option>
            <option value="starred">Starred first</option>
            <option value="mastery">By mastery</option>
          </select>
        </label>
      </div>

      <div className="flex flex-wrap gap-2">
        {filters.map((f) => (
          <button key={f.id} onClick={() => setFilter(f.id)}
            aria-pressed={filter === f.id}
            className={`h-8 px-3 rounded-full text-xs transition ${filter === f.id ? 'bg-[var(--surface-active)] text-[var(--text-primary)] shadow-[inset_0_0_0_1px_var(--gold-dim)]' : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)]'}`}>
            {f.label} <span className="opacity-70">{f.count}</span>
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="text-sm text-[var(--text-tertiary)] py-10 text-center border border-dashed border-[var(--border-subtle)] rounded-xl">
          {cards.length === 0 ? 'No cards yet.' : 'No cards match this filter.'}
        </p>
      ) : (
        <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
          {visible.map(({ c: card, originalIndex }) => {
            const active = originalIndex === currentIndex && filter === 'all' && !query && sort === 'original';
            const mastery = card.mastery ?? 'new';
            return (
              <div key={card.id} className={`group relative min-h-12 px-4 py-2 grid grid-cols-[1fr_1fr_auto_40px] items-center gap-4 cursor-pointer transition-colors ${active ? 'bg-[var(--surface-active)] shadow-[inset_2px_0_0_var(--gold)]' : 'hover:bg-[var(--surface-hover)]'}`}>
                <button type="button" onClick={() => onSelectCard(originalIndex)} aria-label={`Select card ${card.term || 'without a term'}`} aria-current={active ? 'true' : undefined} className="absolute inset-0 z-0 w-full h-full cursor-pointer bg-transparent" />
                <span className="text-sm text-[var(--text-primary)] truncate pr-2">
                  <span className={`inline-block w-1.5 h-1.5 rounded-full mr-2 align-middle ${MASTERY_DOT[mastery]}`} title={MASTERY_LABEL[mastery]} />
                  {card.term || '—'}
                </span>
                <span className="text-sm text-[var(--text-secondary)] truncate">{card.definition || 'No definition yet'}</span>
                <span className="text-[10px] uppercase tracking-wider text-[var(--text-tertiary)] hidden md:block">{MASTERY_LABEL[mastery]}</span>

                <span className="absolute right-16 top-1/2 -translate-y-1/2 z-20 flex items-center gap-2 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 reveal-on-touch transition">
                  <button type="button" onClick={() => onEditCard(card)} aria-label={`Edit card ${card.term || 'without a term'}`} className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition" title="Edit"><Pencil className="w-4 h-4" /></button>
                  <button type="button" onClick={() => onDeleteCard(card.id)} aria-label={`Delete card ${card.term || 'without a term'}`} className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-on-oxblood)] hover:bg-[var(--oxblood-fill)] rounded transition" title="Delete"><Trash2 className="w-4 h-4" /></button>
                </span>

                <span className="relative z-20 flex justify-end">
                  <button type="button" onClick={() => onToggleStar(card.id)} aria-label={`${card.starred ? 'Unstar' : 'Star'} card ${card.term || 'without a term'}`} aria-pressed={!!card.starred} className={card.starred ? 'text-[var(--gold)]' : 'text-[var(--star-off)] hover:text-[var(--gold)] transition'} title={card.starred ? 'Unstar' : 'Star'}>
                    <Star className="w-4 h-4" fill={card.starred ? 'var(--gold)' : 'none'} />
                  </button>
                </span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
