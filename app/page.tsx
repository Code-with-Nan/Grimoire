"use client";

import { useCallback, useEffect, useMemo, useState } from 'react';
import { HelpCircle, ChevronsRight } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { ActiveNav, Flashcard, FlashcardDeck } from '../data/types';
import { useDecks } from '../hooks/useDecks';
import TopBar from '../components/TopBar';
import Sidebar from '../components/Sidebar';
import FlashcardStage from '../components/FlashcardStage';
import CardList from '../components/CardList';
import DeckGrid from '../components/DeckGrid';
import CreateDeckModal from '../components/CreateDeckModal';
import AddCardModal from '../components/AddCardModal';
import EditCardModal from '../components/EditCardModal';
import StudyMode from '../components/StudyMode';
import CommandPalette, { PaletteAction } from '../components/CommandPalette';
import EerieAmbience from '../components/EerieAmbience';
import GrimoireLoader from '../components/GrimoireLoader';
import ScarLayer from '../components/ScarLayer';

type Modal =
  | { kind: 'createDeck' }
  | { kind: 'addCard'; deckId: string; deckTitle: string }
  | { kind: 'editCard'; deckId: string; card: Flashcard };

const SIDEBAR_LS_KEY = 'grimoire:sidebarOpen';

const SHORTCUTS: { keys: string; label: string }[] = [
  { keys: '←  →', label: 'Browse cards' },
  { keys: 'F', label: 'Flip card' },
  { keys: 'S', label: 'Start study session' },
  { keys: 'N', label: 'Add cards' },
  { keys: 'Ctrl K', label: 'Command palette' },
];

export default function GrimoireApp() {
  const {
    decks,
    hydrated,
    createDeck,
    deleteDeck,
    touchDeck,
    addCard,
    updateCard,
    deleteCard,
    toggleStar,
  } = useDecks();

  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    try {
      const v = localStorage.getItem(SIDEBAR_LS_KEY);
      if (v !== null) return v === '1';
    } catch {
      // ignore
    }
    return true;
  });
  const [activeNav, setActiveNav] = useState<ActiveNav>('flashcards');

  // Persist sidebar collapsed/expanded across visits
  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_LS_KEY, sidebarOpen ? '1' : '0');
    } catch {
      // ignore
    }
  }, [sidebarOpen]);
  const [selectedDeckId, setSelectedDeckId] = useState<string>('');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [modal, setModal] = useState<Modal | null>(null);
  const [studyDeckId, setStudyDeckId] = useState<string | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [loaderDone, setLoaderDone] = useState(false);

  const resolvedDeckId =
    selectedDeckId && decks.find((d) => d.id === selectedDeckId)
      ? selectedDeckId
      : decks[0]?.id ?? '';

  const activeDeck = decks.find((d) => d.id === resolvedDeckId);
  const safeIndex = activeDeck
    ? Math.min(currentIndex, Math.max(0, activeDeck.cards.length - 1))
    : 0;
  const currentCard = activeDeck?.cards[safeIndex] ?? null;

  // ---- Navigation ----
  const handleSelectDeck = (deckId: string) => {
    setSelectedDeckId(deckId);
    setCurrentIndex(0);
    setIsFlipped(false);
    setActiveNav('flashcards');
    touchDeck(deckId);
  };

  // ---- Card flipping ----
  const handleNext = useCallback(() => {
    if (!activeDeck || activeDeck.cards.length === 0) return;
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev + 1) % activeDeck.cards.length);
  }, [activeDeck]);

  const handlePrev = useCallback(() => {
    if (!activeDeck || activeDeck.cards.length === 0) return;
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev - 1 + activeDeck.cards.length) % activeDeck.cards.length);
  }, [activeDeck]);

  const handleShuffle = () => {
    if (!activeDeck) return;
    setIsFlipped(false);
    setCurrentIndex(Math.floor(Math.random() * activeDeck.cards.length));
  };

  // ---- Deck management ----
  const handleCreateDeck = (deck: FlashcardDeck) => {
    createDeck(deck);
    setSelectedDeckId(deck.id);
    setCurrentIndex(0);
    setIsFlipped(false);
    setActiveNav('flashcards');
    setModal(null);
  };

  const handleDeleteDeck = (deckId: string) => {
    deleteDeck(deckId);
    if (resolvedDeckId === deckId) {
      setSelectedDeckId('');
      setCurrentIndex(0);
      setIsFlipped(false);
    }
  };

  // ---- Card management ----
  const handleAddCards = (cards: Omit<Flashcard, 'id'>[]) => {
    if (modal?.kind !== 'addCard') return;
    cards.forEach((c) => addCard(modal.deckId, c));
    setModal(null);
  };

  const handleEditCard = (patch: Pick<Flashcard, 'term' | 'definition'>) => {
    if (modal?.kind !== 'editCard') return;
    updateCard(modal.deckId, modal.card.id, patch);
    setModal(null);
  };

  const handleDeleteCard = (cardId: string) => {
    if (!activeDeck) return;
    deleteCard(activeDeck.id, cardId);
    setCurrentIndex((prev) =>
      Math.min(prev, Math.max(0, activeDeck.cards.length - 2))
    );
    setIsFlipped(false);
  };

  // ---- Command palette card selection ----
  const handlePaletteCard = (deckId: string, cardIndex: number) => {
    setSelectedDeckId(deckId);
    setCurrentIndex(cardIndex);
    setIsFlipped(false);
    setActiveNav('flashcards');
    touchDeck(deckId);
  };

  // ---- Keyboard shortcuts (main view) ----
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) return;
      if (modal || studyDeckId || paletteOpen) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen(true);
        return;
      }
      if (!activeDeck || activeNav !== 'flashcards' || activeDeck.cards.length === 0) return;

      switch (e.key.toLowerCase()) {
        case 'arrowright':
          e.preventDefault();
          handleNext();
          break;
        case 'arrowleft':
          e.preventDefault();
          handlePrev();
          break;
        case 'f':
        case ' ':
          e.preventDefault();
          setIsFlipped((v) => !v);
          break;
        case 's':
          setStudyDeckId(activeDeck.id);
          break;
        case 'n':
          setModal({ kind: 'addCard', deckId: activeDeck.id, deckTitle: activeDeck.title });
          break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modal, studyDeckId, paletteOpen, activeDeck, activeNav, handleNext, handlePrev]);

  const toggleSidebar = useCallback(() => setSidebarOpen((v) => !v), []);

  // ── Force fullscreen whenever the app opens ──
  // Browsers REQUIRE a user gesture for requestFullscreen; try immediately
  // (may be blocked) and again on first pointer/key, swallow rejections.
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const el = document.documentElement;
    const goFullscreen = async () => {
      try {
        if (!document.fullscreenElement) await el.requestFullscreen();
      } catch {
        /* blocked without gesture / denied; retried on first gesture */
      }
    };
    void goFullscreen();
    const begin = () => {
      void goFullscreen();
      window.removeEventListener('pointerdown', begin);
      window.removeEventListener('keydown', begin);
    };
    window.addEventListener('pointerdown', begin, { once: true });
    window.addEventListener('keydown', begin, { once: true });
    return () => {
      window.removeEventListener('pointerdown', begin);
      window.removeEventListener('keydown', begin);
    };
  }, []);

  const openCreateDeck = useCallback(() => setModal({ kind: 'createDeck' }), []);

  const paletteActions = useMemo<PaletteAction[]>(() => [
    { id: 'create', label: 'Create new deck', hint: 'New flashcard deck', icon: 'create', run: openCreateDeck },
    {
      id: 'study',
      label: 'Study current deck',
      hint: activeDeck ? activeDeck.title : undefined,
      icon: 'study',
      run: () => activeDeck && activeDeck.cards.length > 0 && setStudyDeckId(activeDeck.id),
    },
    { id: 'home', label: 'Go to Home', icon: 'home', run: () => setActiveNav('home') },
    { id: 'library', label: 'Go to Library', icon: 'library', run: () => setActiveNav('library') },
    {
      id: 'flashcards',
      label: 'Open flashcards',
      icon: 'flashcards',
      run: () => setActiveNav('flashcards'),
    },
  ], [activeDeck, openCreateDeck]);

  const filteredDecks = decks.filter(
    (d) =>
      d.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!hydrated || !loaderDone) {
    return (
      <>
        <GrimoireLoader onDone={() => setLoaderDone(true)} />
        <EerieAmbience />
      </>
    );
  }

  return (
    <div id="scar-wrapper" className="h-screen flex flex-col bg-[var(--surface-page)] text-[var(--text-primary)] overflow-hidden">
      <ScarLayer />
      <TopBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onBrandClick={() => setActiveNav('home')}
        onCreateDeck={openCreateDeck}
        onOpenPalette={() => setPaletteOpen(true)}
      />

      <div className="flex flex-1 overflow-hidden">
        <AnimatePresence mode="wait">
          {sidebarOpen ? (
            <Sidebar
              key="sidebar"
              activeNav={activeNav}
              onNavChange={setActiveNav}
              decks={decks}
              selectedDeckId={resolvedDeckId}
              onSelectDeck={handleSelectDeck}
              onDeleteDeck={handleDeleteDeck}
              onToggleSidebar={toggleSidebar}
            />
          ) : (
            <motion.button
              key="reopen"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={toggleSidebar}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="shrink-0 w-10 my-8 self-start p-1 rounded-md bg-[var(--surface-sidebar)] border-r border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition"
            >
              <ChevronsRight className="w-4 h-4" />
            </motion.button>
          )}
        </AnimatePresence>

        <main className="flex-1 overflow-y-auto">
          <div className="max-w-[880px] mx-auto pt-16 px-6 sm:px-12 pb-16">
            {activeNav === 'flashcards' && activeDeck ? (
              <div className="space-y-12">
                {/* Header — 32px above next section */}
                <header className="flex items-center justify-between gap-6">
                  <div className="min-w-0">
                    <h1 className="gothic text-[30px] text-[var(--text-primary)] leading-tight truncate">
                      {activeDeck.title}
                    </h1>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <button
                      onClick={() =>
                        setModal({
                          kind: 'addCard',
                          deckId: activeDeck.id,
                          deckTitle: activeDeck.title,
                        })
                      }
                      className="h-10 px-4 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] rounded-full transition"
                    >
                      Add
                    </button>
                    {activeDeck.cards.length > 0 && (
                      <button
                        onClick={() => setStudyDeckId(activeDeck.id)}
                        disabled={activeDeck.cards.length === 0}
                        className="h-10 px-6 rounded-full bg-[var(--gold)] hover:bg-[var(--gold-dim)] text-[var(--text-on-gold)] text-sm font-semibold transition disabled:opacity-40"
                      >
                        Study
                      </button>
                    )}
                  </div>
                </header>

                {activeDeck.cards.length > 0 && currentCard ? (
                  <FlashcardStage
                    currentCard={currentCard}
                    currentIndex={safeIndex}
                    totalCards={activeDeck.cards.length}
                    isFlipped={isFlipped}
                    onFlip={() => setIsFlipped((v) => !v)}
                    onNext={handleNext}
                    onPrev={handlePrev}
                    onShuffle={handleShuffle}
                    onToggleStar={(id) => toggleStar(activeDeck.id, id)}
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-center space-y-4 rounded-2xl bg-[var(--surface-sunken)]">
                    <p className="text-sm text-[var(--text-secondary)]">No cards yet.</p>
                    <button
                      onClick={() =>
                        setModal({
                          kind: 'addCard',
                          deckId: activeDeck.id,
                          deckTitle: activeDeck.title,
                        })
                      }
                      className="h-10 px-6 rounded-full bg-[var(--gold)] hover:bg-[var(--gold-dim)] text-[var(--text-on-gold)] text-sm font-semibold transition"
                    >
                      Add card
                    </button>
                  </div>
                )}

                <CardList
                  cards={activeDeck.cards}
                  currentIndex={safeIndex}
                  onSelectCard={(idx) => {
                    setCurrentIndex(idx);
                    setIsFlipped(false);
                  }}
                  onToggleStar={(id) => toggleStar(activeDeck.id, id)}
                  onEditCard={(card) =>
                    setModal({ kind: 'editCard', deckId: activeDeck.id, card })
                  }
                  onDeleteCard={handleDeleteCard}
                />

                {/* Footer — help behind a "?" */}
                <footer className="flex items-start justify-between gap-4">
                  <button
                    onClick={() => setHelpOpen((v) => !v)}
                    aria-label="Keyboard shortcuts"
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition ${
                      helpOpen
                        ? 'bg-[var(--surface-sunken)] text-[var(--text-primary)]'
                        : 'bg-[var(--surface-sunken)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <HelpCircle className="w-4 h-4" />
                  </button>

                  {helpOpen && (
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[var(--text-tertiary)]">
                      {SHORTCUTS.map((s) => (
                        <div key={s.keys} className="flex items-center gap-2">
                          <kbd className="px-2 py-1 rounded bg-[var(--surface-sunken)] text-[var(--text-primary)] whitespace-nowrap">
                            {s.keys}
                          </kbd>
                          <span>{s.label}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <span className="text-xs text-[var(--text-tertiary)]">
                    {activeDeck.lastStudied === 'Just now' ? 'Studied just now' : `Last studied ${activeDeck.lastStudied}`}
                  </span>
                </footer>
              </div>
            ) : activeNav === 'flashcards' && !activeDeck ? (
              <div className="flex flex-col items-center justify-center py-24 text-center space-y-6">
                <p className="text-sm text-[var(--text-secondary)]">No decks yet.</p>
                <button
                  onClick={openCreateDeck}
                  className="h-10 px-6 rounded-full bg-[var(--gold)] hover:bg-[var(--gold-dim)] text-[var(--text-on-gold)] text-sm font-semibold transition"
                >
                  Create deck
                </button>
              </div>
            ) : (
              <DeckGrid
                activeNav={activeNav}
                decks={filteredDecks}
                onSelectDeck={handleSelectDeck}
                onDeleteDeck={handleDeleteDeck}
              />
            )}
          </div>
        </main>
      </div>

      {/* Modals */}
      <AnimatePresence>
        {modal?.kind === 'createDeck' && (
          <CreateDeckModal
            onClose={() => setModal(null)}
            onCreateDeck={handleCreateDeck}
          />
        )}
        {modal?.kind === 'addCard' && (
          <AddCardModal
            deckTitle={modal.deckTitle}
            onClose={() => setModal(null)}
            onAdd={handleAddCards}
          />
        )}
        {modal?.kind === 'editCard' && (
          <EditCardModal
            card={modal.card}
            onClose={() => setModal(null)}
            onSave={handleEditCard}
          />
        )}
      </AnimatePresence>

      {/* Command Palette — mounted fresh each open */}
      <AnimatePresence>
        {paletteOpen && (
          <CommandPalette
            onClose={() => setPaletteOpen(false)}
            decks={decks}
            actions={paletteActions}
            onSelectDeck={handleSelectDeck}
            onSelectCard={handlePaletteCard}
          />
        )}
      </AnimatePresence>

      {/* Eerie synthesized ambience + mute */}
      <EerieAmbience />

      {/* Study Mode — fullscreen overlay */}
      <AnimatePresence>
        {studyDeckId && (() => {
          const deck = decks.find((d) => d.id === studyDeckId);
          if (!deck || deck.cards.length === 0) {
            setStudyDeckId(null);
            return null;
          }
          return (
            <StudyMode
              key={studyDeckId}
              deckTitle={deck.title}
              cards={deck.cards}
              onExit={() => setStudyDeckId(null)}
            />
          );
        })()}
      </AnimatePresence>
    </div>
  );
}
