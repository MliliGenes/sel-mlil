---
name: gsap-motion
description: Use when adding or editing scroll-triggered animation, text reveals, the velocity marquee, row hover motion, the progress bar, the custom cursor, or ambient layers in the portfolio.
---

Patterns and values live in `DESIGN.md` (Motion, Scroll patterns, Custom cursor). Implementation rules:

For pinned horizontal projects, read `PROJECTS.md` for panel data and anatomy, then `SCROLL.md` for Lenis, the card-expand master timeline, anchor offsets, deep links, focus recovery and responsive fallback. `SCROLL.md` supersedes conflicting pin and anchor behavior in `PROJECTS.md`. For Dither, grain, ambient opacity and layer stacking, read `ANIMATION.md`; `SCROLL.md` sets the projects opacity transition during card expansion.
For the shared scrubbed left/right scale reveals in About and Closing, read `MOTION.md`; it defines the shared recipe, section gating and responsive fallback. The checkpoint corridor supersedes the former timeline in `MOTION.md` section 5; read `CHECKPOINTS.md` for the DDA canvas, single pin, station mapping, Lenis anchors and stacked fallback.

**React lifecycle**
- Register `ScrollTrigger` once. Create animations inside `useGSAP` (or `gsap.context`) scoped to a ref so they revert on unmount.
- Call `ScrollTrigger.refresh()` after fonts load; the display type changes layout height.

**Animation**
- Animate `transform` and `opacity` only. Projects and Checkpoints are the only approved pins. Follow `SCROLL.md` for the projects card timeline and `CHECKPOINTS.md` for the corridor's pin, rendering and anchor behavior.
- Use the ease and duration tokens from `DESIGN.md`; don't invent new ones.
- Text reveals: split into words, wrap each in an `overflow: hidden` parent, animate `yPercent: 110 -> 0`. Keep the original text readable to screen readers (`aria-label` on the parent, `aria-hidden` on the pieces).
- Wrap everything in a `prefers-reduced-motion` check: set the final state and skip tweens.

**Cursor**
- Fine pointers only (`pointer: fine`). Hide the native cursor only while the custom one is active.
- Dot follows instantly, ring lags via `gsap.quickTo`. Both `mix-blend-mode: difference`, `pointer-events: none`.
- Interactive elements trigger the ring-fill state; never remove focus outlines or block text selection.
