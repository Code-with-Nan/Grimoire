"use client";

import { useState, useEffect, useCallback } from 'react';
import { FlashcardDeck, Flashcard } from '../data/types';
import { DEMO_DECKS } from '../data/data';

const LS_KEY = 'grimoire:decks';

function loadDecks(): FlashcardDeck[] {
  if (typeof window === 'undefined') return DEMO_DECKS;
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return JSON.parse(raw) as FlashcardDeck[];
  } catch {
    // corrupted — fall through to seed
  }
  return DEMO_DECKS;
}

function saveDecks(decks: FlashcardDeck[]) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(decks));
  } catch {
    // quota exceeded — ignore
  }
}

export function useDecks() {
  const [decks, setDecks] = useState<FlashcardDeck[]>([]);
  const [hydrated, setHydrated] = useState(false);

  // Load from localStorage once on mount
  useEffect(() => {
    setDecks(loadDecks());
    setHydrated(true);
  }, []);

  // Persist every change
  useEffect(() => {
    if (hydrated) saveDecks(decks);
  }, [decks, hydrated]);

  // --- Deck operations ---

  const createDeck = useCallback((deck: FlashcardDeck) => {
    setDecks((prev) => [deck, ...prev]);
  }, []);

  const deleteDeck = useCallback((deckId: string) => {
    setDecks((prev) => prev.filter((d) => d.id !== deckId));
  }, []);

  const updateDeckMeta = useCallback(
    (deckId: string, patch: Partial<Pick<FlashcardDeck, 'title' | 'category'>>) => {
      setDecks((prev) =>
        prev.map((d) => (d.id === deckId ? { ...d, ...patch } : d))
      );
    },
    []
  );

  const touchDeck = useCallback((deckId: string) => {
    setDecks((prev) =>
      prev.map((d) =>
        d.id === deckId ? { ...d, lastStudied: 'Just now' } : d
      )
    );
  }, []);

  // --- Card operations ---

  const addCard = useCallback(
    (deckId: string, card: Omit<Flashcard, 'id'>) => {
      const newCard: Flashcard = { ...card, id: `card-${Date.now()}` };
      setDecks((prev) =>
        prev.map((d) =>
          d.id === deckId
            ? { ...d, cards: [...d.cards, newCard], cardCount: d.cards.length + 1 }
            : d
        )
      );
      return newCard;
    },
    []
  );

  const updateCard = useCallback(
    (deckId: string, cardId: string, patch: Partial<Omit<Flashcard, 'id'>>) => {
      setDecks((prev) =>
        prev.map((d) =>
          d.id !== deckId
            ? d
            : {
                ...d,
                cards: d.cards.map((c) =>
                  c.id === cardId ? { ...c, ...patch } : c
                ),
              }
        )
      );
    },
    []
  );

  const deleteCard = useCallback((deckId: string, cardId: string) => {
    setDecks((prev) =>
      prev.map((d) =>
        d.id !== deckId
          ? d
          : {
              ...d,
              cards: d.cards.filter((c) => c.id !== cardId),
              cardCount: Math.max(0, d.cards.length - 1),
            }
      )
    );
  }, []);

  const toggleStar = useCallback((deckId: string, cardId: string) => {
    setDecks((prev) =>
      prev.map((d) =>
        d.id !== deckId
          ? d
          : {
              ...d,
              cards: d.cards.map((c) =>
                c.id === cardId ? { ...c, starred: !c.starred } : c
              ),
            }
      )
    );
  }, []);

  return {
    decks,
    hydrated,
    createDeck,
    deleteDeck,
    updateDeckMeta,
    touchDeck,
    addCard,
    updateCard,
    deleteCard,
    toggleStar,
  };
}
