# Kiro Usage Write-Up — Grimoire

## How Kiro was used

### Kiro IDE / CLI / Web / Crew
During this build, Kiro-style workflow artifacts were applied from the repository root:
- **Specs:** `.kiro/specs/grimoire/spec.md` — structured requirement / implementation phases / acceptance criteria for the horror flashcard core.
- **Steering:** `.kiro/steering/{product,tech,structure}.md` — guardrails for product goals, tech stack/conventions, and folder structure.

### Custom agents
Custom agents were not separately installed in this environment; instead, Kiro-style sub-agent personas were simulated through focused, single-purpose code passes (data layer, study reducer, ambience, escalation) to keep context boundaries tight.

### Agent hooks
Hooks were mapped to practical workflow gates:
- **spec-acceptance:** run `pnpm exec tsc --noEmit` + `pnpm lint` after each feature pass (enforced here by verification after edits).
- **quality:** no blocking atmosphere effects (pointer-events, reduced motion) and non-destructive fallback behavior.

### Spec-driven development
The spec drove implementation in phases:
1. Data model, hooks, deck/card CRUD (`useDecks`).
2. Study mode + results (reducer, master/lost logic).
3. Ambience + atmosphere (Web Audio: `Kallu.wav`, `Room486.wav`, `doll.wav`).
4. Escalation + visuals (intensity ramp, corruption, image flash, level badge).

Compared to vibe coding, this produced traceable acceptance criteria and smaller verifiable steps.

### Steering docs
Used steering docs to keep Kiro responses aligned with stack constraints and product intent. The biggest differentiator was hard constraint enforcement: palette-only colors, non-blocking horror effects, accessibility / reduced-motion.

### MCP / Powers / PBT
In this session, MCP-style extension patterns were used via typed custom browser events for ambience / study / mode coordination. Property-based testing was not configured in this repo (no test runner); type-level correctness checks were used instead.

## Submission artifacts added
- `/.kiro` directory (specs, hooks, steering) — not gitignored.
- Progressive horror system (`useHorrorIntensity` → normal → glitch → level 100), study audio (`Room486.wav` distortion/reverb), ambience (`Kallu.wav`, `doll.wav`).
- Open-source-friendly docs/structure updated to a clean flashcard-app framing.

## Category / prize positioning
- **Primary category:** **Resurrection** — reviving the flashcard ritual with modern depth and atmosphere.
- **Bonus prizes:** “Best Horror Hack” potential; “Best Audio/Atmosphere” potential (Web Audio + procedural reverb/distortion); “Best Overall Tech” (Next.js + Web Audio).
