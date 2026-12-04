# Spec: Grimoire Horror Flashcard Core

## Goal
Deliver a functional flashcard app with gradual horror progression, atmosphere, and study-mode audio.

## Requirements
1. Deck CRUD, add/edit/delete cards, star cards.
2. Study mode: flip, know-it/still-learning, retry passes, results.
3. Local persistence via localStorage with normalization and recovery.
4. Atmosphere: gradual intensity from normal to 100, corruption, image flash, audio (Kallu/Room486/doll).
5. UI must stay usable: effects non-blocking, keyboard accessible.

## Implementation phases
- Phase 1: data model, hooks, deck/card operations.
- Phase 2: study mode and results.
- Phase 3: ambience and atmosphere hooks.
- Phase 4: intensity escalation and stage visuals.

## Acceptance
- `pnpm exec tsc --noEmit` passes.
- `pnpm lint` passes.
- Effects do not block input.
- Audio switches to Room486 + distortion/reverb during study.
