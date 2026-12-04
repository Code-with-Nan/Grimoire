"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HelpCircle, ChevronsRight } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import {
  ActiveNav,
  Flashcard,
  FlashcardDeck,
  StudySessionResult,
} from '../data/types';
import { formatLastStudied } from '../data/format';
import { useDecks } from '../hooks/useDecks';
import TopBar from '../components/TopBar';
import Sidebar from '../components/Sidebar';
import FlashcardStage from '../components/FlashcardStage';
import CardList from '../components/CardList';
import DeckGrid from '../components/DeckGrid';
import CreateDeckModal from '../components/CreateDeckModal';
import AddCardModal from '../components/AddCardModal';
import EditCardModal from '../components/EditCardModal';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal';
import StudyMode from '../components/StudyMode';
import CommandPalette, { PaletteAction } from '../components/CommandPalette';
import EerieAmbience from '../components/EerieAmbience';
import GrimoireLoader from '../components/GrimoireLoader';
import ScarLayer from '../components/ScarLayer';

type Modal =
  | { kind: 'createDeck' }
  | { kind: 'addCard'; deckId: string; deckTitle: string }
  | { kind: 'editCard'; deckId: string; card: Flashcard }
  | { kind: 'deleteDeck'; deckId: string; deckTitle: string; cardCount: number }
  | {
      kind: 'deleteCard';
      deckId: string;
      deckTitle: string;
      cardId: string;
      cardTerm: string;
    };

const SIDEBAR_LS_KEY = 'grimoire:sidebarOpen';

const SHORTCUTS: { keys: string; label: string }[] = [
  { keys: '←  →', label: 'Browse cards' },
  { keys: 'F', label: 'Flip card' },
  { keys: 'S', label: 'Start study session' },
  { keys: 'N', label: 'Add cards' },
  { keys: 'Ctrl K', label: 'Command palette' },
];

function shuffleIds(ids: string[]): string[] {
  const shuffled = [...ids];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export default function GrimoireApp() {
  const {
    decks,
    hydrated,
    dataWarning,
    saveError,
    createDeck,
    deleteDeck,
    recordStudySession,
    addCards,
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
  const [cardOrder, setCardOrder] = useState<string[] | null>(null);
  const [isFlipped, setIsFlipped] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [modal, setModal] = useState<Modal | null>(null);
  const [studyDeckId, setStudyDeckId] = useState<string | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [loaderDone, setLoaderDone] = useState(false);
  const deckHeadingRef = useRef<HTMLHeadingElement>(null);

  const resolvedDeckId =
    selectedDeckId && decks.find((d) => d.id === selectedDeckId)
      ? selectedDeckId
      : decks[0]?.id ?? '';

  const activeDeck = decks.find((d) => d.id === resolvedDeckId);

  const orderedCards = useMemo(() => {
    if (!activeDeck) return [];

    if (!cardOrder) return activeDeck.cards;

    const cardsById = new Map(activeDeck.cards.map((card) => [card.id, card]));
    const ordered = cardOrder
      .map((id) => cardsById.get(id))
      .filter((card): card is Flashcard => Boolean(card));
    const includedIds = new Set(ordered.map((card) => card.id));
    const newlyAdded = activeDeck.cards.filter((card) => !includedIds.has(card.id));

    return newlyAdded.length > 0 ? [...ordered, ...newlyAdded] : ordered;
  }, [activeDeck, cardOrder]);

  const safeIndex = activeDeck
    ? Math.min(currentIndex, Math.max(0, orderedCards.length - 1))
    : 0;
  const currentCard = orderedCards[safeIndex] ?? null;
  const lastStudiedLabel = activeDeck
    ? hydrated
      ? formatLastStudied(activeDeck)
      : activeDeck.lastStudied
    : '';

  // ---- Navigation ----
  const handleSelectDeck = (deckId: string) => {
    setSelectedDeckId(deckId);
    setCurrentIndex(0);
    setCardOrder(null);
    setIsFlipped(false);
    setActiveNav('flashcards');
  };

  // ---- Card flipping ----
  const handleNext = useCallback(() => {
    const count = orderedCards.length;
    if (count === 0) return;
    setIsFlipped(false);
    setCurrentIndex((prev) => (Math.min(prev, count - 1) + 1) % count);
  }, [orderedCards.length]);

  const handlePrev = useCallback(() => {
    const count = orderedCards.length;
    if (count === 0) return;
    setIsFlipped(false);
    setCurrentIndex((prev) => (Math.min(prev, count - 1) - 1 + count) % count);
  }, [orderedCards.length]);

  const handleShuffle = () => {
    if (orderedCards.length < 2) return;

    const currentOrder = orderedCards.map((card) => card.id);
    const shuffled = shuffleIds(currentOrder);

    // A shuffle should visibly change the order when more than one card exists.
    if (shuffled.every((id, index) => id === currentOrder[index])) {
      const first = shuffled.shift();
      if (first) shuffled.push(first);
    }

    setCardOrder(shuffled);
    setCurrentIndex(0);
    setIsFlipped(false);
  };

  // ---- Deck management ----
  const handleCreateDeck = (deck: FlashcardDeck) => {
    createDeck(deck);
    setSelectedDeckId(deck.id);
    setCurrentIndex(0);
    setCardOrder(null);
    setIsFlipped(false);
    setActiveNav('flashcards');
    setModal(null);
  };

  const requestDeleteDeck = (deckId: string) => {
    const deck = decks.find((d) => d.id === deckId);
    if (!deck) return;

    setModal({
      kind: 'deleteDeck',
      deckId,
      deckTitle: deck.title,
      cardCount: deck.cards.length,
    });
  };

  // ---- Card management ----
  const handleAddCards = (cards: Omit<Flashcard, 'id'>[]) => {
    if (modal?.kind !== 'addCard') return;
    addCards(modal.deckId, cards);
    setModal(null);
  };

  const handleEditCard = (patch: Pick<Flashcard, 'term' | 'definition'>) => {
    if (modal?.kind !== 'editCard') return;
    updateCard(modal.deckId, modal.card.id, patch);
    setModal(null);
  };

  const requestDeleteCard = (cardId: string) => {
    if (!activeDeck) return;

    const card = activeDeck.cards.find((c) => c.id === cardId);
    if (!card) return;

    setModal({
      kind: 'deleteCard',
      deckId: activeDeck.id,
      deckTitle: activeDeck.title,
      cardId: card.id,
      cardTerm: card.term,
    });
  };

  const handleConfirmDelete = () => {
    if (modal?.kind === 'deleteDeck') {
      deleteDeck(modal.deckId);

      if (resolvedDeckId === modal.deckId) {
        setSelectedDeckId('');
        setCurrentIndex(0);
        setCardOrder(null);
        setIsFlipped(false);
      }

      setModal(null);
      return;
    }

    if (modal?.kind === 'deleteCard') {
      const deck = decks.find((d) => d.id === modal.deckId);
      if (!deck) {
        setModal(null);
        return;
      }

      const deletedIndex = orderedCards.findIndex((card) => card.id === modal.cardId);
      const previousCount = orderedCards.length;
      deleteCard(modal.deckId, modal.cardId);

      if (resolvedDeckId === modal.deckId) {
        setCurrentIndex((prev) => {
          const nextCount = Math.max(0, previousCount - 1);
          if (nextCount === 0) return 0;
          if (deletedIndex === -1) return Math.min(prev, nextCount - 1);
          if (deletedIndex < prev) return Math.max(0, prev - 1);
          return Math.min(prev, nextCount - 1);
        });
        setIsFlipped(false);
      }

      setModal(null);
    }
  };

  // ---- Command palette card selection ----
  const handlePaletteCard = (deckId: string, cardIndex: number) => {
    setSelectedDeckId(deckId);
    setCurrentIndex(cardIndex);
    setCardOrder(null);
    setIsFlipped(false);
    setActiveNav('flashcards');
  };

  const handleStudyComplete = useCallback(
    (result: StudySessionResult) => {
      if (!studyDeckId) return;
      recordStudySession(studyDeckId, result);
    },
    [recordStudySession, studyDeckId]
  );

  // ---- Keyboard shortcuts (main view) ----
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target instanceof HTMLElement ? e.target : null;

      // Never hijack typing or content-editable input.
      if (
        target &&
        (target.isContentEditable ||
          target.closest(
            'input, textarea, select, [contenteditable="true"], [contenteditable=""], [contenteditable="plaintext-only"]'
          ))
      ) {
        return;
      }

      if (modal || studyDeckId || paletteOpen) return;

      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen(true);
        return;
      }

      // Leave browser and OS modifier combinations alone.
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const isControl = target?.closest('button, a, [role="button"], [role="link"]');
      const isArrowKey = e.key === 'ArrowLeft' || e.key === 'ArrowRight';

      // On a focused control, let Space/Enter activate it natively and avoid
      // single-letter shortcuts. Arrow keys still browse cards.
      if (isControl && !isArrowKey) return;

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

  const openCreateDeck = useCallback(() => setModal({ kind: 'createDeck' }), []);

  const paletteActions = useMemo<PaletteAction[]>(() => {
    const actions: PaletteAction[] = [
      { id: 'create', label: 'Create new deck', hint: 'New flashcard deck', icon: 'create', run: openCreateDeck },
    ];

    if (activeDeck && activeDeck.cards.length > 0) {
      actions.push({
        id: 'study',
        label: 'Study current deck',
        hint: activeDeck.title,
        icon: 'study',
        run: () => setStudyDeckId(activeDeck.id),
      });
    }

    actions.push(
      { id: 'home', label: 'Go to Home', icon: 'home', run: () => setActiveNav('home') },
      { id: 'library', label: 'Go to Library', icon: 'library', run: () => setActiveNav('library') },
      {
        id: 'flashcards',
        label: 'Open flashcards',
        icon: 'flashcards',
        run: () => setActiveNav('flashcards'),
      }
    );

    return actions;
  }, [activeDeck, openCreateDeck]);

  const normalizedSearchQuery = searchQuery.trim().toLowerCase();
  const filteredDecks = normalizedSearchQuery
    ? decks.filter(
        (d) =>
          d.title.toLowerCase().includes(normalizedSearchQuery) ||
          d.category.toLowerCase().includes(normalizedSearchQuery)
      )
    : decks;

  return (
    <>
      <MotionConfig reducedMotion="user">
        {!hydrated || !loaderDone ? (
          <GrimoireLoader onDone={() => setLoaderDone(true)} />
        ) : (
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
              onDeleteDeck={requestDeleteDeck}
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
            {(dataWarning || saveError) && (
              <div className="mb-8 space-y-3">
                {dataWarning && (
                  <p
                    role="status"
                    className="rounded-xl border border-[var(--border-modal)] bg-[var(--surface-sunken)] px-4 py-3 text-xs text-[var(--text-secondary)]"
                  >
                    {dataWarning}
                  </p>
                )}
                {saveError && (
                  <p
                    role="alert"
                    className="rounded-xl border border-[var(--oxblood-strong)] bg-[var(--oxblood-hover)] px-4 py-3 text-xs text-[var(--text-primary)]"
                  >
                    {saveError}
                  </p>
                )}
              </div>
            )}
            {activeNav === 'flashcards' && activeDeck ? (
              <div className="space-y-12">
                {/* Header — 32px above next section */}
                <header className="flex items-center justify-between gap-6">
                  <div className="min-w-0">
                    <h1
                      ref={deckHeadingRef}
                      tabIndex={-1}
                      className="gothic text-[30px] text-[var(--text-primary)] leading-tight truncate"
                    >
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
                        className="h-10 px-6 rounded-full bg-[var(--gold)] hover:bg-[var(--gold-hover)] text-[var(--text-on-gold)] text-sm font-semibold transition disabled:bg-[var(--surface-disabled)] disabled:text-[var(--text-disabled)] disabled:cursor-not-allowed"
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
                    totalCards={orderedCards.length}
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
                      className="h-10 px-6 rounded-full bg-[var(--gold)] hover:bg-[var(--gold-hover)] text-[var(--text-on-gold)] text-sm font-semibold transition"
                    >
                      Add card
                    </button>
                  </div>
                )}

                <CardList
                  key={activeDeck.id}
                  cards={orderedCards}
                  currentIndex={safeIndex}
                  onSelectCard={(idx) => {
                    setCurrentIndex(idx);
                    setIsFlipped(false);
                  }}
                  onToggleStar={(id) => toggleStar(activeDeck.id, id)}
                  onEditCard={(card) =>
                    setModal({ kind: 'editCard', deckId: activeDeck.id, card })
                  }
                  onDeleteCard={requestDeleteCard}
                />

                {/* Footer — help behind a "?" */}
                <footer className="flex items-start justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => setHelpOpen((v) => !v)}
                    aria-label="Keyboard shortcuts"
                    aria-expanded={helpOpen}
                    aria-controls="keyboard-shortcuts-help"
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition ${
                      helpOpen
                        ? 'bg-[var(--surface-sunken)] text-[var(--text-primary)]'
                        : 'bg-[var(--surface-sunken)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <HelpCircle className="w-4 h-4" />
                  </button>

                  {helpOpen && (
                    <div
                      id="keyboard-shortcuts-help"
                      className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[var(--text-tertiary)]"
                    >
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
                    {lastStudiedLabel === 'Just now'
                      ? 'Studied just now'
                      : `Last studied ${lastStudiedLabel}`}
                  </span>
                </footer>
              </div>
            ) : activeNav === 'flashcards' && !activeDeck ? (
              <div className="flex flex-col items-center justify-center py-24 text-center space-y-6">
                <p className="text-sm text-[var(--text-secondary)]">No decks yet.</p>
                <button
                  onClick={openCreateDeck}
                  className="h-10 px-6 rounded-full bg-[var(--gold)] hover:bg-[var(--gold-hover)] text-[var(--text-on-gold)] text-sm font-semibold transition"
                >
                  Create deck
                </button>
              </div>
            ) : (
              <DeckGrid
                activeNav={activeNav}
                decks={filteredDecks}
                onSelectDeck={(deckId) => {
                  handleSelectDeck(deckId);
                  requestAnimationFrame(() => deckHeadingRef.current?.focus());
                }}
                onDeleteDeck={requestDeleteDeck}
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
        {modal?.kind === 'deleteDeck' && (
          <ConfirmDeleteModal
            title="Delete deck?"
            description={
              `“${modal.deckTitle}” will be permanently deleted, along with all of its cards${
                modal.cardCount > 0 ? ` (${modal.cardCount})` : ''
              }. This cannot be undone.`
            }
            confirmLabel="Delete deck"
            onCancel={() => setModal(null)}
            onConfirm={handleConfirmDelete}
          />
        )}
        {modal?.kind === 'deleteCard' && (
          <ConfirmDeleteModal
            title="Delete card?"
            description={
              modal.cardTerm.trim()
                ? `“${modal.cardTerm}” will be permanently deleted from “${modal.deckTitle}”. This cannot be undone.`
                : `This card will be permanently deleted from “${modal.deckTitle}”. This cannot be undone.`
            }
            confirmLabel="Delete card"
            onCancel={() => setModal(null)}
            onConfirm={handleConfirmDelete}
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

      {/* Study Mode — fullscreen overlay */}
      <AnimatePresence>
        {studyDeckId && (() => {
          const deck = decks.find((d) => d.id === studyDeckId);
          if (!deck || deck.cards.length === 0) return null;
          return (
            <StudyMode
              key={studyDeckId}
              deckTitle={deck.title}
              cards={deck.cards}
              onExit={() => setStudyDeckId(null)}
              onComplete={handleStudyComplete}
            />
          );
        })()}
      </AnimatePresence>
          </div>
        )}
      </MotionConfig>

      {/* Mounted once across the loader/main-view swap so ambience survives. */}
      <EerieAmbience />
    </>
  );
}
