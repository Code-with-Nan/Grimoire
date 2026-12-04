"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HelpCircle, ChevronsRight, Pencil, Download, Copy, Pin, Star } from 'lucide-react';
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
import HorrorIntro from '../components/HorrorIntro';
import HorrorCorruption from '../components/HorrorCorruption';
import RandomImageFlash from '../components/RandomImageFlash';
import { useHorrorIntensity, intensityLabel } from '../hooks/useHorrorIntensity';
import { STUDY_MODE_EVENT, INTENSITY_EVENT } from '../hooks/useEerieAmbience';

type Modal =
  | { kind: 'createDeck' }
  | { kind: 'editDeck'; deck: FlashcardDeck }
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
  { keys: 'F / Space', label: 'Flip card' },
  { keys: 'S', label: 'Start study session' },
  { keys: 'N', label: 'Add cards' },
  { keys: 'Ctrl K', label: 'Command palette' },
  { keys: 'Ctrl Shift H', label: 'Color shift' },
  { keys: 'Esc', label: 'Stabilize / close' },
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
    duplicateDeck,
    unstarAll,
    deleteDeck,
    recordStudySession,
    addCards,
    updateCard,
    deleteCard,
    toggleStar,
    updateDeckMeta,
    togglePin,
    resetDeckProgress,
    importDecks,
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
  const [shifted, setShifted] = useState(false);

  // ── Color shifting mechanism (horror, but functional) ──────────────────
  // Manual toggle: button or Ctrl+Shift+H. Esc always stabilizes.
  // Horror systems can also request a shift via the `grimoire:shift` event.
  useEffect(() => {
    const onShiftEvent = () => setShifted((s) => !s);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShifted(false);
      const target = e.target instanceof HTMLElement ? e.target : null;
      const typing = !!target?.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""], [contenteditable="plaintext-only"]');
      if (typing) return;
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'h') {
        e.preventDefault();
        setShifted((s) => !s);
      }
    };
    window.addEventListener('grimoire:shift', onShiftEvent as EventListener);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('grimoire:shift', onShiftEvent as EventListener);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  // Persist sidebar collapsed/expanded across visits
  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_LS_KEY, sidebarOpen ? '1' : '0');
    } catch {
      // ignore
    }
  }, [sidebarOpen]);

  // ── Sudden shift: normal modern ↔ old worn UI (colors + alignment only) ──
  const [selectedDeckId, setSelectedDeckId] = useState<string>('');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [cardOrder, setCardOrder] = useState<string[] | null>(null);
  const [isFlipped, setIsFlipped] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [modal, setModal] = useState<Modal | null>(null);
  const [studyDeckId, setStudyDeckId] = useState<string | null>(null);
  const [studyStarredOnly, setStudyStarredOnly] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [loaderDone, setLoaderDone] = useState(false);
  const { level, intensity } = useHorrorIntensity();

  // Broadcast intensity to audio/visual systems.
  useEffect(() => {
    window.dispatchEvent(new CustomEvent(INTENSITY_EVENT, { detail: { value: intensity, level } }));
  }, [intensity, level]);

  // Tell ambience when study mode is active (Room486 distorted+reverbed in study).
  useEffect(() => {
    window.dispatchEvent(new CustomEvent(STUDY_MODE_EVENT, { detail: { active: !!studyDeckId } }));
  }, [studyDeckId]);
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

  const downloadJson = (filename: string, data: unknown) => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportAll = useCallback(() => {
    downloadJson('grimoire-decks.json', { version: 1, exportedAt: new Date().toISOString(), decks });
  }, [decks]);

  const handleExportDeck = useCallback((deckId: string) => {
    const deck = decks.find((d) => d.id === deckId);
    if (!deck) return;
    const safe = deck.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'deck';
    downloadJson(`${safe}.grimoire.json`, { version: 1, exportedAt: new Date().toISOString(), decks: [deck] });
  }, [decks]);

  const handleImportFile = useCallback(async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const payload = Array.isArray(parsed) ? parsed : (parsed?.decks ?? parsed);
      const result = importDecks(payload);
      if (result.error) window.alert(result.error);
      else window.alert(`Imported ${result.imported} deck${result.imported === 1 ? '' : 's'}.`);
    } catch {
      window.alert('Could not import that file. Make sure it is a valid Grimoire JSON export.');
    }
  }, [importDecks]);

  const paletteActions = useMemo<PaletteAction[]>(() => {
    const actions: PaletteAction[] = [
      { id: 'create', label: 'Create new deck', hint: 'New flashcard deck', icon: 'create', run: openCreateDeck },
      { id: 'export-all', label: 'Export all decks', hint: 'Download JSON backup', icon: 'library', run: handleExportAll },
    ];

    if (activeDeck) {
      if (activeDeck.cards.length > 0) {
        actions.push({
          id: 'study',
          label: 'Study current deck',
          hint: activeDeck.title,
          icon: 'study',
          run: () => { setStudyStarredOnly(false); setStudyDeckId(activeDeck.id); },
        });
        const starred = activeDeck.cards.filter((c) => c.starred).length;
        if (starred > 0) {
          actions.push({
            id: 'study-starred',
            label: 'Study starred cards',
            hint: `${starred} starred in ${activeDeck.title}`,
            icon: 'study',
            run: () => { setStudyStarredOnly(true); setStudyDeckId(activeDeck.id); },
          });
        }
      }
      actions.push(
        { id: 'add-card', label: 'Add cards to current deck', hint: activeDeck.title, icon: 'create', run: () => setModal({ kind: 'addCard', deckId: activeDeck.id, deckTitle: activeDeck.title }) },
        { id: 'edit-deck', label: 'Edit current deck', hint: activeDeck.title, icon: 'flashcards', run: () => setModal({ kind: 'editDeck', deck: activeDeck }) },
        { id: 'duplicate-deck', label: 'Duplicate current deck', hint: activeDeck.title, icon: 'create', run: () => duplicateDeck(activeDeck.id) },
        { id: 'export-deck', label: 'Export current deck', hint: activeDeck.title, icon: 'library', run: () => handleExportDeck(activeDeck.id) },
      );
    }

    actions.push(
      { id: 'shift', label: shifted ? 'Stabilize colors' : 'Shift colors', hint: 'Horror color shifting mechanism', icon: 'home', run: () => setShifted((s) => !s) },
      { id: 'home', label: 'Go to Home', icon: 'home', run: () => setActiveNav('home') },
      { id: 'library', label: 'Go to Library', icon: 'library', run: () => setActiveNav('library') },
      { id: 'flashcards', label: 'Open flashcards', icon: 'flashcards', run: () => setActiveNav('flashcards') },
    );

    return actions;
  }, [activeDeck, openCreateDeck, handleExportAll, handleExportDeck, duplicateDeck, shifted]);

  const normalizedSearchQuery = searchQuery.trim().toLowerCase();
  const filteredDecks = normalizedSearchQuery
    ? decks.filter(
      (d) =>
        d.title.toLowerCase().includes(normalizedSearchQuery) ||
        d.category.toLowerCase().includes(normalizedSearchQuery) ||
        (d.description ?? '').toLowerCase().includes(normalizedSearchQuery)
    )
    : decks;

  return (
    <>
      <MotionConfig reducedMotion="user">
        {!hydrated || !loaderDone ? (
          <HorrorIntro onDone={() => setLoaderDone(true)} />
        ) : (
          <HorrorCorruption intensity={intensity}>
            <div
              data-shifted={shifted}
              data-horror-level={level}
              className={"h-screen flex flex-col overflow-hidden transition-colors duration-150 " + (level >= 80 ? 'horror-severe' : level >= 40 ? 'horror-mid' : level >= 15 ? 'horror-mild' : '')}
            >
              <TopBar
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                onBrandClick={() => setActiveNav('home')}
                onCreateDeck={openCreateDeck}
                onExport={handleExportAll}
                onImport={handleImportFile}
                shifted={shifted}
                onToggleShift={() => setShifted((s) => !s)}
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
                      onDuplicateDeck={duplicateDeck}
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
                        {/* Header */}
                        <header className={`flex flex-col gap-5 ${shifted ? 'shift-header' : ''}`}>
                          <div className="flex items-start justify-between gap-6">
                            <div className="min-w-0">
                              <p className="text-[10px] tracking-[0.3em] text-[var(--text-tertiary)] uppercase mb-2 flex items-center gap-2">
                                <span>{activeDeck.category}</span>
                                {activeDeck.pinned && <span className="inline-flex items-center gap-1 text-[var(--gold)]"><Pin className="w-3 h-3" /> pinned</span>}
                              </p>
                              <h1
                                ref={deckHeadingRef}
                                tabIndex={-1}
                                className={`gothic text-[34px] text-[var(--text-primary)] leading-tight truncate ${shifted ? 'shift-text-left' : ''}`}
                              >
                                {activeDeck.title}
                              </h1>
                              {activeDeck.description && (
                                <p className="mt-2 text-sm text-[var(--text-secondary)] max-w-2xl">{activeDeck.description}</p>
                              )}
                              <p className="mt-3 text-xs text-[var(--text-tertiary)]">
                                {activeDeck.cards.length} card{activeDeck.cards.length === 1 ? '' : 's'} · {activeDeck.cards.filter((c) => c.mastery === 'mastered').length} mastered · {activeDeck.cards.filter((c) => c.starred).length} starred
                              </p>
                            </div>
                            <div className={`flex items-center gap-2 shrink-0 flex-wrap justify-end ${shifted ? 'shift-controls' : ''}`}>
                              <button onClick={() => setModal({ kind: 'editDeck', deck: activeDeck })} className="h-9 px-3 rounded-full text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition flex items-center gap-2" title="Edit deck">
                                <Pencil className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Edit</span>
                              </button>
                              <button onClick={() => handleExportDeck(activeDeck.id)} className="h-9 w-9 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition flex items-center justify-center" title="Export deck" aria-label="Export deck">
                                <Download className="w-4 h-4" />
                              </button>
                              <button onClick={() => { duplicateDeck(activeDeck.id); }} className="h-9 w-9 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition flex items-center justify-center" title="Duplicate deck" aria-label="Duplicate deck">
                                <Copy className="w-4 h-4" />
                              </button>
                              <button onClick={() => togglePin(activeDeck.id)} className={`h-9 w-9 rounded-full transition flex items-center justify-center ${activeDeck.pinned ? 'text-[var(--gold)] bg-[var(--surface-active)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)]'}`} title={activeDeck.pinned ? 'Unpin deck' : 'Pin deck'} aria-label={activeDeck.pinned ? 'Unpin deck' : 'Pin deck'} aria-pressed={activeDeck.pinned}>
                                <Pin className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 flex-wrap">
                            <button onClick={() => setModal({ kind: 'addCard', deckId: activeDeck.id, deckTitle: activeDeck.title })} className="h-10 px-4 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] rounded-full transition border border-[var(--border-subtle)]">
                              Add cards
                            </button>
                            {activeDeck.cards.length > 0 && (
                              <>
                                <button onClick={() => { setStudyStarredOnly(false); setStudyDeckId(activeDeck.id); }} className="h-10 px-6 rounded-full bg-[var(--gold)] hover:bg-[var(--gold-hover)] text-[var(--text-on-gold)] text-sm font-semibold transition">
                                  Study
                                </button>
                                {activeDeck.cards.some((c) => c.starred) && (
                                  <button onClick={() => { setStudyStarredOnly(true); setStudyDeckId(activeDeck.id); }} className="h-10 px-4 rounded-full text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition border border-[var(--border-subtle)] flex items-center gap-2" title="Study only starred cards">
                                    <Star className="w-3.5 h-3.5 text-[var(--gold)]" /> Study starred
                                  </button>
                                )}
                              </>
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
                          onUnstarAll={() => unstarAll(activeDeck.id)}
                          onResetProgress={() => resetDeckProgress(activeDeck.id)}
                        />

                        {/* Footer — help behind a "?" */}
                        <footer className="flex items-start justify-between gap-4">
                          <button
                            type="button"
                            onClick={() => setHelpOpen((v) => !v)}
                            aria-label="Keyboard shortcuts"
                            aria-expanded={helpOpen}
                            aria-controls="keyboard-shortcuts-help"
                            className={`w-8 h-8 rounded-full flex items-center justify-center transition ${helpOpen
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

                          <div className="text-right">
                            <span className="block text-xs text-[var(--text-tertiary)]">
                              {lastStudiedLabel
                                ? lastStudiedLabel === 'Just now'
                                  ? 'Studied just now'
                                  : `Last studied ${lastStudiedLabel}`
                                : 'Never studied'}
                            </span>
                            <span className="block text-[10px] tracking-[0.2em] uppercase text-[var(--text-tertiary)]/60 mt-1 font-mono">
                              signal {intensityLabel(level)} · {level}%
                            </span>
                          </div>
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
                        onDuplicateDeck={(id) => { duplicateDeck(id); }}
                        onTogglePin={togglePin}
                        onExportDeck={handleExportDeck}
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
                {modal?.kind === 'editDeck' && (
                  <CreateDeckModal
                    initial={modal.deck}
                    onClose={() => setModal(null)}
                    onCreateDeck={handleCreateDeck}
                    onSaveDeck={(deckId, patch) => {
                      updateDeckMeta(deckId, patch);
                    }}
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
                      `“${modal.deckTitle}” will be permanently deleted, along with all of its cards${modal.cardCount > 0 ? ` (${modal.cardCount})` : ''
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
                  if (!deck) return null;
                  const cardsForStudy = studyStarredOnly ? deck.cards.filter((c) => c.starred) : deck.cards;
                  if (cardsForStudy.length === 0 && !studyStarredOnly) return null;
                  return (
                    <StudyMode
                      key={`${studyDeckId}-${studyStarredOnly ? 'starred' : 'all'}`}
                      deckTitle={deck.title}
                      cards={deck.cards}
                      starredOnly={studyStarredOnly}
                      onExit={() => { setStudyDeckId(null); setStudyStarredOnly(false); }}
                      onComplete={handleStudyComplete}
                    />
                  );
                })()}
              </AnimatePresence>
            </div>
          </HorrorCorruption>
        )}
      </MotionConfig>

      {/* Mounted once across the loader/main-view swap so ambience survives. */}
      <EerieAmbience />
      <RandomImageFlash intensity={intensity} />
    </>
  );
}




