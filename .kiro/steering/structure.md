# Structure Steering

## Layout
- `app/`: routes/layout/state shell, styles.
- `components/`: UI components.
- `hooks/`: state and ambience hooks.
- `data/`: types, seeds, formatting.
- `public/`: assets/audio.
- `assets/`: source design assets.

## Patterns
- State orchestration in `app/page.tsx`.
- Domain state in `hooks/useDecks.ts`.
- Atmosphere in `hooks/useEerieAmbience.ts` + related components.
- Effects escalate via `hooks/useHorrorIntensity.ts`.
