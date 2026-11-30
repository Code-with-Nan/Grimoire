import { FlashcardDeck } from './types';

export const DEMO_DECKS: FlashcardDeck[] = [
  {
    id: 'deck-1',
    title: 'Arcane Alchemical Reagents',
    category: 'Alchemy 101',
    cardCount: 5,
    lastStudied: '2 hours ago',
    cards: [
      {
        id: 'c1',
        term: 'Moonpetal Dust',
        definition: 'Harvested under a waxing crescent; stabilizes volatile transmutation brews.',
        starred: true,
      },
      {
        id: 'c2',
        term: 'Cindervine Root',
        definition: 'Subterranean flora that retains ambient heat and acts as a natural catalyst.',
      },
      {
        id: 'c3',
        term: 'Aetherial Dew',
        definition: 'Condensation collected from high-altitude ley lines at dawn.',
      },
      {
        id: 'c4',
        term: 'Quicksilver Resin',
        definition: 'Liquid-metal sap used to bind astral essences to physical talismans.',
        starred: true,
      },
      {
        id: 'c5',
        term: 'Obsidian Salt',
        definition: 'Crystalline mineral capable of absorbing residual hexes and ward interference.',
      },
    ],
  },
  {
    id: 'deck-2',
    title: 'Foundations of Modern React',
    category: 'Computer Science',
    cardCount: 4,
    lastStudied: 'Yesterday',
    cards: [
      {
        id: 'r1',
        term: 'Virtual DOM',
        definition:
          'A lightweight in-memory representation of the real DOM used to optimize UI updates via reconciliation.',
      },
      {
        id: 'r2',
        term: 'useEffect Hook',
        definition: 'Synchronizes a component with an external system after render.',
      },
      {
        id: 'r3',
        term: 'Props vs. State',
        definition:
          'Props are read-only inputs passed down from parent components; state is mutable data managed internally.',
      },
      {
        id: 'r4',
        term: 'Memoization',
        definition:
          'Caching expensive calculations or component renders using useMemo, useCallback, or React.memo.',
      },
    ],
  },
  {
    id: 'deck-3',
    title: 'Classical Latin Vocabulary',
    category: 'Languages',
    cardCount: 3,
    lastStudied: '3 days ago',
    cards: [
      {
        id: 'l1',
        term: 'Scientia',
        definition: 'Knowledge, science, or expert skill.',
      },
      {
        id: 'l2',
        term: 'Veritas',
        definition: 'Truth, reality, or genuineness.',
      },
      {
        id: 'l3',
        term: 'Per aspera ad astra',
        definition: 'Through hardships to the stars.',
      },
    ],
  },
];
