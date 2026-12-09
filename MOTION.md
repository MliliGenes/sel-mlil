# MOTION.md: side reveals (scale + left/right entry)

Extends the projects section's scroll-driven scale into About and Closing. The full-screen card expand stays unique to projects (`SCROLL.md`); everything here uses small amplitudes so that moment stays special. Checkpoints follow the shared reveal recipe here, with timing in `GALLERY.md` and other stage behavior in `CHECKPOINTS.md`.

## 1. The shared recipe
One helper (hook or function, e.g. `useSideReveal`) used by every section below. Never write per-section one-off tweens.

| Token | Value |
|---|---|
| `--enter-scale` | 0.88 |
| `--enter-x` | 10vw (negative = from the left, positive = from the right) |
| `--enter-opacity` | 0 |
| `--exit-scale` | 0.94 |
| `--exit-opacity` | 0.5 |

Behavior (all scrubbed with ScrollTrigger, `scrub: 1`, **no pin**):
- **Enter:** scale, x and opacity go from the enter values to scale 1, x 0, opacity 1. Starts when the element's top hits about 90% of the viewport, finishes when it reaches about 45%. Ease `power2.out`.
- **Hold:** exactly scale 1, x 0 near the center. Copy must be readable here.
- **Exit (short elements only):** scale to `--exit-scale`, opacity to `--exit-opacity`, from when its bottom reaches about 35% of the viewport until it leaves the top. Ease `power2.in`. Skip the exit for any element taller than about 60% of the viewport.
- **Direction:** each element has one side. Siblings alternate left/right; an element never enters from both sides.
- **Transform origin:** `left center` for elements entering from the left, `right center` for the right, so scaling doesn't make them drift sideways.
- Fully reversible: scrolling up plays it backwards.
- Only `transform` and `opacity`. Wrap each affected section in `overflow-x: clip` so the offsets never create a horizontal scrollbar.

## 2. Gating
All effects here exist only under the same `gsap.matchMedia` condition as the card expand: `(min-width: 768px) and (pointer: fine)` and no `prefers-reduced-motion`. Everywhere else, render the final state (opacity 1, no transform, single-column layout).

## 3. About
- **Statement:** scales from `--enter-scale` to 1 as the section enters, `transform-origin: left center`, no x offset. The existing word-by-word opacity scrub stays unchanged. No exit.
- **Bio columns:** the left column enters from the left, the right column from the right (each with the recipe above), converging into their normal positions. Keep paragraphs hidden in their enter state until the reveal starts, then stagger them by about 0.08. No exit (long copy).
- Check that nothing overlaps the statement during the enter; if it does, shorten `--enter-x` for this section.

## 4. Marquee (small extra)
Add a second row running the opposite direction, same words in reverse order, same outlined style, same scroll-velocity coupling. The existing pause control pauses both rows. Static under reduced motion. Drop this if it looks busy.

## 5. Checkpoints
Superseded by `CHECKPOINTS.md` and `GALLERY.md`: the two-sided timeline is replaced by a pinned gallery hall. Checkpoints retain the shared side-reveal recipe for their active DOM zones; `GALLERY.md` controls zone timing, and `CHECKPOINTS.md` controls the remaining stage behavior and responsive fallback.

## 6. Closing
- The heading becomes two lines, "LET'S BUILD" and "SOMETHING.": the first enters from the left, the second from the right, both scaling up with the recipe. No exit (last section). This replaces the word-by-word scrub on this heading; don't stack both.
- Links row: fade and rise 24px after the heading completes.
- If the footer badge (CircularText) exists, scale it from 0.6 to 1 with a short `back.out` once the heading has finished. If it doesn't exist yet, skip.

## 7. Implementation notes
- Use ScrollTrigger positions with function-based values and `invalidateOnRefresh: true`; call `ScrollTrigger.refresh()` after fonts load.
- For `data-side-hide-until-enter`, apply the initial transform and opacity to the animated targets (not just their reveal root); restore that state on refresh only while the trigger is still before its start.
- Lenis drives the scroll, so scrubs follow it automatically; verify there is no extra lag on direction changes.
- `will-change: transform` only on elements currently animating, not site-wide.
- Only projects and checkpoints may pin; checkpoints follow `CHECKPOINTS.md`.

## 8. Acceptance
- No horizontal scrollbar at 360, 1280, 1440 and 1920 wide, at any scroll position.
- Text is readable while "held" in every section; nothing overlaps text during the enter.
- Everything reverses cleanly when scrolling up, with no jump or layout shift.
- Reduced motion and touch show final states with no transforms.
- The projects card expand still reads as the biggest moment on the page; the corridor stays quiet and secondary.

## 9. Supersedes
- `DESIGN.md`, Scroll patterns: add "Side reveals: scrubbed scale plus left/right entry with the shared recipe (`MOTION.md`)". The closing heading no longer uses the word-by-word scrub.
- Out of scope: shrink-back exit for projects, side reveals in the hero or projects, anything pinned.
