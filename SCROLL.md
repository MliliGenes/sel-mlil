# SCROLL.md: smooth scrolling + project card expand

Decisions from the grilling session. This file supersedes conflicting lines in `PROJECTS.md` and `ANIMATION.md` (listed in section 4).

## 1. Smooth scrolling (Lenis)
- Package: `lenis`, pinned to an exact version. Check its current docs for the API; the values below are intent.
- One instance at the app root, driven by GSAP's ticker so ScrollTrigger and Lenis share a clock. It is created only in pinned mode (`(min-width: 768px) and (pointer: fine)` and no reduced motion); narrow, touch and reduced-motion modes keep native scrolling:
  - `new Lenis({ autoRaf: false, lerp: 0.1, smoothWheel: true, syncTouch: false })`
  - `lenis.on('scroll', ScrollTrigger.update)`
  - `gsap.ticker.add((t) => lenis.raf(t * 1000))` and `gsap.ticker.lagSmoothing(0)`
- Do not instantiate Lenis on narrow screens, touch pointers or with `prefers-reduced-motion`; all use native scrolling.
- Tune by feel: start `lerp` at 0.1 (lower is floatier). Never add `ScrollTrigger.normalizeScroll`.
- **Directional snapping:** the pinned project stack follows scroll position continuously through Lenis, then settles on the card start, expanded state or nearest project-arrival label after wheel/trackpad input pauses. Use directional `ScrollTrigger` snapping; do not add Lenis snap behavior. Stacked touch/reduced-motion layouts remain native and unsnapped.
- **Anchors:** replace ScrollToPlugin calls with `lenis.scrollTo(offsetPx, { duration: ~1, easing: expo-out style })`. Offsets are still computed from the ScrollTrigger positions. Hash `replaceState`, deep links and the "Skip projects" link keep working through the same function.
- **Focus into an off-screen panel:** `lenis.scrollTo` with a short duration (about 0.4s).
- **Overlays (easter-egg overlay, any future modal):** call `lenis.stop()` on open and `lenis.start()` on close, instead of toggling `body` overflow. Inner scrollable regions get `data-lenis-prevent`.
- Keyboard scrolling (arrows, space, page keys) and find-in-page must still work. Verify.
- Re-check the velocity-driven marquee; Lenis smooths velocity, so its multiplier may need retuning.
- Call `ScrollTrigger.refresh()` after fonts load, as before.

## 2. Project card expand (desktop only)
**Behavior:** when the projects section pins, panel 01 is shown as a card, a true miniature of itself (same content, uniform `transform: scale()`, no clip-path, no separate card design), centered and floating alone on the Dither background. As you scroll it scales to full size. When it is full size, each following full-screen panel slides in from the right over the previous panel and remains stacked above it. Scrolling back reverses each overlap.

**One master timeline, one pin:**
- `gsap.timeline` with a single ScrollTrigger (`pin: true`, `scrub: 0.7`, directional label snap with inertia disabled, `invalidateOnRefresh: true`), `end` computed from one expand distance (about 1 viewport height of scroll) plus one viewport step per following panel. Cache viewport measurements on refresh; Lenis remains the only scroll clock and the snap settles to the timeline's card/expanded/project-arrival labels.
- Phase A, expand: panel 01 `scale` from `--card-scale` (about 0.52) to 1, `transform-origin: center`, eased (`power2.inOut`).
- Phase B, overlap: panels 02…N translate from `xPercent: 100` to `0` one viewport step at a time, sliding over the previous panel. The incoming panel is the top layer; reverse scroll moves it back right and reveals the previous panel.
- Label the end of phase A (for example `expanded`). Anchor offsets for `#slug` of panel 01 point to that label, so a link to the first project lands fully expanded, never at card size.

**Card state details**
- Nothing else is on screen around the card: no label, count or scroll cue.
- Card edge: 1px hairline in `--ln`, fading out as it nears full size.
- Panel background: opaque `--bg` while a card, fading to transparent by the end of phase A so the fixed Dither layer shows through as in the other panels.
- Inert while small: links in panel 01 have `pointer-events: none` until scale is at least 0.98.
- The progress strip and "Skip projects" link are hidden during the card phase and fade in over the last 10% of phase A. The skip link must become visible when it receives keyboard focus.
- Dither layer opacity (`ANIMATION.md`) is scrubbed with the same timeline: about 0.7 while a card, easing down to 0.12 by the end of phase A, then constant through the horizontal travel.

**Exit:** none. After the last panel the section unpins and scrolls away normally (no shrink-back). Revisit only if it feels abrupt.

**Responsive and reduced motion:** the expand exists only where the pinned horizontal mode exists (`(min-width: 768px) and (pointer: fine)` and no reduced motion, via `gsap.matchMedia`). Everywhere else the plain stacked panels render at full size, with no card state and no Lenis.

## 3. Acceptance
- The card is a pixel-faithful miniature of panel 01 and grows with no content swap, jump or text reflow.
- No visible jump when the pin starts, between phases A and B, or when it ends.
- `/#webserv` (first project) and every other anchor land at the right panel, panel 01 fully expanded.
- Wheel and trackpad input settles at the expanded state or a complete project panel; keyboard scrolling and direct anchors still land on exact labels.
- Wheel scrolling feels smooth but not laggy; keyboard scrolling and find-in-page still work.
- Opening the easter-egg overlay stops page scroll; closing it resumes.
- Touch and reduced-motion users get native scroll and stacked panels, with no Lenis.
- Resize mid-scroll recomputes correctly.
- Grain still covers the card and everything else.

## 4. Supersedes
- `PROJECTS.md`: remove any ScrollToPlugin references (section 2); section 1 now follows the master timeline and continuous Lenis scrolling above.
- `ANIMATION.md`: the Projects row of the section-opacity table becomes "0.7 while a card, easing to 0.12 by the end of the expand, then 0.12".
- `DESIGN.md`: Scroll patterns item 4 gains "starts as a card that scales up into panel 01"; the motion rules gain "smooth scrolling via Lenis on fine pointers without reduced motion".

## 5. Out of scope
Exit shrink-back, per-project card states, click-to-expand views, touch versions of the expand.
