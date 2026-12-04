export type Mastery = 'new' | 'learning' | 'mastered';

export interface Flashcard {
  id: string;
  term: string;
  definition: string;
  starred?: boolean;
  mastery?: Mastery;
  /** ISO timestamp of last time this card was reviewed in study mode */
  lastReviewedAt?: string;
}

export interface StudySession {
  id: string;
  completedAt: string;
  totalCards: number;
  mastered: number;
  lost: number;
  passes: number;
}

export interface StudySessionResult {
  totalCards: number;
  mastered: number;
  lost: number;
  passes: number;
  /** card ids the user marked "know it" (final pass) */
  masteredCardIds?: string[];
  /** card ids the user failed on the final attempt */
  lostCardIds?: string[];
}

export interface FlashcardDeck {
  id: string;
  title: string;
  category: string;
  description?: string;
  cardCount: number;
  lastStudied: string;
  lastStudiedAt?: string;
  pinned?: boolean;
  studyHistory?: StudySession[];
  cards: Flashcard[];
}

export type ActiveNav = 'home' | 'library' | 'flashcards';

export type DeckSort = 'recent' | 'name' | 'cards' | 'mastery';
export type CardFilter = 'all' | 'starred' | 'learning' | 'new' | 'mastered';
