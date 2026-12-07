# Saad El Mlili — portfolio

Personal portfolio: type-led, scroll-driven, monochrome. Big display type, GSAP scroll
animation, a custom cursor. One idea per viewport, no accent color.

> "I build things that work exactly as described. Nothing less, nothing more."

Live at [sel-mlil.vercel.app](https://sel-mlil.vercel.app).

## Stack

- **React 19 + Vite + TypeScript**
- **Tailwind CSS v4** — colors and type map from CSS variables via `@theme inline` in `src/index.css`
- **GSAP + ScrollTrigger** — the only animation dependency, pinned exact
- **Fonts** self-hosted variable TTFs in `public/fonts`, with their OFL licenses
  (Archivo for display, Inter for body, JetBrains Mono for labels)

No other runtime dependencies. There is no WebGL canvas in v2.

## Scripts

```bash
npm run dev        # start the dev server
npm run build      # typecheck + production build
npm run lint       # eslint
npm run typecheck  # tsc, no emit
npm run preview    # serve the production build
```

## Where things live

| Path | What it is |
|---|---|
| `DESIGN.md` | **Source of truth** — tokens, type, motion, scroll patterns, cursor |
| `tickets.md` | Backlog, in execution order |
| `AGENTS.md` | Working agreement |
| `.agents/skills/` | `design-system` and `gsap-motion` skills |
| `src/data/` | Typed content: `profile`, `projects`, `checkpoints` — copy lives here |
| `src/components/` | Hero, Statement, Marquee, Projects, Experience, Footer, Cursor, ProgressBar |
| `src/hooks/usePortfolioMotion.ts` | All scroll animations, scoped and reverted on unmount |
| `src/index.css` | Tokens, `@font-face`, component CSS |

Content is data, not markup: edit copy in `src/data/`, not in components.

## Rules that keep it honest

- Colors come from `--bg`, `--fg`, `--mu`, `--ln`, `--inverse`. No hardcoded hex in components.
- Display type is Archivo, uppercase, tight. Body is Inter 300. Mono is metadata only.
- Animate `transform` and `opacity` only; respect `prefers-reduced-motion`.
- The custom cursor runs on fine pointers only; touch keeps the native cursor.
- Nothing is hover-only — every row is readable without hovering.

Deferred: the digital art strip, the command palette, and the shader background.
They plug into the same tokens when explicitly ticketed.
