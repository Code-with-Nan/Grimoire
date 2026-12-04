"use client";

import { Search, Plus} from 'lucide-react';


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
}: TopBarProps) {
  return (
    <header className="h-16 px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-4 bg-[var(--surface-secondary)]">
      {/* Left: Brand */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="flex items-center gap-2.5 cursor-pointer px-2 select-none"
          onClick={onBrandClick}
          aria-label="Grimoire — go to home"
          title="Go to home"
        >
          <span className="logo-font text-2xl text-[var(--text-primary)] tracking-wide">Grimoire</span>
        </button>
      </div>

      {/* Center: Search */}
<div className="flex-1 max-w-2xl">
  <div className="relative group">
    <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-4 top-1/2 -translate-y-1/2 transition-colors group-focus-within:text-[var(--focus)]" />

    <input
      type="text"
      aria-label="Search decks"
      value={searchQuery}
      onChange={(e) => onSearchChange(e.target.value)}
      placeholder="Search the void..."
      className="
        w-full
        bg-[var(--surface-input)]
        border border-[var(--border-control)]
        rounded-md
        pl-11 pr-5 py-3
        text-sm text-[var(--text-primary)]
        placeholder:text-[var(--text-placeholder)]
        font-mono
        tracking-wide
        outline-none
        transition-colors duration-200
        hover:border-[var(--border-control-hover)]
        focus:border-[var(--focus)]
        focus:shadow-[var(--focus-ring)]
      "
    />
  </div>
</div>

      {/* Right: Create */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onCreateDeck}
          className="h-10 px-4 rounded-full flex items-center gap-2 text-sm font-semibold text-[var(--text-on-gold)] bg-[var(--gold)] hover:bg-[var(--gold-hover)] transition"
          aria-label="Create new flashcard deck"
          title="Create new flashcard deck"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}