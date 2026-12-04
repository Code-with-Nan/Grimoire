export interface Flashcard {
  id: string;
  term: string;
  definition: string;
  starred?: boolean;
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
}

export interface FlashcardDeck {
  id: string;
  title: string;
  category: string;
  cardCount: number;
  lastStudied: string;
  lastStudiedAt?: string;
  studyHistory?: StudySession[];
  cards: Flashcard[];
}

export type ActiveNav = 'home' | 'library' | 'flashcards';
