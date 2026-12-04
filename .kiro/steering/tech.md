# Tech Steering

## Stack
- Next.js 16 App Router + React 19 + TypeScript (strict).
- Tailwind CSS v4 + CSS custom properties + Sass helpers.
- Framer Motion for animation.
- Local-first state via hooks/useDecks (localStorage persistence).

## Conventions
- Prefer client components with `use client` for interactive UI.
- Use palette tokens from `app/globals.css` for all colors (no new hues).
- Prefer `control-flat`, tokens like `--surface-*`, `--text-*`, `--gold`, etc.
- Keep horror atmosphere effects non-blocking (pointer-events-none, aria-hidden).
- Run `pnpm exec tsc --noEmit` and `pnpm lint` before finishing changes.

## Environment notes
- Next dev/build requires network once for next/font self-hosting.
- Audio files live in `public/` and are referenced from there.
