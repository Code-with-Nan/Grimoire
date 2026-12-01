"use client";

import { Home, FolderOpen, Layers, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { ActiveNav, FlashcardDeck } from '../data/types';

interface SidebarProps {
  activeNav: ActiveNav;
  onNavChange: (nav: ActiveNav) => void;
  decks: FlashcardDeck[];
  selectedDeckId: string;
  onSelectDeck: (deckId: string) => void;
  onDeleteDeck: (deckId: string) => void;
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
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg text-sm transition ${
        active
          ? 'bg-[#1A1D3D] text-white'
          : 'text-[#939BB4] hover:text-white hover:bg-[#1A1D3D]/60'
      }`}
    >
      <span className={active ? 'text-[#D9DDE8]' : 'text-[#586380]'}>{icon}</span>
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
}: SidebarProps) {
  return (
    <aside className="w-[220px] shrink-0 px-4 py-6 bg-[#040505] overflow-y-auto">
      {/* Primary nav — 12px between items */}
      <nav className="space-y-3">
        <NavButton
          active={activeNav === 'home'}
          onClick={() => onNavChange('home')}
          icon={<Home className="w-4 h-4" />}
          label="Home"
        />
        <NavButton
          active={activeNav === 'library'}
          onClick={() => onNavChange('library')}
          icon={<FolderOpen className="w-4 h-4" />}
          label="Library"
        />
        <NavButton
          active={activeNav === 'flashcards'}
          onClick={() => onNavChange('flashcards')}
          icon={<Layers className="w-4 h-4" />}
          label="Flashcards"
        />
      </nav>

      {/* Deck list */}
      <div className="mt-8">
        <p className="px-4 mb-3 text-xs text-[#586380]">
          Decks · {decks.length}
        </p>
        <div className="space-y-3">
          {decks.map((deck) => {
            const selected = selectedDeckId === deck.id && activeNav === 'flashcards';
            return (
              <div
                key={deck.id}
                className={`group flex items-center rounded-lg transition ${
                  selected ? 'bg-[#1A1D3D]' : 'hover:bg-[#1A1D3D]/60'
                }`}
              >
                <button
                  onClick={() => onSelectDeck(deck.id)}
                  className={`flex-1 min-w-0 text-left px-4 py-2 text-sm truncate transition ${
                    selected ? 'text-white' : 'text-[#939BB4] hover:text-white'
                  }`}
                >
                  {deck.title}
                </button>
                <span
                  className={`text-xs tabular-nums shrink-0 mr-2 ${
                    selected ? 'text-[#939BB4]' : 'text-[#586380]'
                  }`}
                >
                  {deck.cards.length}
                </span>
                <button
                  onClick={() => onDeleteDeck(deck.id)}
                  className="p-1 rounded text-[#586380] hover:text-red-400 opacity-0 group-hover:opacity-100 transition shrink-0 mr-2"
                  title="Delete deck"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
