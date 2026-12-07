# Portfolio v2 tickets

`DESIGN.md` is the design source of truth. This backlog replaces the missing v1 ticket file; implementation follows the owner's confirmation to use DESIGN.md without a PoC file.

## 01 — Foundation and React sections — implemented

- [x] Semantic CSS color tokens, Tailwind v4 theme, dark default and system light theme.
- [x] Self-hosted Archivo / Inter / JetBrains Mono and fluid display scales.
- [x] Full-bleed hero, statement, marquee, project rows, checkpoints, closing, progress and cursor.
- [x] Preserve existing copy in typed data; normalize the duplicate year and clarify destination labels.
- [x] Scoped GSAP + ScrollTrigger only, exact GSAP version and lockfile; remove the v1 shader, rail, typing loop and unused animation/rendering dependencies.
- [x] Reduced-motion branches, live preference cleanup, keyboard focus, touch-visible content and marquee pause.
- [x] Build, lint and typecheck.
- [ ] Complete browser validation in ticket 02. Computer Use was stopped before visual inspection.

## 02 — Browser and accessibility acceptance — next

Use the local dev/preview server; do not deploy.

- Inspect desktop, 320px, 390px and tablet widths, plus 200% zoom: no clipped copy, overlaps or horizontal page scroll.
- Check both system color schemes, font loading/fallbacks, and text contrast.
- Verify hero drift, word scrub, seamless velocity marquee and pause/resume, once-only row reveals and progress endpoints.
- Test keyboard-only navigation, skip link, visible focus, external link names and unrevealed-row focus recovery.
- Test touch/coarse pointer: no custom cursor or hover-only content. Verify cursor inversion in both themes on a fine pointer.
- Toggle reduced motion live and reload with it enabled: readable final states, wrapped static marquee, no lag/scale or leftover transforms/listeners.
- Check StrictMode mount/unmount cleanup, browser console and hidden-tab/offscreen marquee behavior.

## 03 — Digital art strip — deferred

Use owner-selected art and existing tokens. Define assets and captions before implementation. Keep readable static images on touch and under reduced motion. No shader distortion until explicitly scoped; ask before any new dependency.

## 04 — Command palette — deferred

Define a small set of useful navigation actions first. Require keyboard operation, focus management, Escape dismissal and a visible touch entry point. Reuse the token system.

## 05 — Optional shader background experiment — deferred

Revisit only on an explicit ticket. Recover the old scene from git if useful, then fix resource/listener cleanup and connect its palette to tokens. At most one canvas; test contrast, reduced-motion/static fallback, mobile cost and offscreen/hidden-tab behavior before enabling it.

## 06 — Owner release review

After ticket 02 passes, review content, metadata/social preview, real-device performance and deployment readiness. The owner handles pushes, deployment and Vercel settings.

## Retired v1 directions

Fixed left rail, narrow content column, same-weight project/checkpoint cards, gradient-masked corner shader, typing/scrambling loops, ScrollToPlugin navigation and hardcoded grayscale utility palettes no longer fit v2. Do not reintroduce them as prerequisites for the deferred work.
