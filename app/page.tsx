"use client";

import { useState } from 'react';
import { Plus, Zap } from 'lucide-react';
import { ActiveNav, Flashcard, FlashcardDeck } from '../data/types';
import { useDecks } from '../hooks/useDecks';
import TopBar from '../components/TopBar';
import Sidebar from '../components/Sidebar';
import FlashcardStage from '../components/FlashcardStage';
import CardList from '../components/CardList';
import DeckGrid from '../components/DeckGrid';
import RightPanel from '../components/RightPanel';
import CreateDeckModal from '../components/CreateDeckModal';
import AddCardModal from '../components/AddCardModal';
import EditCardModal from '../components/EditCardModal';
import StudyMode from '../components/StudyMode';

type Modal =
  | { kind: 'createDeck' }
  | { kind: 'addCard'; deckId: string; deckTitle: string }
  | { kind: 'editCard'; deckId: string; card: Flashcard };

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

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeNav, setActiveNav] = useState<ActiveNav>('flashcards');
  const [selectedDeckId, setSelectedDeckId] = useState<string>('');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [modal, setModal] = useState<Modal | null>(null);
  const [studyDeckId, setStudyDeckId] = useState<string | null>(null);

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
  const handleNext = () => {
    if (!activeDeck) return;
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev + 1) % activeDeck.cards.length);
  };

  const handlePrev = () => {
    if (!activeDeck) return;
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev - 1 + activeDeck.cards.length) % activeDeck.cards.length);
  };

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

  const filteredDecks = decks.filter(
    (d) =>
      d.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!hydrated) return null;

  return (
    <div className="min-h-screen bg-[#040505] text-white flex flex-col font-sans selection:bg-[#4255FF] selection:text-white">
      <TopBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
        onBrandClick={() => setActiveNav('home')}
        onCreateDeck={() => setModal({ kind: 'createDeck' })}
      />

      <div className="flex flex-1 overflow-hidden">
        {sidebarOpen && (
          <Sidebar
            activeNav={activeNav}
            onNavChange={setActiveNav}
            decks={decks}
            selectedDeckId={resolvedDeckId}
            onSelectDeck={handleSelectDeck}
            onCreateDeck={() => setModal({ kind: 'createDeck' })}
            onDeleteDeck={handleDeleteDeck}
          />
        )}

        <main className="flex-1 overflow-y-auto p-6 lg:p-10">
          <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Center Column */}
            <div className="lg:col-span-8 space-y-8">
              {activeNav === 'flashcards' && activeDeck ? (
                <>
                  {/* Deck Header */}
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <span className="inline-block text-xs font-bold uppercase tracking-wider text-[#7583FF] mb-1">
                        {activeDeck.category}
                      </span>
                      <h1 className="text-2xl sm:text-3xl font-bold text-white">
                        {activeDeck.title}
                      </h1>
                    </div>
                    <div className="flex items-center gap-2">
                      {activeDeck.cards.length > 0 && (
                        <button
                          onClick={() => setStudyDeckId(activeDeck.id)}
                          className="px-4 py-2 rounded-lg bg-[#4255FF] hover:bg-[#3546E0] text-sm font-semibold transition flex items-center gap-2"
                        >
                          <Zap className="w-4 h-4" />
                          Study
                        </button>
                      )}
                      <button
                        onClick={() =>
                          setModal({
                            kind: 'addCard',
                            deckId: activeDeck.id,
                            deckTitle: activeDeck.title,
                          })
                        }
                        className="px-4 py-2 rounded-lg bg-[#2E3856] hover:bg-[#3B476B] text-sm font-semibold transition flex items-center gap-2"
                      >
                        <Plus className="w-4 h-4" />
                        Add Cards
                      </button>
                    </div>
                  </div>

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
                    <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
                      <p className="text-[#939BB4] text-sm">This deck has no cards yet.</p>
                      <button
                        onClick={() =>
                          setModal({
                            kind: 'addCard',
                            deckId: activeDeck.id,
                            deckTitle: activeDeck.title,
                          })
                        }
                        className="px-5 py-2.5 rounded-lg bg-[#4255FF] hover:bg-[#3546E0] text-sm font-bold text-white transition flex items-center gap-2"
                      >
                        <Plus className="w-4 h-4" />
                        Add First Card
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
                </>
              ) : activeNav === 'flashcards' && !activeDeck ? (
                <div className="flex flex-col items-center justify-center py-24 text-center space-y-5">
                  <p className="text-[#939BB4]">You have no decks yet.</p>
                  <button
                    onClick={() => setModal({ kind: 'createDeck' })}
                    className="px-6 py-3 rounded-xl bg-[#4255FF] hover:bg-[#3546E0] text-sm font-bold text-white transition flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Create Your First Deck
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

            {/* Right Panel */}
            {activeDeck && (
              <RightPanel
                activeDeck={activeDeck}
                currentIndex={safeIndex}
                onCreateDeck={() => setModal({ kind: 'createDeck' })}
              />
            )}
          </div>
        </main>
      </div>

      {/* Modals */}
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

      {/* Study Mode — fullscreen overlay */}
      {studyDeckId && (() => {
        const deck = decks.find((d) => d.id === studyDeckId);
        if (!deck || deck.cards.length === 0) {
          setStudyDeckId(null);
          return null;
        }
        return (
          <StudyMode
            deckTitle={deck.title}
            cards={deck.cards}
            onExit={() => setStudyDeckId(null)}
          />
        );
      })()}
    </div>
  );
}
