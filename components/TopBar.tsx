"use client";

import { Search, Plus, Command } from 'lucide-react';
import Logo from './Logo';

interface TopBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onBrandClick: () => void;
  onCreateDeck: () => void;
  onOpenPalette: () => void;
}

export default function TopBar({
  searchQuery,
  onSearchChange,
  onBrandClick,
  onCreateDeck,
  onOpenPalette,
}: TopBarProps) {
  return (
    <header className="h-16 px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-4 bg-[var(--surface-page)]">
      {/* Left: Brand */}
      <div className="flex items-center gap-2">
        <div
          className="flex items-center gap-2.5 cursor-pointer px-2 select-none"
          onClick={onBrandClick}
        >
          <span className="logo-font text-2xl text-[var(--text-primary)] tracking-wide">Grimoire</span>
        </div>
      </div>

      {/* Center: Search */}
<div className="flex-1 max-w-2xl">
  <div className="relative group">
    <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-4 top-1/2 -translate-y-1/2 transition-colors group-focus-within:text-[var(--text-primary)]" />

    <input
      type="text"
      value={searchQuery}
      onChange={(e) => onSearchChange(e.target.value)}
      placeholder="Search the void..."
      className="
        w-full
        bg-[#0b0c0e]
        rounded-md
        pl-11 pr-5 py-3
        text-sm text-[#c5c7cb]
        placeholder:text-[#484a50]
        font-mono
        tracking-wide
        outline-none
        transition-colors duration-200
        focus:border-[#55585e]
        hover:border-[#383a40]
      "
    />
  </div>
</div>

      {/* Right: Create */}
      <div className="flex items-center gap-2">
        <button
          onClick={onCreateDeck}
          className="h-10 px-4 rounded-full bg-[var(--gold)] hover:bg-[var(--gold-dim)] flex items-center gap-2 text-sm font-semibold text-[var(--text-on-gold)] transition"
          title="Create new flashcard deck"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}