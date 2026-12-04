# Product Steering

## Product
Grimoire is a next-generation flashcard web app for creating decks, studying cards, and tracking mastery.

## Goals
- Make creating and organizing flashcards fast and low-friction.
- Keep study sessions focused, with clear feedback (mastered/learning results).
- Preserve a polished, memorable UI while keeping core workflows reliable.
- Work fully client-side with local persistence (no backend dependency).

## User-facing principles
- Core actions (create deck, add card, flip, study, search) must always be obvious.
- Visual effects must never block input or break keyboard/screen-reader basics.
- Save user data safely to localStorage and recover gracefully from bad data.
- Prefer simple, explainable features over hidden complexity.

## Feature priorities
1. Deck CRUD, import/export, organization (pin/sort/filter).
2. Card CRUD, search/filter/sort, starring.
3. Study flow with progress/mastery tracking.
4. Atmosphere/progression effects layered on top (non-blocking).
