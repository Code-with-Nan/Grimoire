export interface Flashcard {
  id: string;
  term: string;
  definition: string;
  starred?: boolean;
}

export interface FlashcardDeck {
  id: string;
  title: string;
  category: string;
  cardCount: number;
  lastStudied: string;
  cards: Flashcard[];
}

export type ActiveNav = 'home' | 'library' | 'flashcards';
