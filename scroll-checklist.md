# Scroll checklist

Use as the standard when the project has no `UX.md`. Each item is pass/fail with evidence.

## Smooth scrolling
- [ ] Smoothing is a lerp over native scroll (Lenis-style), not `overflow: hidden` + transform scrolling.
- [ ] lerp ≈ 0.08–0.12 (or duration ≈ 1–1.2 s). Report the actual value.
- [ ] Wheel, touch, keyboard, scrollbar drag, find-in-page all work.
- [ ] Integrated with GSAP: `lenis.on('scroll', ScrollTrigger.update)` and `gsap.ticker.add((t) => lenis.raf(t * 1000))` with `gsap.ticker.lagSmoothing(0)`. One rAF driver, not two.
- [ ] Smoothing disabled or reduced under `prefers-reduced-motion`.
- [ ] Nested scroll areas (modals, terminals like `/cli`) opt out (`data-lenis-prevent` or equivalent).

## ScrollTrigger hygiene
- [ ] `scrub` is a number (0.5–1) for big movements; `true` only for small, tightly-coupled ones.
- [ ] `invalidateOnRefresh: true` where start/end depend on measured sizes.
- [ ] `ScrollTrigger.refresh()` is called after fonts (`document.fonts.ready`), images, and canvas sizing.
- [ ] Triggers are created inside `gsap.context()` / `useGSAP` and reverted on unmount (no duplicates after route changes or HMR).
- [ ] `anticipatePin` set on pinned sections to avoid the jump on pin.
- [ ] `markers` are off in production.
- [ ] `matchMedia` splits desktop-only pin/expand from touch/reduced-motion.

## Pinned and horizontal sections
- [ ] Scroll distance matches content: roughly one viewport of scroll per distinct beat. List each pinned section with its `end` value and number of beats.
- [ ] Progress is visible (index "02 / 07", bar, or marker rail).
- [ ] Anchors/markers jump to panel positions accurately (including after refresh).
- [ ] Entering and exiting transitions are intentional (symmetrical or consciously not).
- [ ] The section after a pin begins without a visible gap or jump.
- [ ] Free scroll (no snapping) feels deliberate: there's a gentle rest or marker cue so users don't stop between panels with half-visible content.
- [ ] Keyboard focus inside panels scrolls the right panel into view.

## Scroll-driven effects (scale-up, side entries)
- [ ] Transform/opacity only.
- [ ] Start/end positions leave readable "rest" time at full size; the element isn't mid-transition when the user would be reading it.
- [ ] Left/right entry directions are consistent in meaning across sections (e.g. left = past/before, right = next).
- [ ] No horizontal page scrollbar appears from off-screen elements (`overflow-x: clip` on the wrapper, not body hacks that break sticky).

## Anchors, history, restore
- [ ] Nav links scroll with the same easing as native smoothing, offset for any fixed header.
- [ ] `#hash` on load scrolls to the target after triggers are ready.
- [ ] `history.scrollRestoration` handled; reload doesn't land mid-pin in a broken state.
- [ ] "Back to top" exists in long sections or footer.

## WebGL & scroll
- [ ] Canvas is fixed/sticky and doesn't resize on mobile URL-bar changes (use `svh/lvh` carefully).
- [ ] Render loop pauses offscreen / when tab hidden.
- [ ] Scroll progress feeds the scene via a single shared value (ref/store), not React state per frame.
- [ ] Gallery hall / raycast corridor: pacing ≈ 100vh per station, camera turn time ≤ 40% of the station, hold ≥ 40%.
- [ ] Start gesture is obvious, keyboard-operable, and there's a skip path past the hall.

## Fail signals (S1)
Scroll hijack with no way out · content only reachable through animation · focus on an invisible element · layout jump > 0.1 CLS · frames > 50 ms during scroll.
