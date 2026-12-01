"use client";

import { Menu, Search, Plus, Command } from 'lucide-react';
import Logo from './Logo';

interface TopBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onToggleSidebar: () => void;
  onBrandClick: () => void;
  onCreateDeck: () => void;
  onOpenPalette: () => void;
}

export default function TopBar({
  searchQuery,
  onSearchChange,
  onToggleSidebar,
  onBrandClick,
  onCreateDeck,
  onOpenPalette,
}: TopBarProps) {
  return (
    <header className="h-16 px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-4 bg-[#0A092D]">
      {/* Left: Menu + Brand */}
      <div className="flex items-center gap-2">
        <button
          onClick={onToggleSidebar}
          className="p-2 rounded-xl text-[#939BB4] hover:text-white hover:bg-[#1A1D3D] transition"
          aria-label="Toggle sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div
          className="flex items-center gap-2.5 cursor-pointer px-2 select-none"
          onClick={onBrandClick}
        >
          <Logo size={30} />
          <span className="logo-font text-2xl text-white tracking-wide">Grimoire</span>
        </div>
      </div>

      {/* Center: Search */}
      <div className="flex-1 max-w-2xl">
        <div className="relative">
          <Search className="w-4 h-4 text-[#586380] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search decks and cards…"
            className="control-flat w-full text-sm rounded-full pl-11 pr-20 py-2.5"
          />
          <button
            onClick={onOpenPalette}
            className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#1A1D3D] text-[10px] font-bold text-[#939BB4] hover:text-white transition"
            title="Command palette (Ctrl+K)"
          >
            <Command className="w-3 h-3" />
            K
          </button>
        </div>
      </div>

      {/* Right: Create */}
      <div className="flex items-center gap-2">
        <button
          onClick={onCreateDeck}
          className="h-10 px-4 rounded-full bg-[#4255FF] hover:bg-[#3546E0] flex items-center gap-2 text-sm font-semibold text-white transition"
          title="Create new flashcard deck"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">New Deck</span>
        </button>
      </div>
    </header>
  );
}
