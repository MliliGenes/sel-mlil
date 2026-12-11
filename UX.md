# UX.md — Interaction principles for the portfolio

The source of truth for how scrolling, hovering and motion should *feel*.
Agents and humans audit against this file. If the site and this file disagree, one of them is wrong; decide which.

## 1. Feel goals

- **Confident, not busy.** Big type, few elements, every motion has a reason.
- **Immediate.** Input feedback within 100 ms. Nothing waits on an animation to be usable.
- **Predictable.** Scroll direction = content direction. Hover never moves the thing you're aiming at.
- **Keep the identity.** Type-led layout, Dither background, grain overlay, custom cursor, simplicity. Improvements refine these; they don't replace them.

## 2. Motion tokens (use these, don't invent new values)

| Token | Value | Use |
|---|---|---|
| `--dur-instant` | 120ms | hover color/opacity, cursor state |
| `--dur-fast` | 200ms | hover transforms, underline reveal |
| `--dur-base` | 400ms | element enter/exit |
| `--dur-slow` | 700ms | section-level transitions |
| `--ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | things appearing / responding |
| `--ease-in-out` | `cubic-bezier(0.65, 0, 0.35, 1)` | things moving across the screen |

GSAP equivalents: `power3.out`, `power2.inOut`. Scroll-scrubbed animations use `ease: "none"` on the tween and shape the curve with scroll distance instead.

## 3. Scroll rules

1. **Never fight the user's input.** Smooth scrolling is a lerp on top of native scroll, not a replacement for it. Wheel, trackpad, touch, keyboard (Space, PgUp/PgDn, Home/End, arrows) and scrollbar drag must all work.
2. **Smoothing in the 0.08–0.12 lerp range** (or ~1–1.2 s duration equivalent). Higher feels laggy, lower feels like no smoothing.
3. **Pinned sections need a budget.** Scroll distance per pinned section should match its content (≈100vh per distinct beat). Long dead zones with nothing changing feel broken.
4. **Always show progress inside pinned/horizontal sections** (index, bar, or counter) so the user knows how much is left and that scrolling is the way forward.
5. **Scrub smoothing:** `scrub: 0.5–1` rather than `scrub: true` for anything large, so it eases instead of snapping to the wheel.
6. **Anchors and deep links work.** Nav links, `#hash` URLs and "back to top" scroll to the right place *including* positions inside pinned sections; reload restores position sensibly.
7. **Layout is stable before triggers are measured.** `ScrollTrigger.refresh()` after fonts, images and WebGL canvas sizing settle; `invalidateOnRefresh: true` where values depend on size.
8. **Exits matter.** Entering a section with a flourish and leaving it abruptly (or vice versa) reads as unfinished. Pair them or consciously choose not to.
9. **Keyboard focus follows scroll.** Tabbing to an element inside a pinned or horizontally scrolled panel brings that panel into view; focus is never on something off-screen.
10. **No scroll-jacking for tiny gains.** If a section pins, it must be doing something a normal scroll can't.

## 4. Hover rules

1. **Gate by capability:** `@media (hover: hover) and (pointer: fine)`. Touch gets `:active` feedback, not sticky hover.
2. **Transform + opacity only** for animated hover. No animating `width`, `height`, `top`, `margin`, `box-shadow` blur on large elements.
3. **No layout shift.** Hover must not change the element's box or push neighbors.
4. **Every hover has a `:focus-visible` twin.** Keyboard users get the same affordance.
5. **Hit area ≥ 44×44 px** for anything clickable, even if the visible glyph is smaller. Hover starts on the hit area, not just the text.
6. **Hover tells you what happens on click.** Links, cards and buttons each have a distinct, consistent hover language (see §6).
7. **Hover-out is as deliberate as hover-in.** Same token family, no snap-back, and no flicker when the pointer crosses child elements (use `pointer-events` or `:hover` on the parent, not mouseenter on children).
8. **Cursor feedback is a layer, not a dependency.** Anything the cursor communicates must also be visible without it.

## 5. Custom cursor rules

- Native cursor remains on text inputs, selection, and when JS hasn't initialised. Never `cursor: none` globally without a fallback.
- Follower uses a lerp (≈0.15–0.25); the dot itself follows with ≤ 1 frame delay.
- States are few and meaningful: default, link/hover (grow), drag/scroll hint, hidden-over-media. Each transitions with `--dur-instant`/`--dur-fast`.
- Hidden on touch and when the pointer leaves the window.
- Disabled (not just slowed) under `prefers-reduced-motion`.
- Runs on `transform: translate3d`, driven by a single rAF/ticker, not per-event style writes.

## 6. Interaction vocabulary (one meaning per pattern)

| Element | Hover | Active | Focus |
|---|---|---|---|
| Inline link | underline draws in (200ms) | slight dim | same as hover + outline |
| Nav item | letter scramble (GSAP) settles ≤ 600ms, then holds | — | same as hover |
| Project panel / card | subtle scale (≤ 1.02) + cursor grows | — | outline |
| Button / CTA | fill or invert (120ms) | scale 0.98 | outline |
| Text ring / decorative | slow speed-up of rotation, never stops | — | n/a |

Anything not in this table must be added here before it ships.

## 7. Reduced motion, touch, and fallbacks

- `prefers-reduced-motion: reduce` → no scrub, no pin-expand, no cursor follower, no scramble; content appears in place with a short fade at most.
- Touch → plain stacked panels, no custom cursor, no hover-only information.
- WebGL unavailable or context lost → static fallback background; page remains fully usable.
- Interactive 3D (gallery hall) → automatic proximity loading, a visible skip path, keyboard operation, and a plain-list fallback.

## 8. Performance budget (interaction-relevant)

- Scroll stays at the display refresh rate on a mid-range laptop; no long tasks > 50 ms during scroll.
- Cap renderer DPR (≈ 1.5–2); pause WebGL/rAF loops when offscreen or tab hidden.
- `will-change` only on elements animating *right now*; remove after.
- No layout reads inside scroll/mousemove handlers (`getBoundingClientRect`, `offsetHeight`) without caching.
- CLS ≈ 0 on load; INP < 200 ms.

## 9. Accessibility baseline

- Contrast ≥ 4.5:1 for text over the Dither/grain background in every state.
- Grain overlay is `pointer-events: none` and does not reduce text contrast measurably.
- Visible `:focus-visible` on every interactive element.
- Scrambled/animated text keeps a stable accessible name (`aria-label` on the final string).
- Skip link to main content; landmarks present.
