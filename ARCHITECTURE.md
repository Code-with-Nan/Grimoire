# Grimoire — Architecture

A single-page, client-side **Next.js 16 (App Router) + React 19 + TypeScript** flashcard app. All state is local; there is no backend, no server component data fetching, and no network API. It runs entirely in the browser.

---

## 1. Stack

| Concern | Choice |
| --- | --- |
| Framework | **Next.js 16.4.6** (App Router, Turbopack, Cache Components) |
| UI runtime | **React 19.3** (`"use client"` everywhere; `react-dom` 19.3) |
| Language | **TypeScript 5.9**, `strict`, `noEmit`, `moduleResolution: bundler`, `@/*` → `./*` |
| Styling | **Tailwind CSS 4.3.3** (CSS-first, `@import "tailwindcss"`; `@tailwindcss/turbopack`) + **Sass** (`app/fonts.scss`) + CSS custom properties |
| Fonts | **`next/font/google`** self-hosted: **Literata** (200–900, italic, var `--font-literata`), **UnifrakturMaguntia** (400, var `--font-unifraktur`, "Gothic"), **Cormorant Garamond** (300–700, italic, var `--font-cormorant`) |
| Icons | **lucide-react 1.84** |
| Motion | **Framer Motion 14** (`motion`, `AnimatePresence`) + **GSAP 3.15** (`gsap.fromTo`) |
| Persistence | `localStorage` (no DB, no cookies, no server storage) |
| Sound | **Web Audio API** (synthesized, no asset) |
| Lint | **ESLint 9** + `eslint-config-next` 16.4 |
| Package manager | **pnpm** (workspace) |

Scripts (`package.json`): `dev` · `build` · `start` · `lint`. No test runner configured.

---

## 2. Directory layout

```
app/
  layout.tsx        Root layout; loads fonts (next/font/google), globals.css, fonts.scss; metadata
  page.tsx          "use client" root: ALL app state + handlers; renders TopBar/Sidebar/<main>/modals/palette/StudyMode/EerieAmbience
  globals.css       @import tailwindcss; THEME TOKENS (8-color palette + derived); controls; scrollbars; focus; selection; keyframes; eerie effects
  fonts.scss        Sass: .logo-font; generated .literata-200..900 (next/font vars; .literata-100 omitted)
  favicon.ico
components/         Presentational client components (see §4)
hooks/
  useDecks.ts       Deck + card state; localStorage persistence; seed DEMO_DECKS; CRUD; star
  useEerieAmbience.ts  Synthesized Web Audio ambience + mute/persist + gesture-start + cleanup
data/
  types.ts          Flashcard, FlashcardDeck, ActiveNav
  data.ts           DEMO_DECKS seed
(root) ARCHITECTURE.md · README.md · CONTRIBUTING.md · ...
```

There is **no `src/`, no API routes, no server actions, no middleware, no providers**. `app/page.tsx` is the single screen (`/`); only `/_not-found` is auto-generated.

---

## 3. State model

**App-level (`app/page.tsx`, `useState`):**
- `sidebarOpen` (persisted `grimoire:sidebarOpen`), `activeNav: ActiveNav = 'home'|'library'|'flashcards'`, `selectedDeckId`, `currentIndex`, `isFlipped`, `searchQuery`, `modal`, `studyDeckId`, `paletteOpen`, `helpOpen`.

**Decks (`hooks/useDecks.ts`):**
- `decks`, `hydrated`; `FlashcardDeck { id,title,category,cardCount,lastStudied,cards: Flashcard[] }`; `Flashcard { id,term,definition,starred? }`.
- localStorage key `grimoire:decks`; seed `DEMO_DECKS` if empty/corrupt; `hydrated` gate (`if(!hydrated) return null`).
- Ops: `createDeck`, `deleteDeck`, `updateDeckMeta`, `touchDeck`, `addCard`, `updateCard`, `deleteCard`, `toggleStar`.

**Component-local:** modal drafts (`AddCardModal`, `CreateDeckModal`, `EditCardModal`), `CardList.starredOnly`, `FlashcardStage.flippedOnce`, `StudyMode` reducer, `CommandPalette` query/cursor, `EerieAmbience` muted (persisted `grimoire:eerieSound`), **`useEerieAmbience`** audio refs (`AudioContext`, master `GainNode`, stoppers).

**StudyMode reducer (`components/StudyMode.tsx`):** `Phase = 'studying'|'results'`; `State { queue, done, requeue, current, isFlipped, phase, totalCards, passNumber }`; `Action = FLIP|KNOW_IT|STILL_LEARNING|RESTART`; shuffled passes; requeue; mastered→results. `RESTART` rebuilds full deck.

---

## 4. Components

- **TopBar** — obsidian header; brand (`Logo` + `.logo-font` "Grimoire"); search input → `searchQuery`; `⌘K` → `onOpenPalette` (`setPaletteOpen(true)`); **"New Deck"** (gold) → `onCreateDeck`. **No hamburger** (sidebar owns collapse).
- **Sidebar** (`motion.aside`, Framer enter/leave, `AnimatePresence`, keyed; persisted collapse) — obsidian + `1px --border-hairline`; **`ChevronsLeft` collapse only** (no "Menu" text); nav Home/Library/Flashcards (active `--surface-active`, **no gold**); deck list (count, select, oxblood-on-hover delete); `onToggleSidebar`. When closed, a `ChevronsRight` reopen button renders **in the sidebar area, not the navbar**.
- **FlashcardStage** — card `--surface-card`, flipped `--surface-card-back`, `border --border-card`; `motion.p` front/back fade; corner listen + **starred gold / `--star-off`**; flip hint; progress `Card X of N`; ghost buttons; prev/next + counter; `onToggleStar`.
- **CardList** — obsidian rows; `divide-y --border-subtle`; hover `--surface-hover`; active `--surface-active`; term/def; hover edit + **oxblood delete**; **starred gold**; "Starred · N" filter; sage `--text-sage`.
- **DeckGrid** — obsidian tiles; hover `--surface-hover`; category; oxblood-on-hover delete; `Layers`.
- **CreateDeckModal** — **ONLY creates a new empty deck**; `motion.div`; obsidian `--surface-modal` + `--border-hairline`; `rounded-2xl`; **title + optional category only**; `cards: []`, `cardCount: 0`; **no card-adding** (that's `AddCardModal`); `X`, `Cancel`, gold **"Create deck"** (disabled until title). 
- **AddCardModal** — separate add-cards dialog; multi-row term/def + auto-grow; `rounded` sheet; hairline; `--surface-input`; gold focus; oxblood remove; sage ready; **gold "Add N card(s)"**; Framer; **not** conflated with `CreateDeckModal`. `--backdrop-blur-[6px]`.
- **EditCardModal** — edit one card; `control-flat`; gold save; `motion`.
- **CommandPalette** — `Ctrl/Cmd+K`; obsidian `--surface-modal` + hairline; search; commands/decks/cards; **gold-select active**; `⌘` hints; `Esc`; `motion`. 
- **StudyMode** — fullscreen; obsidian; header + **progress track `--progress-track`/gold fill** + "Pass N"; card `--surface-card`→`--surface-card-back` + `--border-card`; Term/Definition; **Know it = sage**, **Still learning = oxblood-fill + parchment (not oxblood-as-text)**; keyboard (Space/Enter flip, 1/→, 2/←, Esc). **Results** (intentional eerie "secret part of Death" variant, restored per request): `motion.div`; obsidian-`#000` + `#E5DAD3`; `#A52A32` "death" hues; `#78947D/#A52A32/#B9A59B`; `#151112/#302123/#382326/#211719/#302023/#BD343D/#71383A/#938780`; brand `死`; seal `終/死`; `Remembered/Forgotten/Attempts`; `It manifests within`/`The Record Ends`; `<<deck>>`; `%` + `ನೆನಪಿಸಿಕೊಂಡ`; icon-only restart + advance; `ಈ ಜ್ಞಾನವನ್ನು ಏನು ಮಾಡುತ್ತಾ?`; `R`/`Esc`. **`%`/counts remain accurate; GSAP `resultsRef`.** (See conflict note §8.) 
- **Logo** — palette-only spellbook+star; `.logo-font`; halo/spine `--lavender`, page `--lavender`, fill `--surface-card`, **`--gold` star**.
- **EerieAmbience** — palette-only mute toggle (`Volume2/VolumeX`, `aria-pressed`); synthesized sound (§6).

---

## 5. Theming (`app/globals.css`, `app/fonts.scss`)

**Hard constraints honored:** only the 8 palette colors; **no pure `#000`/`#FFF`**; no new hue; intermediates only via **opacity** or **mixing two palette colors**; no invented effect; effects recolored palette-only; minimal restraint; honest output. (Framework-emitted `--color-white`, `--tw-*`, `#0000` shadows in built CSS are Tailwind defaults, not app colors.)

**Required palette tokens (exact):**
`--obsidian #0B0B0D · --charcoal #2A2A2E · --aubergine #332632 · --parchment #E8DCC3 · --gold #C9A227 · --lavender #82768F · --oxblood #6E1E1E · --sage #777D68`

**Derived (opacity / two-color mixes only; `transparent` = absence):**
- **Surfaces:** `--surface-page/--surface-sidebar = obsidian`; `--surface-card = aubergine35/obsidian`; `--surface-card-back = aubergine55/obsidian`; `--surface-row = obsidian`; `--surface-input = obsidian60%`; **`--surface-modal = obsidian`**; `--surface-sunken = charcoal25/obsidian`; `--surface-hover = charcoal40%`; `--surface-active = aubergine40%`; `--backdrop = obsidian70%`.
- **Borders:** `--border-hairline parchment4%`, `--border-subtle parchment6%`, `--border-modal parchment8%`, `--border-card lavender15%`, `--star-off lavender40%`.
- **Text:** `--text-primary parchment85%`, `--text-secondary lavender70%`, `--text-tertiary lavender70%+parchment30%`, `--text-disabled parchment25%`, `--text-placeholder`, `--text-on-gold obsidian`, `--text-on-oxblood parchment90%`, `--text-sage sage`.
- **Gold (single light):** `--gold-dim 50%`, `--gold-ring 20%`, `--gold-select 25%`, `--progress-track charcoal` + solid gold fill. **Oxblood:** `--oxblood-fill`, `--oxblood-hover15%`, `--oxblood-strong25%`. **Sage:** `--sage-soft15%`.
- **Selection:** `--selection = gold25%`. **Scrollbar:** `--scrollbar-thumb charcoal60%`, `--scrollbar-track transparent`. **Shadow:** `--shadow-modal 0 24px 64px obsidian60%` (no pure black; no glow). **Focus:** `--focus-ring 0 0 0 3px gold20%` + `1px gold border`. 
- **Fonts:** `--font-literata`, `--font-unifraktur`, `--font-cormorant` (set by `next/font/google` on `<html>`); `.literata-200..900`, `.logo-font`, **`.gothic`**.

**Eerie layer:** `.gothic`; `@keyframes eerie-vanish` `.animate-eerie-vanish`; `eerie-drift` `.animate-eerie-drift`; `eerie-gradient-shift` `.animate-eerie-gradient` (`steps`, palette-only); `@media (prefers-reduced-motion: reduce)` disables. **Not glitch.**

**Retained existing effects (recolored palette-only, none added/removed):** `trophy-pop/float`, `halo-pulse`, `sparkle`, `confetti-fall` + `Confetti`, `rise-in`, `ring-draw`, `shine-sweep`, `modal` (Framer/GSAP now), `animate-*`; `::selection`; `::-webkit-scrollbar*`; `.control-flat`; `:focus-visible`. 

**Accessibility measured (WCAG luminance):** parchment85≈10.6, obsidian-on-gold≈8.1, gold≈8.1, sage≈4.6 (sparingly), parchment-on-oxblood≈7.0; **lavender70≈2.8 (<4.5)** → secondary only ≥14px + `--text-tertiary` (~6.9) for small; disabled exempt; `prefers-reduced-motion`.

---

## 6. Sound (`hooks/useEerieAmbience.ts`, `components/EerieAmbience.tsx`) — **kallu.wav**

Uses the provided **`assets/Kallu.wav`**, served from **`public/Kallu.wav`** (and `public/kallu.wav`); looped, low volume. (No longer synthesized Web Audio.) Still:
- looped `Kallu.wav`; `HTMLAudioElement`; `preload=auto`; `volume=0.4`.
- **Gesture start:** `pointerdown`/`keydown` once; `ctx.resume()`; **autoplay-policy safe**.
- **Mute** (`VolumeX`, `aria-pressed`, persisted `grimoire:eerieSound`, pause/play); **unmount cleanup**; **`startedRef` guard**; `audio.play().catch`. **Cannot autoplay without a user gesture.**
- Palette not involved.

---

## 7. Data flow

`page.tsx` owns state → passes `decks` + callbacks down. `useDecks` reads/writes `localStorage`. `CreateDeckModal.onCreateDeck` → `handleCreateDeck` (create **empty** deck, select, `activeNav='flashcards'`, close). `AddCardModal.onAdd` → `addCard` per card. `EditCardModal.onSave` → `updateCard`. `onDeleteCard/onDeleteDeck` → `deleteCard/deleteDeck`. `onToggleStar` → `toggleStar`. `Ctrl/Cmd+K`, arrows, `F`/Space, `S`, `N`, `Esc`; `StudyMode` own keys; persistence keys `grimoire:decks`, `grimoire:sidebarOpen`, `grimoire:eerieSound`. 

**AnimatePresence** keys; `motion-safe` reduced-motion; `"use client"`; SSR-safe (`typeof window`, `hydrated`, lazy localStorage init). 

---

## 8. Known issues / honest notes

- **Pre-existing lint error (not introduced):** `hooks/useDecks.ts:34` `react-hooks/set-state-in-effect` (setState synchronously in mount effect). Build + TS pass. 
- **`motion` + `AnimatePresence`:** correct keys; no effect harm. 
- **Honesty:** numeric `%`/counts remain accurate; eerie is atmosphere. The restored intentional StudyMode "secret part of Death" results block (§4) intentionally uses off-palette `#000/#A52A32/…`, pure black, `死/終`, Kannada, renamed labels (`Remembered/Forgotten/Attempts`, `The Record Ends`, `It manifests within`), icon-only buttons; per user it is a secret part of Death, not a lie about app state. **Everything else remains palette-only + no pure `#000`/`#FFF`.** 
- **`onOpenPalette`** must remain wired (search `⌘K` → `setPaletteOpen(true)`). 
- **Sound** can't autoplay without a user gesture; `kallu.wav` looped + mute; file must be in `public/`. 
- **Fonts:** `next/font/google` requires network on first build to self-host; emits `@font-face` + CSS vars; **`UnifrakturMaguntia`** (no underscore); **Literata 200–900** (no `literata-100`); **no `font-sans` override on app root**; **no external `@import url(fonts.googleapis…)`** (stripped by Tailwind v4). 
- **Generated artifacts** (`.next`, `tsconfig.tsbuildinfo`) are not source; `node_modules`, user `.vscode`, `debug.log`, `.git` untouched. 

---

## 9. Fonts — **why Google fonts weren't working, and the fix**

**Diagnosis (root causes found, in this codebase):**
1. **`@import url('https://fonts.googleapis.com/…')` was stripped by Tailwind CSS v4** (Lightning CSS) from built output → no `@font-face` → `font-family` names fell back to system fonts. **Verified:** built CSS contained no `fonts.googleapis.com`. (CSS `@import` order alone didn't help.)
2. **`font-sans` on the app root** (`font-family: var(--font-sans)`) **overrode `literata-400` on `<body>`**, so Literata never applied to most UI even when loaded. 
3. **`Unifraktur_Maguntia` vs `UnifrakturMaguntia`.** `next/font/google` exports **`UnifrakturMaguntia`** (no underscore); wrong name → "Unknown font." 
4. **`.literata-100` generated but Literata has no `100` weight** (available **200–900**; original Google URL used `wght@0,7..72,200..900`); `next/font` rejects `100`. Removed; Sass `@for $i from 1 through 8`. 
5. **`.logo-font` duplicated** (globals + fonts.scss); removed duplicate. `.font-display` removed → `.gothic`. 

**Fix (applied):**
- **`next/font/google`** in `app/layout.tsx`: `Literata` (200–900 + italic, `--font-literata`), `UnifrakturMaguntia` (400, `--font-unifraktur`), `Cormorant_Garamond` (300–700 + italic, `--font-cormorant`), `subsets:['latin']`, `display:'swap'`, applied to `<html>`; **self-hosted at build; no runtime Google request.** 
- `.literata-*`, `.logo-font`, `.gothic` → `font-family: var(--font-…, <fallback>)`. 
- **removed `font-sans`** app-root override; body `literata-400`. 
- **removed stripped external `@import url(fonts.googleapis…)`.** 
- `@import "tailwindcss";` first. 
- **Build passes; verified** built CSS has `@font-face` (self-hosted `.woff2`), `--font-*`, `.literata-*`, `.logo-font`, `.gothic`, no `googleapis`. 

**Note:** `Cormorant Garamond` is loaded (`--font-cormorant`) but no class currently references it; `.font-display` removed. **Network is needed once at build** for `next/font/google`. 

---

## 10. Cleanup performed

- Re-applied a **palette-only honest StudyMode results block** (`Session Complete/Perfect Recall`, accurate `%`, `Know it`, `Still learning`, `Passes`, `R…`, keyboard hint, `Study again`, `Back to deck`, hairline, `gothic`, eerie, `motion`, GSAP) replacing a non-palette/non-`gothic` variant; verified **only the 8 palette hex remain** + no pure `#000`/`#FFF`, no off-palette hues. 
- **Removed unused:** unused CSS tokens `--border-lavender`, `--gold-focus`, `--surface-disabled`, `--shadow-soft`; unused `@keyframes modal-in` + `.modal-enter` (modal now Framer); `.literata-100`; duplicate `.logo-font`; removed `font-sans` root; removed stripped Google `@import`. 
- **Restored** `TopBar` (Logo, search icon + `⌘K`, `onOpenPalette`, "New Deck", no hamburger, no dropped props) and palette-clean. 
- **Deleted generated artifacts** `.next/`, `tsconfig.tsbuildinfo` (regenerated on build). 
- **Not removed (not mine / not unnecessary):** `node_modules`, `.git`, `.vscode`, `debug.log`, `next-env.d.ts`, `app/favicon.ico`, `app/fonts.scss`, user `pnpm-lock.yaml`, `AGENTS.md`, empty `ARCHITECTURE.md`→filled. 
- Build ✓ + TS ✓; lint: only pre-existing `useDecks.ts` error.

### Loading screen (`components/GrimoireLoader.tsx`, **GSAP**)

Eerie fullscreen loader shown until `hydrated && loaderDone`. **"grimoire"** (`.gothic` + `.logo-font`, UnifrakturMaguntia, self-hosted) in parchment on obsidian. **Everything fades normally**; then **ONE single large distorted full-page blink — the entire screen goes completely black `#000`, hard snap in/out — then homepage** (`onDone`). No other irregular/weird effects. `prefers-reduced-motion`: calm fade, no black blink. `aria`. `gsap.context(...).revert()`. Rendered with `EerieAmbience`. (Completely-black blink overrides general no-pure-`#000` per request; rest palette-only.)

### Sound details (restored/extended; **nothing else changed**)

- **Calm baseline:** `kallu.wav` looped, low `CALM_GAIN`, Web Audio `createMediaElementSource`, **safety `DynamicsCompressorNode` limiter**, `crossOrigin`, fade-in. 
- **Study results (pass OR failed):** `STUDY_MODE`/`StudyMode` dispatches **`STUDY_RESULTS_EVENT`** (`grimoire:study-results`, `{passed}`) on `phase==='results'`; hook → **`setStressed(true)`** for `RESULTS_DISTORT_MS` then **calm**: `WaveShaperNode` distortion + added noise `noiseGain`, **NOT louder** (`STRESSED_GAIN < CALM_GAIN`), limiter. **No literal ear-deafening.** 
- **Random breaks:** `scheduleRandomGlitch`, brief `triggerGlitch`, **irregular `Math.random` `GLITCH_MIN_MS=60_000` … `GLITCH_MAX_MS=23h`**, reschedules; timers cleared. (**Cannot test a 23h wait.**) 
- **Fullscreen on open** (`app/page.tsx`): `document.documentElement.requestFullscreen()`, `document.fullscreenElement` check, `.catch`, **first `pointerdown`/`keydown` retry** — **browser requires a user gesture; cannot truly *force* fullscreen on load**, no new UI. 
- Mute persists; `prefers-reduced-motion` does not silence sound; **cannot verify `kallu.wav` contents.**