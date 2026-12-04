# Kiro Hooks

## quality-gate

- Trigger: after file edits in `app/`, `components/`, `hooks/`, `data/`, `public/` paths.
- Action: run `pnpm exec tsc --noEmit` and `pnpm lint`.
- Failure behavior: halt and surface errors before proceeding to next phase.

## atmosphere-gate

- Trigger: before building/serving final bundle.
- Action: verify `public/` contains `Kallu.wav`, `Room486.wav`, `doll.wav`; verify `/.kiro` is not gitignored.
- Failure behavior: block release if audio assets missing or `.kiro` ignored.

## spec-sync

- Trigger: when spec phase status is marked complete.
- Action: update `.kiro/specs/grimoire/spec.md` status checklist.
