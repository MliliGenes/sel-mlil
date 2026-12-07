---
name: gsap-motion
description: Use when adding or editing scroll-triggered animation, text reveals, the velocity marquee, row hover motion, the progress bar, or the custom cursor in the portfolio.
---

Patterns and values live in `DESIGN.md` (Motion, Scroll patterns, Custom cursor). Implementation rules:

**React lifecycle**
- Register `ScrollTrigger` once. Create animations inside `useGSAP` (or `gsap.context`) scoped to a ref so they revert on unmount.
- Call `ScrollTrigger.refresh()` after fonts load; the display type changes layout height.

**Animation**
- Animate `transform` and `opacity` only. No pinning unless a ticket asks for it.
- Use the ease and duration tokens from `DESIGN.md`; don't invent new ones.
- Text reveals: split into words, wrap each in an `overflow: hidden` parent, animate `yPercent: 110 -> 0`. Keep the original text readable to screen readers (`aria-label` on the parent, `aria-hidden` on the pieces).
- Wrap everything in a `prefers-reduced-motion` check: set the final state and skip tweens.

**Cursor**
- Fine pointers only (`pointer: fine`). Hide the native cursor only while the custom one is active.
- Dot follows instantly, ring lags via `gsap.quickTo`. Both `mix-blend-mode: difference`, `pointer-events: none`.
- Interactive elements trigger the ring-fill state; never remove focus outlines or block text selection.
