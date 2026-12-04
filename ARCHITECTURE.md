# Grimoire — Architecture

Grimoire is a client-side Next.js flashcard application. Decks and cards are stored locally in the browser, with no backend required.

## Stack

- **Framework:** Next.js 16 (App Router)
- **UI:** React 19, TypeScript
- **Styling:** Tailwind CSS v4, CSS custom properties, Sass helpers
- **Motion:** Framer Motion
- **Icons:** Lucide React
- **Persistence:** `localStorage`
- **Package manager:** pnpm

## Project structure

```text
app/
  layout.tsx        Root layout, fonts, global styles
  page.tsx          Main app screen and state orchestration
  globals.css       Theme tokens and global styles
  fonts.scss        Font utility classes

components/
  TopBar.tsx        Search, create, import/export, theme shift toggle
  Sidebar.tsx       Navigation and deck list
  DeckGrid.tsx      Deck overview with sort/filter/organize actions
  FlashcardStage.tsx  Card viewer (flip/next/prev/shuffle)
  CardList.tsx      Card browser with search/filter/sort
  StudyMode.tsx     Study session flow and results
  CreateDeckModal.tsx  Create/edit deck
  AddCardModal.tsx  Add cards
  EditCardModal.tsx Edit a card
  ConfirmDeleteModal.tsx  Delete confirmation
  CommandPalette.tsx  Quick actions and navigation
  EerieAmbience.tsx Audio ambience toggle
  HorrorIntro.tsx   Entry screen
  HorrorCorruption.tsx  Visual atmosphere effects / color-shift events
  RandomImageFlash.tsx  Occasional image flash overlay

hooks/
  useDecks.ts       Deck/card state, normalization, persistence, CRUD
  useDialogA11y.ts  Dialog focus/escape handling
  useEerieAmbience.ts  Audio graph and playback controls

data/
  types.ts          Shared types
  data.ts           Demo seed data
  format.ts         Date/label formatting
```

## State and data flow

- `app/page.tsx` owns view state (selected deck, active card, modals, study session, search, color-shift mode).
- `hooks/useDecks.ts` owns deck/card data and persists it to `localStorage` (`grimoire:decks`), with basic validation/repair and a recovery backup key.
- Study results update deck study history and per-card mastery (`new`, `learning`, `mastered`).

## Key features

- Deck CRUD, pinning, duplication, JSON import/export
- Card CRUD, starring, search/filter/sort, mastery tracking
- Study mode (all cards or starred only, reverse mode, retry pass, results summary)
- Command palette and keyboard shortcuts
- Local-only persistence with no server dependency

## Notes

- The app is currently a single-screen experience (`/`).
- There is no automated test suite configured; use `pnpm lint`, `pnpm exec tsc --noEmit`, and manual smoke testing.
