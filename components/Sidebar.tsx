"use client";

import { Home, FolderOpen, Bell, Layers, Plus, Trash2 } from 'lucide-react';
import { ActiveNav, FlashcardDeck } from '../data/types';

interface SidebarProps {
  activeNav: ActiveNav;
  onNavChange: (nav: ActiveNav) => void;
  decks: FlashcardDeck[];
  selectedDeckId: string;
  onSelectDeck: (deckId: string) => void;
  onCreateDeck: () => void;
  onDeleteDeck: (deckId: string) => void;
}

export default function Sidebar({
  activeNav,
  onNavChange,
  decks,
  selectedDeckId,
  onSelectDeck,
  onCreateDeck,
  onDeleteDeck,
}: SidebarProps) {
  return (
    <aside className="w-60 shrink-0 p-3 flex flex-col justify-between bg-[#040505]">
      <div className="space-y-6">
        {/* Primary Nav */}
        <nav className="space-y-1">
          <button
            onClick={() => onNavChange('home')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition ${
              activeNav === 'home'
                ? 'bg-[#2E3856] text-white'
                : 'text-[#D9DDE8] hover:bg-[#2E3856]/40'
            }`}
          >
            <Home className="w-4 h-4 text-[#939BB4]" />
            Home
          </button>
          <button
            onClick={() => onNavChange('library')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition ${
              activeNav === 'library'
                ? 'bg-[#2E3856] text-white'
                : 'text-[#D9DDE8] hover:bg-[#2E3856]/40'
            }`}
          >
            <FolderOpen className="w-4 h-4 text-[#939BB4]" />
            Your library
          </button>
          <button className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold text-[#D9DDE8] hover:bg-[#2E3856]/40 transition">
            <Bell className="w-4 h-4 text-[#939BB4]" />
            Notifications
          </button>
        </nav>

        {/* Start Here */}
        <div>
          <p className="px-3 text-xs font-bold uppercase tracking-wider text-[#939BB4] mb-2">
            Start here
          </p>
          <button
            onClick={() => onNavChange('flashcards')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition ${
              activeNav === 'flashcards'
                ? 'bg-[#4255FF]/20 text-[#7583FF] border border-[#4255FF]/40'
                : 'text-[#D9DDE8] hover:bg-[#2E3856]/40'
            }`}
          >
            <Layers className="w-4 h-4 text-[#4255FF]" />
            Flashcards
          </button>
        </div>

        {/* Deck List */}
        <div>
          <p className="px-3 text-xs font-bold uppercase tracking-wider text-[#939BB4] mb-2">
            Your decks
          </p>
          <div className="space-y-1">
            {decks.map((deck) => (
              <div
                key={deck.id}
                className={`group flex items-center rounded-lg transition ${
                  selectedDeckId === deck.id && activeNav === 'flashcards'
                    ? 'bg-[#2E3856]/80'
                    : 'hover:bg-[#2E3856]/30'
                }`}
              >
                <button
                  onClick={() => onSelectDeck(deck.id)}
                  className={`flex-1 min-w-0 text-left px-3 py-2 text-xs font-medium truncate flex items-center justify-between transition ${
                    selectedDeckId === deck.id && activeNav === 'flashcards'
                      ? 'text-white'
                      : 'text-[#939BB4] hover:text-white'
                  }`}
                >
                  <span className="truncate">{deck.title}</span>
                  <span className="text-[10px] bg-[#1A1D3D] px-1.5 py-0.5 rounded text-[#939BB4] ml-1 shrink-0">
                    {deck.cards.length}
                  </span>
                </button>
                <button
                  onClick={() => onDeleteDeck(deck.id)}
                  className="p-1.5 mr-1 rounded text-[#586380] hover:text-red-400 opacity-0 group-hover:opacity-100 transition shrink-0"
                  title="Delete deck"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom CTA */}
      <button
        onClick={onCreateDeck}
        className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border border-[#2E3856] hover:border-[#4255FF] text-sm font-semibold text-[#D9DDE8] hover:text-white transition"
      >
        <Plus className="w-4 h-4" />
        New deck
      </button>
    </aside>
  );
}
