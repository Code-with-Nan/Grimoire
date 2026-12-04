"use client";

import { Home, FolderOpen, Layers, Trash2, ChevronsLeft, Copy, Pin } from 'lucide-react';
import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { ActiveNav, FlashcardDeck } from '../data/types';

interface SidebarProps {
  activeNav: ActiveNav;
  onNavChange: (nav: ActiveNav) => void;
  decks: FlashcardDeck[];
  selectedDeckId: string;
  onSelectDeck: (deckId: string) => void;
  onDeleteDeck: (deckId: string) => void;
  onDuplicateDeck?: (deckId: string) => void;
  onToggleSidebar: () => void;
}

function NavButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={`w-full flex items-center gap-3 px-3 py-1.5 rounded-md text-sm transition ${
        active
          ? 'bg-[var(--surface-active)] text-[var(--text-primary)] shadow-[inset_2px_0_0_var(--gold)]'
          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)]'
      }`}
    >
      <span className={active ? 'text-[var(--text-primary)]' : 'text-[var(--text-tertiary)]'}>{icon}</span>
      {label}
    </button>
  );
}

export default function Sidebar({
  activeNav,
  onNavChange,
  decks,
  selectedDeckId,
  onSelectDeck,
  onDeleteDeck,
  onDuplicateDeck,
  onToggleSidebar,
}: SidebarProps) {
  return (
    <motion.aside
      initial={{ opacity: 0, x: -16 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -16 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
      className="w-[248px] shrink-0 px-4 py-8 border-r border-[var(--border-hairline)] overflow-y-auto"
      style={{ background: 'var(--gradient-sidebar)' }}
    >
      {/* Collapse */}
      <div className="flex items-center justify-end px-3 mb-6">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label="Collapse sidebar"
          title="Collapse sidebar"
          className="p-1 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition"
        >
          <ChevronsLeft className="w-4 h-4" />
        </button>
      </div>

      {/* Primary nav */}
      <nav aria-label="Primary" className="space-y-1">
        <NavButton
          active={activeNav === 'home'}
          onClick={() => onNavChange('home')}
          icon={<Home className="w-4 h-4" />}
          label="Records"
        />
        <NavButton
          active={activeNav === 'library'}
          onClick={() => onNavChange('library')}
          icon={<FolderOpen className="w-4 h-4" />}
          label="Archive"
        />
        <NavButton
          active={activeNav === 'flashcards'}
          onClick={() => onNavChange('flashcards')}
          icon={<Layers className="w-4 h-4" />}
          label="Protocols"
        />
      </nav>

      {/* Deck list */}
      <div className="mt-8 pt-4 border-t border-[var(--border-hairline)]">
        <p className="px-3 mb-2 text-[11px] uppercase tracking-widest text-[var(--text-tertiary)]">
          Subjects
        </p>
        <div className="space-y-0.5">
          {decks.map((deck) => {
            const selected = selectedDeckId === deck.id && activeNav === 'flashcards';
            return (
              <div
                key={deck.id}
                className={`group flex items-center rounded-md transition ${
                  selected ? 'bg-[var(--surface-active)] shadow-[inset_2px_0_0_var(--gold)]' : 'hover:bg-[var(--surface-hover)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectDeck(deck.id)}
                  aria-current={selected ? 'true' : undefined}
                  className={`flex-1 min-w-0 text-left px-3 py-1.5 text-sm truncate transition flex items-center gap-2 ${
                    selected ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {deck.pinned && <Pin className="w-3 h-3 text-[var(--gold)] shrink-0" />}
                  <span className="truncate">{deck.title}</span>
                </button>
                <span
                  className={`text-xs tabular-nums shrink-0 mr-2 ${
                    selected ? 'text-[var(--text-secondary)]' : 'text-[var(--text-tertiary)]'
                  }`}
                >
                  {deck.cards.length}
                </span>
                {onDuplicateDeck && (
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onDuplicateDeck(deck.id); }}
                    aria-label={`Duplicate deck ${deck.title}`}
                    className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 reveal-on-touch transition shrink-0"
                    title="Duplicate deck"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onDeleteDeck(deck.id)}
                  aria-label={`Delete deck ${deck.title}`}
                  className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--text-on-oxblood)] hover:bg-[var(--oxblood-fill)] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 reveal-on-touch transition shrink-0 mr-1"
                  title="Delete deck"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </motion.aside>
  );
}
