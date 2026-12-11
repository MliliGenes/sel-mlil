# Hover, focus & cursor checklist

## Capability gating
- [ ] Hover styles wrapped in `@media (hover: hover) and (pointer: fine)` (Tailwind: `[@media(hover:hover)]:hover:` or a `can-hover` variant).
- [ ] Touch: `:active` feedback exists; no hover-only content or tooltips.

## Visual quality
- [ ] No `transition: all`. List the properties explicitly.
- [ ] Animated properties are `transform`/`opacity` (and `color`/`background-color` for small elements).
- [ ] No layout shift on hover (check padding/border/font-weight changes; use `outline`, `transform`, or pseudo-elements).
- [ ] Durations/easings come from the token set; flag one-offs.
- [ ] Hover-out uses the same family as hover-in; no snap.
- [ ] No flicker when moving across child elements (`mouseenter/leave` on the parent, `pointer-events: none` on decorative children).

## Hit areas
- [ ] Every clickable has ≥ 44×44 px target (padding or pseudo-element), measured at 390 px width too.
- [ ] Whole card/panel is clickable if it looks clickable; the hover state covers the whole target.
- [ ] Adjacent targets aren't so tight that hover states fight each other.

## Meaning & consistency
- [ ] One hover language per element type (links, nav, cards, buttons). Build a table of what you find and flag inconsistencies.
- [ ] Hover communicates the result of the click (opens, downloads, external, expands). External links are distinguishable.
- [ ] Disabled/loading states look different from hover.

## Keyboard & a11y
- [ ] Every hover effect has a `:focus-visible` equivalent.
- [ ] Focus ring visible against Dither/grain in all sections (check contrast ≥ 3:1 for the indicator).
- [ ] Animated/scrambled text keeps a stable accessible name.
- [ ] Hover-revealed content is also reachable by keyboard.

## Letter-scramble nav (GSAP)
- [ ] Settles within ≈ 600 ms; characters don't change width enough to shift layout (monospace or fixed-width container).
- [ ] Re-triggering mid-animation kills the previous tween (no stacking, no garbled end state).
- [ ] Final text always equals the real label.
- [ ] Disabled under reduced motion.

## Custom cursor
- [ ] Native cursor retained on inputs, text selection areas, and as a no-JS fallback.
- [ ] Single rAF/ticker, `transform: translate3d`, no per-mousemove layout reads or React state updates.
- [ ] Follower lerp ≈ 0.15–0.25; dot ≤ 1 frame behind.
- [ ] States: default / interactive / media / hidden. Each is triggered by a data attribute (`data-cursor="..."`), not scattered listeners.
- [ ] Hidden on touch, on window leave, and under reduced motion.
- [ ] `mix-blend-mode` (if used) stays legible on both Dither and light areas, and doesn't force expensive compositing on the whole page.
- [ ] Cursor never covers the thing it's pointing at in a way that hides text.

## Text-ring widgets (CircularText)
- [ ] Rotation is slow by default; hover speeds up, never stops abruptly.
- [ ] `aria-hidden` if purely decorative; otherwise has a readable alternative.
- [ ] Doesn't block pointer events for content beneath it.

## Fail signals (S1)
Hover shifts the element the pointer is on · interactive element unreachable by keyboard · `cursor: none` with the custom cursor failing to render.
