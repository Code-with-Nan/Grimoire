"use client";

import { Search, Plus, Download, Upload, Moon, Sun, Sparkles } from 'lucide-react';
import { useRef } from 'react';

interface TopBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onBrandClick: () => void;
  onCreateDeck: () => void;
  onExport: () => void;
  onImport: (file: File) => void;
  shifted: boolean;
  onToggleShift: () => void;
}

export default function TopBar({
  searchQuery,
  onSearchChange,
  onBrandClick,
  onCreateDeck,
  onExport,
  onImport,
  shifted,
  onToggleShift,
}: TopBarProps) {
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <header className="h-16 px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-4 bg-[var(--surface-secondary)] border-b border-[var(--border-hairline)]">
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          className="flex items-center gap-2.5 cursor-pointer px-1 select-none min-w-0"
          onClick={onBrandClick}
          aria-label="Grimoire — go to home"
          title="Go to home"
        >
          <Sparkles className="w-4 h-4 text-[var(--gold)] shrink-0 animate-eerie-drift" aria-hidden />
          <span className="logo-font text-2xl text-[var(--text-primary)] tracking-wide truncate">Grimoire</span>
        </button>
      </div>

      <div className="flex-1 max-w-2xl hidden sm:block">
        <div className="relative group">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-4 top-1/2 -translate-y-1/2 transition-colors group-focus-within:text-[var(--focus)]" />
          <input
            type="text"
            aria-label="Search decks"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search records... (Ctrl+K)"
            className="w-full bg-[var(--surface-input)] border border-[var(--border-control)] rounded-md pl-11 pr-5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] font-mono tracking-wide outline-none transition-colors duration-200 hover:border-[var(--border-control-hover)] focus:border-[var(--focus)] focus:shadow-[var(--focus-ring)]"
          />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleShift}
          className={`h-9 w-9 rounded-full flex items-center justify-center transition border ${
            shifted
              ? 'bg-[var(--text-primary)] text-[var(--surface-page)] border-[var(--text-primary)]'
              : 'bg-transparent text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)]'
          }`}
          aria-label={shifted ? 'Stabilize colors' : 'Shift colors'}
          aria-pressed={shifted}
          title={shifted ? 'Stabilize (Esc)' : 'Color shift (Ctrl+Shift+H)'}
        >
          {shifted ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={onExport}
          className="h-9 w-9 rounded-full hidden md:flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition"
          aria-label="Export all decks"
          title="Export all decks (JSON)"
        >
          <Download className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="h-9 w-9 rounded-full hidden md:flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition"
          aria-label="Import decks"
          title="Import decks (JSON)"
        >
          <Upload className="w-4 h-4" />
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          aria-hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onImport(f);
            e.target.value = '';
          }}
        />

        <button
          type="button"
          onClick={onCreateDeck}
          className="h-10 px-4 rounded-full flex items-center gap-2 text-sm font-semibold text-[var(--text-on-gold)] bg-[var(--gold)] hover:bg-[var(--gold-hover)] transition"
          aria-label="Create new flashcard deck"
          title="Create new deck"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">New deck</span>
        </button>
      </div>
    </header>
  );
}
