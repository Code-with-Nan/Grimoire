"use client";

import { useState, useEffect, useCallback, useSyncExternalStore } from 'react';
import {
  FlashcardDeck,
  Flashcard,
  StudySession,
  StudySessionResult,
} from '../data/types';
import { DEMO_DECKS } from '../data/data';

const LS_KEY = 'grimoire:decks';
const LS_BACKUP_KEY = 'grimoire:decks:recovery';

type SaveErrorListener = () => void;
let saveErrorMessage: string | null = null;
const saveErrorListeners = new Set<SaveErrorListener>();

function subscribeToSaveError(listener: SaveErrorListener) {
  saveErrorListeners.add(listener);
  return () => saveErrorListeners.delete(listener);
}

function getSaveErrorSnapshot() {
  return saveErrorMessage;
}

function getSaveErrorServerSnapshot() {
  return null;
}

function reportSaveError(message: string | null) {
  if (saveErrorMessage === message) return;
  saveErrorMessage = message;
  saveErrorListeners.forEach((listener) => listener());
}

type UnknownRecord = Record<string, unknown>;

let fallbackIdCounter = 0;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function createFallbackId(prefix: string): string {
  fallbackIdCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${fallbackIdCounter.toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}

function createUniqueId(
  prefix: string,
  isTaken?: (candidate: string) => boolean
): string {
  let id: string;

  do {
    try {
      if (typeof globalThis.crypto?.randomUUID === 'function') {
        id = `${prefix}-${globalThis.crypto.randomUUID()}`;
      } else {
        id = createFallbackId(prefix);
      }
    } catch {
      // Some browsers expose crypto.randomUUID but refuse to use it outside
      // a secure context. Fall back to a timestamp + sequence + random suffix.
      id = createFallbackId(prefix);
    }
  } while (isTaken?.(id));

  return id;
}

interface NormalizedCard {
  card: Flashcard;
  changed: boolean;
}

function normalizeCard(rawCard: UnknownRecord, usedIds: Set<string>): NormalizedCard {
  let changed = false;
  let id: string;

  if (
    typeof rawCard.id === 'string' &&
    rawCard.id.trim() !== '' &&
    !usedIds.has(rawCard.id)
  ) {
    id = rawCard.id;
  } else {
    id = createUniqueId('card', (candidate) => usedIds.has(candidate));
    changed = true;
  }
  usedIds.add(id);

  let term = '';
  if (typeof rawCard.term === 'string') {
    term = rawCard.term;
  } else {
    changed = true;
  }

  let definition = '';
  if (typeof rawCard.definition === 'string') {
    definition = rawCard.definition;
  } else {
    changed = true;
  }

  const card = { ...rawCard, id, term, definition } as Flashcard;

  if (typeof rawCard.starred === 'boolean') {
    card.starred = rawCard.starred;
  } else {
    delete card.starred;
    if (rawCard.starred !== undefined) changed = true;
  }

  if (rawCard.mastery === 'new' || rawCard.mastery === 'learning' || rawCard.mastery === 'mastered') {
    card.mastery = rawCard.mastery;
  } else {
    delete card.mastery;
    if (rawCard.mastery !== undefined) changed = true;
  }

  if (typeof rawCard.lastReviewedAt === 'string' && Number.isFinite(Date.parse(rawCard.lastReviewedAt))) {
    card.lastReviewedAt = rawCard.lastReviewedAt;
  } else {
    delete card.lastReviewedAt;
    if (rawCard.lastReviewedAt !== undefined) changed = true;
  }

  return { card, changed };
}

interface NormalizedStudySession {
  session: StudySession;
  changed: boolean;
}

function normalizeStudySession(raw: unknown): NormalizedStudySession | null {
  if (!isRecord(raw)) return null;

  const completedAt =
    typeof raw.completedAt === 'string' && Number.isFinite(Date.parse(raw.completedAt))
      ? raw.completedAt
      : null;
  const totalCards =
    typeof raw.totalCards === 'number' && Number.isInteger(raw.totalCards) && raw.totalCards > 0
      ? raw.totalCards
      : null;
  const mastered =
    typeof raw.mastered === 'number' && Number.isInteger(raw.mastered) && raw.mastered >= 0
      ? raw.mastered
      : null;
  const lost =
    typeof raw.lost === 'number' && Number.isInteger(raw.lost) && raw.lost >= 0
      ? raw.lost
      : null;
  const passes =
    typeof raw.passes === 'number' && Number.isInteger(raw.passes) && raw.passes >= 1
      ? raw.passes
      : null;

  if (
    completedAt === null ||
    totalCards === null ||
    mastered === null ||
    lost === null ||
    passes === null ||
    mastered + lost !== totalCards
  ) {
    return null;
  }

  let changed = false;
  let id: string;
  if (typeof raw.id === 'string' && raw.id.trim() !== '') {
    id = raw.id;
  } else {
    id = createUniqueId('session');
    changed = true;
  }

  return {
    session: { id, completedAt, totalCards, mastered, lost, passes },
    changed,
  };
}

interface NormalizedDeck {
  deck: FlashcardDeck;
  changed: boolean;
}

function normalizeDeck(
  rawDeck: UnknownRecord,
  usedDeckIds: Set<string>
): NormalizedDeck {
  let changed = false;
  let id: string;

  if (
    typeof rawDeck.id === 'string' &&
    rawDeck.id.trim() !== '' &&
    !usedDeckIds.has(rawDeck.id)
  ) {
    id = rawDeck.id;
  } else {
    id = createUniqueId('deck', (candidate) => usedDeckIds.has(candidate));
    changed = true;
  }
  usedDeckIds.add(id);

  let title = 'Untitled deck';
  if (typeof rawDeck.title === 'string' && rawDeck.title.trim() !== '') {
    title = rawDeck.title;
  } else {
    changed = true;
  }

  let category = 'General';
  if (typeof rawDeck.category === 'string' && rawDeck.category.trim() !== '') {
    category = rawDeck.category;
  } else {
    changed = true;
  }

  let description: string | undefined;
  if (rawDeck.description !== undefined) {
    if (typeof rawDeck.description === 'string' && rawDeck.description.trim() !== '') {
      description = rawDeck.description;
    } else {
      changed = true;
    }
  }

  let lastStudied = 'Never';
  if (typeof rawDeck.lastStudied === 'string' && rawDeck.lastStudied.trim() !== '') {
    lastStudied = rawDeck.lastStudied;
  } else {
    changed = true;
  }

  let lastStudiedAt: string | undefined;
  if (rawDeck.lastStudiedAt !== undefined) {
    if (
      typeof rawDeck.lastStudiedAt === 'string' &&
      Number.isFinite(Date.parse(rawDeck.lastStudiedAt))
    ) {
      lastStudiedAt = rawDeck.lastStudiedAt;
    } else {
      changed = true;
    }
  }

  let pinned = false;
  if (rawDeck.pinned !== undefined) {
    if (typeof rawDeck.pinned === 'boolean') {
      pinned = rawDeck.pinned;
    } else {
      changed = true;
    }
  }

  let studyHistory: StudySession[] | undefined;
  if (rawDeck.studyHistory !== undefined) {
    if (Array.isArray(rawDeck.studyHistory)) {
      studyHistory = [];
      for (const rawSession of rawDeck.studyHistory) {
        const normalized = normalizeStudySession(rawSession);
        if (!normalized) {
          changed = true;
          continue;
        }
        studyHistory.push(normalized.session);
        if (normalized.changed) changed = true;
      }
    } else {
      changed = true;
    }
  }

  const cards: Flashcard[] = [];
  if (Array.isArray(rawDeck.cards)) {
    const usedCardIds = new Set<string>();

    for (const rawCard of rawDeck.cards) {
      if (!isRecord(rawCard)) {
        changed = true;
        continue;
      }

      const normalized = normalizeCard(rawCard, usedCardIds);
      cards.push(normalized.card);
      if (normalized.changed) changed = true;
    }
  } else {
    changed = true;
  }

  if (rawDeck.cardCount !== cards.length) changed = true;

  const deck = {
    ...rawDeck,
    id,
    title,
    category,
    cardCount: cards.length,
    lastStudied,
    cards,
  } as FlashcardDeck;

  if (description !== undefined) {
    deck.description = description;
  } else {
    delete deck.description;
  }

  if (lastStudiedAt !== undefined) {
    deck.lastStudiedAt = lastStudiedAt;
  } else {
    delete deck.lastStudiedAt;
  }

  deck.pinned = pinned;

  if (studyHistory !== undefined) {
    deck.studyHistory = studyHistory;
  } else {
    delete deck.studyHistory;
  }

  return { deck, changed };
}

interface SanitizedDecks {
  decks: FlashcardDeck[];
  changed: boolean;
}

function sanitizeDecks(value: unknown): SanitizedDecks | null {
  if (!Array.isArray(value)) return null;

  const usedDeckIds = new Set<string>();
  const decks: FlashcardDeck[] = [];
  let changed = false;

  for (const rawDeck of value) {
    if (!isRecord(rawDeck)) {
      changed = true;
      continue;
    }

    const normalized = normalizeDeck(rawDeck, usedDeckIds);
    decks.push(normalized.deck);
    if (normalized.changed) changed = true;
  }

  return { decks, changed };
}

function backupDeckData(raw: string): boolean {
  try {
    localStorage.setItem(LS_BACKUP_KEY, raw);
    return true;
  } catch {
    return false;
  }
}

interface LoadDecksResult {
  decks: FlashcardDeck[];
  notice: string | null;
}

function loadDecks(): LoadDecksResult {
  if (typeof window === 'undefined') {
    return { decks: DEMO_DECKS, notice: null };
  }

  let raw: string | null;
  try {
    raw = localStorage.getItem(LS_KEY);
  } catch {
    return {
      decks: DEMO_DECKS,
      notice:
        'Saved decks could not be read because browser storage is unavailable. Demo decks are being shown for this session.',
    };
  }

  if (raw === null) {
    return { decks: DEMO_DECKS, notice: null };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    const backedUp = backupDeckData(raw);
    console.warn('[grimoire] Saved deck data could not be parsed. Demo decks were restored.');
    return {
      decks: DEMO_DECKS,
      notice: `Saved deck data was unreadable.${
        backedUp ? ' A recovery copy of the original data was kept.' : ''
      } Demo decks were restored.`,
    };
  }

  const sanitized = sanitizeDecks(parsed);
  if (!sanitized) {
    const backedUp = backupDeckData(raw);
    console.warn('[grimoire] Saved deck data was not a list of decks. Demo decks were restored.');
    return {
      decks: DEMO_DECKS,
      notice: `Saved deck data was not in a valid format.${
        backedUp ? ' A recovery copy of the original data was kept.' : ''
      } Demo decks were restored.`,
    };
  }

  if (sanitized.changed) {
    const backedUp = backupDeckData(raw);
    console.warn('[grimoire] Some saved deck data was repaired before loading.');
    return {
      decks: sanitized.decks,
      notice: `Some saved deck data was repaired and kept.${
        backedUp ? ' A recovery copy of the original data was kept.' : ''
      }`,
    };
  }

  return { decks: sanitized.decks, notice: null };
}

function saveDecks(decks: FlashcardDeck[]): string | null {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(decks));
    return null;
  } catch (error) {
    console.error('[grimoire] Deck data could not be saved.', error);
    const name = error instanceof DOMException ? error.name : '';
    if (name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED') {
      return 'Changes could not be saved because browser storage is full. Keep this tab open to avoid losing your latest changes.';
    }

    return 'Changes could not be saved because browser storage is unavailable or blocked. Keep this tab open to avoid losing your latest changes.';
  }
}

export function useDecks() {
  const [initialLoad] = useState<LoadDecksResult>(() => loadDecks());
  const [decks, setDecks] = useState<FlashcardDeck[]>(initialLoad.decks);
  const [hydrated, setHydrated] = useState(false);
  const dataWarning = initialLoad.notice;
  const saveError = useSyncExternalStore(
    subscribeToSaveError,
    getSaveErrorSnapshot,
    getSaveErrorServerSnapshot
  );

  useEffect(() => {
    // localStorage can only be read after mount, and the server render must
    // remain identical to the first client render to avoid hydration errors.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHydrated(true);
  }, []);

  // Persist every change once hydration has completed.
  useEffect(() => {
    if (!hydrated) return;
    reportSaveError(saveDecks(decks));
  }, [decks, hydrated]);

  // --- Deck operations ---

  const createDeck = useCallback((deck: FlashcardDeck) => {
    setDecks((prev) => [deck, ...prev]);
  }, []);

  const deleteDeck = useCallback((deckId: string) => {
    setDecks((prev) => prev.filter((d) => d.id !== deckId));
  }, []);

  const updateDeckMeta = useCallback(
    (deckId: string, patch: Partial<Pick<FlashcardDeck, 'title' | 'category' | 'description' | 'pinned'>>) => {
      setDecks((prev) =>
        prev.map((d) => (d.id === deckId ? { ...d, ...patch } : d))
      );
    },
    []
  );

  const togglePin = useCallback((deckId: string) => {
    setDecks((prev) =>
      prev.map((d) => (d.id === deckId ? { ...d, pinned: !d.pinned } : d))
    );
  }, []);

  const recordStudySession = useCallback(
    (deckId: string, result: StudySessionResult) => {
      if (result.totalCards <= 0) return;

      const completedAt = new Date().toISOString();
      const session: StudySession = {
        id: createUniqueId('session'),
        completedAt,
        totalCards: result.totalCards,
        mastered: result.mastered,
        lost: result.lost,
        passes: result.passes,
      };

      const mastered = new Set(result.masteredCardIds ?? []);
      const lost = new Set(result.lostCardIds ?? []);

      setDecks((prev) =>
        prev.map((d) => {
          if (d.id !== deckId) return d;
          const cards = d.cards.map((c) => {
            if (mastered.has(c.id)) {
              return { ...c, mastery: 'mastered' as const, lastReviewedAt: completedAt };
            }
            if (lost.has(c.id)) {
              return { ...c, mastery: 'learning' as const, lastReviewedAt: completedAt };
            }
            return c;
          });
          return {
            ...d,
            cards,
            lastStudied: 'Just now',
            lastStudiedAt: completedAt,
            studyHistory: [...(d.studyHistory ?? []), session],
          };
        })
      );
    },
    []
  );

  const duplicateDeck = useCallback((deckId: string) => {
    setDecks((prev) => {
      const src = prev.find((d) => d.id === deckId);
      if (!src) return prev;
      const copy: FlashcardDeck = {
        ...src,
        id: `deck-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        title: `${src.title} copy`,
        cards: src.cards.map((c) => ({ ...c, id: `card-${Date.now()}-${Math.random().toString(36).slice(2, 8)}` })),
        cardCount: src.cards.length,
      };
      return [copy, ...prev];
    });
  }, []);

  const clearCards = useCallback((deckId: string) => {
    setDecks((prev) =>
      prev.map((d) => (d.id === deckId ? { ...d, cards: [], cardCount: 0 } : d))
    );
  }, []);

  const unstarAll = useCallback((deckId: string) => {
    setDecks((prev) =>
      prev.map((d) =>
        d.id !== deckId ? d : { ...d, cards: d.cards.map((c) => ({ ...c, starred: false })) }
      )
    );
  }, []);

  const reorderCards = useCallback((deckId: string, fromIndex: number, toIndex: number) => {
    setDecks((prev) =>
      prev.map((d) => {
        if (d.id !== deckId) return d;
        if (fromIndex < 0 || fromIndex >= d.cards.length || toIndex < 0 || toIndex >= d.cards.length) return d;
        const cards = [...d.cards];
        const [moved] = cards.splice(fromIndex, 1);
        cards.splice(toIndex, 0, moved);
        return { ...d, cards };
      })
    );
  }, []);

  const resetDeckProgress = useCallback((deckId: string) => {
    setDecks((prev) =>
      prev.map((d) => {
        if (d.id !== deckId) return d;
        return {
          ...d,
          cards: d.cards.map((c) => ({ ...c, mastery: 'new' as const, lastReviewedAt: undefined })),
          studyHistory: [],
        };
      })
    );
  }, []);

  const importDecks = useCallback((incoming: unknown): { imported: number; error?: string } => {
    const sanitized = sanitizeDecks(Array.isArray(incoming) ? incoming : [incoming]);
    if (!sanitized || sanitized.decks.length === 0) {
      return { imported: 0, error: 'No valid decks found in the file.' };
    }
    // Assign fresh IDs to avoid collisions.
    const fresh = sanitized.decks.map((d) => {
      const newId = createUniqueId('deck');
      const usedCardIds = new Set<string>();
      const cards = d.cards.map((c) => {
        const cid = createUniqueId('card', (x) => usedCardIds.has(x));
        usedCardIds.add(cid);
        return { ...c, id: cid };
      });
      return { ...d, id: newId, cards, cardCount: cards.length };
    });
    setDecks((prev) => [...fresh, ...prev]);
    return { imported: fresh.length };
  }, []);

  // --- Card operations ---

  const addCards = useCallback(
    (deckId: string, newCards: Omit<Flashcard, 'id'>[]) => {
      if (newCards.length === 0) return;

      setDecks((prev) =>
        prev.map((d) => {
          if (d.id !== deckId) return d;

          const usedIds = new Set(d.cards.map((card) => card.id));
          const created = newCards.map((card) => {
            const id = createUniqueId('card', (candidate) => usedIds.has(candidate));
            usedIds.add(id);
            return { ...card, id };
          });

          return {
            ...d,
            cards: [...d.cards, ...created],
            cardCount: d.cards.length + created.length,
          };
        })
      );
    },
    []
  );

  const addCard = useCallback(
    (deckId: string, card: Omit<Flashcard, 'id'>) => {
      addCards(deckId, [card]);
    },
    [addCards]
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
      prev.map((d) => {
        if (d.id !== deckId) return d;

        const cards = d.cards.filter((c) => c.id !== cardId);
        if (cards.length === d.cards.length) return d;

        return {
          ...d,
          cards,
          cardCount: cards.length,
        };
      })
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
    dataWarning,
    saveError,
    createDeck,
    deleteDeck,
    duplicateDeck,
    clearCards,
    unstarAll,
    updateDeckMeta,
    togglePin,
    recordStudySession,
    reorderCards,
    resetDeckProgress,
    importDecks,
    addCard,
    addCards,
    updateCard,
    deleteCard,
    toggleStar,
  };
}
