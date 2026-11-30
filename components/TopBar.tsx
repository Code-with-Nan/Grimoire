"use client";

import { Menu, Search, Plus } from 'lucide-react';

interface TopBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onToggleSidebar: () => void;
  onBrandClick: () => void;
  onCreateDeck: () => void;
}

export default function TopBar({
  searchQuery,
  onSearchChange,
  onToggleSidebar,
  onBrandClick,
  onCreateDeck,
}: TopBarProps) {
  return (
    <header className="h-16 px-4 lg:px-6 flex items-center justify-between gap-4 bg-[#040505] sticky top-0 z-20">
      {/* Left: Menu + Brand */}
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          className="p-2 rounded-lg text-[#939BB4] hover:text-white hover:bg-[#2E3856]/50 transition"
          aria-label="Toggle sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div
          className="flex items-center gap-2.5 cursor-pointer"
          onClick={onBrandClick}
        >
          <span className="text-xl font-bold tracking-tight hidden sm:inline logo-font">
            Grimoire
          </span>
        </div>
      </div>

      {/* Center: Search Bar */}
      <div className="flex-1 max-w-xl">
        <div className="relative">
          <Search className="w-4 h-4 text-[#939BB4] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search your flashcard decks..."
            className="w-full bg-[#2E3856]/60 hover:bg-[#2E3856]/80 focus:bg-[#2E3856] text-sm text-white placeholder-[#939BB4] pl-10 pr-4 py-2.5 rounded-full border border-transparent focus:border-[#4255FF] outline-none transition"
          />
        </div>
      </div>

      {/* Right: Create + Avatar */}
      <div className="flex items-center gap-2.5">
        <button
          onClick={onCreateDeck}
          className="w-9 h-9 rounded-full bg-[#4255FF] hover:bg-[#3546E0] flex items-center justify-center transition shadow-sm"
          title="Create new flashcard deck"
        >
          <Plus className="w-5 h-5" />
        </button>
        <div className="w-8 h-8 rounded-full bg-[#2E3856] border border-[#586380] flex items-center justify-center text-xs font-bold text-[#D9DDE8]">
          GR
        </div>
      </div>
    </header>
  );
}
