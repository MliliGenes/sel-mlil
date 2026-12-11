# UX Audit — Saad El Mlili portfolio — 2026-12-11

**Scope:** `src/`, `package.json`, `UX.md`, `DESIGN.md`, `SCROLL.md`, `MOTION.md`, `CHECKPOINTS.md`, `GALLERY.md`, and the deployed page at `https://sel-mlil.vercel.app/`; hero/nav, About, Projects, Checkpoints, Closing, global cursor/hover/motion, fallbacks, and `/cli`.  
**Method:** static grep-equivalent scans plus full reads of flagged files; runtime pass with system Chrome 156 over CDP (no Playwright), at 1440×900, 1024×768, 390×844, and reduced motion. The runtime pass used a steady 120px wheel step and inspected all 57 desktop interactive targets for hover layout shift and focus styling.

**Summary:** The implementation has a solid motion architecture: Lenis shares GSAP's ticker, pins are measured and refreshed, reduced-motion/touch fallbacks exist, and WebGL resources are explicitly paused or disposed. The highest-impact issue is a missing wide `pointer:none` fallback that leaves the Projects rail clipped and keyboard focus off-screen; local anchors, hit areas, cursor gating, and the checkpoint access path also need tightening. The deployed scroll pass had excellent CLS, but desktop frame gaps were poor in this headless SwiftShader environment, so hardware verification is still needed before calling the visual effects performance-safe.

### Runtime observations

These are directional measurements from headless Chrome 156 with software WebGL (`--enable-unsafe-swiftshader`), not a physical-device benchmark:

The wide desktop contexts reported neither `pointer:fine` nor `pointer:coarse`, so those runs exercised the fallback path rather than the intended fine-pointer pinned mode.

| Viewport | p95 frame gap | Max frame gap | Long-task observations | CLS |
|---|---:|---:|---|---:|
| 1440×900 | 50.0 ms | 66.8 ms | 50–126 ms entries | 0.00033 |
| 1024×768 | 33.4 ms | 50.1 ms | 113 ms entry | 0.00089 |
| 390×844 touch | 16.7 ms | 33.3 ms | 92 ms entry | 0 |
| 1440×900 reduced | 16.7 ms | 33.4 ms | 51–121 ms entries | 0.00033 |

## Quick wins (XS/S, do first)

1. **F1 — Add the `pointer:none` Projects fallback** — one media-query value fixes the only observed unreachable desktop layout.
2. **F3 — Disable the custom cursor under reduced motion** — add the missing guard in one line.
3. **F10 — Make “Skip checkpoints” discoverable** — remove the default hidden state; retain the stronger focus state.
4. **F4 — Raise primary hit areas to 44px** — one shared CSS rule for nav, markers, and action links.
5. **F2 — Route the About anchor through Lenis** — make nav and badge scrolling feel consistent.
6. **F11 — Smooth the Projects scrub** — change one large-motion `scrub` value after resolving the spec conflict.
7. **F13 — Kill project-art timelines on unmount** — retain the timeline and clean it up in the existing effect.

## Findings

### F1 · Wide pointer-none users get a clipped, unreachable Projects rail  `S1` `A11y/Fallback` `S`

**Where:** `src/components/Projects.tsx:84-97`, `src/index.css:150-152`, `src/index.css:281-290`

**What the user experiences:** On a wide device that reports neither a fine nor coarse pointer, panel 01 renders but the remaining project panels sit horizontally outside the clipped section. Keyboard focus can land on those off-screen links, so the user cannot reliably discover or operate the rest of Projects.

**Why (root cause):** The JS `matchMedia` has `pin` and `stacked` branches, but `stacked` omits `(pointer: none)`. The CSS stacked fallback omits it too. In the Chrome 156 runtime pass at 1440×900, `pointer:fine=false` and `pointer:coarse=false`; panel 02 measured `x:1440`, and subsequent tab stops measured at `x:1904`, `3376`, and beyond the 1440px viewport.

**Fix:**

```ts
// before
stacked: '(max-width: 767px), (pointer: coarse), (prefers-reduced-motion: reduce)'

// after
stacked: '(max-width: 767px), (pointer: coarse), (pointer: none), (prefers-reduced-motion: reduce)'
```

```css
/* mirror the same condition in index.css */
@media (max-width: 767px), (pointer: coarse), (pointer: none), (prefers-reduced-motion: reduce) {
  /* existing stacked Projects rules */
}
```

**Trade-off / risk:** Pointer-none desktop users get the longer stacked presentation instead of the pinned interaction, which is the safe fallback. Fine-pointer and touch behavior do not change.

**Verify:** Emulate 1440×900 with `pointer:none`/`hover:none`; confirm every project is vertically reachable, no rail child has `left > innerWidth`, and tabbing through project links keeps focus inside the viewport.

### F2 · Local anchors do not share the smooth-scroll behavior  `S2` `Scroll` `S`

**Where:** `src/components/Hero.tsx:8-10`, `src/components/SmoothScroll.tsx:10-16`, `src/components/CircularBadge.tsx:20-25`, `src/components/Projects.tsx:49-66`

**What the user experiences:** The circular About badge eases to `#about`, while the hero’s plain About link uses native fragment navigation. Project and Checkpoint anchors have separate document-level special cases, so the same kind of local link has different timing and hash behavior depending on where it appears.

**Why (root cause):** The hero links have no click handler, and the Projects handler only handles project slugs, `#projects`, and `#checkpoints`; there is no shared local-anchor helper for `#about`/`#top`. In the native-pointer browser path, the About click moved from `scrollY:0` to `606` immediately and remained there at 100ms and 600ms.

**Fix:** Centralize local-anchor handling and use it from the hero nav, while leaving the Projects/Checkpoints handlers to own their panel-specific offsets:

```tsx
// before
<a href="#about">About</a>

// after (using the shared helper)
<a href="#about" onClick={event => scrollLocalAnchor(event, 'about')}>About</a>
```

```ts
function scrollLocalAnchor(event: MouseEvent<HTMLAnchorElement>, id: string) {
  const target = document.getElementById(id);
  if (!lenis || !target) return; // native fallback stays native
  event.preventDefault();
  window.history.replaceState(null, '', `#${id}`);
  lenis.scrollTo(target, { duration: 0.8, easing: value => 1 - Math.pow(2, -10 * value), force: true });
}
```

**Trade-off / risk:** Adds a short eased travel to nav clicks on fine-pointer desktop; touch/reduced-motion users retain native scrolling. Do not let the shared helper override the Projects/Checkpoint offset handlers.

**Verify:** Click About, Projects, each project marker, Checkpoints, and both circular badges on a fine-pointer desktop; compare the final target and hash, then repeat with Lenis disabled.

### F3 · Reduced motion still enables the custom cursor  `S2` `Cursor` `XS`

**Where:** `src/components/Cursor.tsx:9-19`, `src/components/Cursor.tsx:36-49`, `src/index.css:265-268`

**What the user experiences:** A fine-pointer user who requests reduced motion can still get the cursor dot/ring and the global native-cursor suppression. The ring lag is removed, but the cursor layer still follows pointer events and adds a moving state.

**Why (root cause):** The GSAP media callback gates only on `conditions.fine`; `conditions.reduced` is used to null out the ring tweens but does not stop the callback. Once a pointer moves, `.custom-cursor-active` hides the native cursor globally.

**Fix:** Make reduced motion part of the activation guard:

```ts
// before
if (!conditions?.fine) return;
const reduced = conditions.reduced;

// after
if (!conditions?.fine || conditions.reduced) return;
const reduced = false;
```

**Trade-off / risk:** Reduced-motion users lose the decorative cursor state, as required by `UX.md`; fine-pointer users without reduced motion are unchanged.

**Verify:** On a real fine-pointer desktop with `prefers-reduced-motion: reduce`, move over text and links; the native cursor must remain visible, `.cursor` must not become active, and no cursor transforms should be written.

### F4 · Most primary controls are smaller than the 44px hit-area minimum  `S2` `A11y/Fallback` `S`

**Where:** `src/index.css:95`, `src/index.css:103`, `src/index.css:171`, `src/index.css:191`, `src/index.css:225-230`, `src/index.css:253`

**What the user experiences:** Small mono labels and project markers are easy to miss or hit inaccurately, especially on a trackpad or touch device. At 1440×900, 55 of 57 queried `a`, `button`, and role-button targets had at least one dimension below 44px: hero nav links were 34.1px high, project markers were 23.8×26.1px, and Checkpoint actions were 24.5px high.

**Why (root cause):** The design uses only `0.5rem` or `0.25rem` vertical padding on label links, and several repository/marker links have no padding at all. `UX.md:45` requires 44×44px even when the visible glyph is smaller.

**Fix:** Apply a shared hit-area rule to the primary controls without changing their visual type:

```css
.hero-nav a,
.project-panel-top a,
.project-links a,
.project-markers a,
.checkpoint-markers a,
.checkpoint-link,
.checkpoint-next,
.closing-links a {
  min-block-size: 44px;
  display: inline-flex;
  align-items: center;
}
```

**Trade-off / risk:** The progress strips and compact project headers become slightly taller; preserve the visual scale with alignment rather than negative margins. Inline credit links need a separate decision if the strict 44px rule is applied to paragraph links too.

**Verify:** Measure `getBoundingClientRect()` for every clickable target at 390, 1024, and 1440px; every primary control should be at least 44px in both dimensions, with no overlap or layout shift.

### F5 · Hover behavior is not consistently gated to hover-capable pointers  `S2` `Hover` `S`

**Where:** `src/index.css:98`, `src/index.css:128`, `src/index.css:248`, `src/components/widgets/CircularText.tsx:63-67`, `src/components/widgets/CircularText.tsx:86-89`

**What the user experiences:** Touch or stylus users can receive hover color states, and entering a circular badge can speed its rotation even though there is no reliable hover-out interaction. Keyboard focus gets an outline, but the closing-section hover color has no matching `:focus-visible` color rule.

**Why (root cause):** The CSS hover selectors live outside `@media (hover: hover) and (pointer: fine)`, and `CircularText` sets `hovering` on every pointer-enter event without checking `pointerType`.

**Fix:** Gate CSS hover and pointer-driven speed-up, while explicitly pairing the closing color with focus:

```css
@media (hover: hover) and (pointer: fine) {
  a:hover, button:hover { color: var(--fg); }
  .circular-badge:hover { color: var(--fg); }
  .closing a:hover, .closing button:hover, .closing .circular-badge:hover,
  .closing a:focus-visible, .closing button:focus-visible, .closing .circular-badge:focus-visible {
    color: var(--on-inverse);
  }
}
```

```tsx
const onPointerEnter = (event: React.PointerEvent<HTMLDivElement>) => {
  if (event.pointerType === 'mouse') setHovering(true);
};
```

**Trade-off / risk:** Touch loses the decorative speed-up but keeps the link and the existing `:active`/focus behavior. The badge still responds to keyboard focus through `onFocus`.

**Verify:** Use a touch-emulated viewport and a stylus-capable device; hover must not remain active after contact. Tab to every badge and confirm the focus color matches the pointer affordance.

### F6 · High-frequency pointer handlers synchronously read layout  `S2` `Performance` `M`

**Where:** `src/hooks/usePortfolioMotion.ts:98-117`, `src/components/Dither.tsx:663-680`, `src/components/CheckpointHall.tsx:316-324`

**What the user experiences:** Moving the pointer across the hero, Dither background, or hall can compete with scroll and rendering for the main thread. The pointer handlers call `getBoundingClientRect()` for animated/fixed elements on every event rather than using a cached geometry snapshot.

**Why (root cause):** Hero letter response reads one line rect per group at `pointermove`; Dither reads its container rect on every window pointer event; the hall reads the stage rect and wakes GSAP on every window pointer event. This violates `UX.md:83` and creates forced-layout risk during high-frequency input.

**Fix:** Cache stable geometry on resize/refresh and let pointer events only store coordinates. For the fixed Dither layer, the minimal shape is:

```ts
// before
const rect = container.getBoundingClientRect();
pointer.x = event.clientX - rect.left;
pointer.y = event.clientY - rect.top;

// after: `bounds` is updated by ResizeObserver, not pointermove
pointer.x = event.clientX - bounds.left;
pointer.y = event.clientY - bounds.top;
```

For the hero/hall, coalesce pointer coordinates into one GSAP-ticker/rAF update and refresh their cached rects after ScrollTrigger refresh or resize.

**Trade-off / risk:** Geometry can be one frame stale during a resize or scroll; refresh the cache at those boundaries rather than on every pointer event.

**Verify:** Record a Performance trace while moving across each surface; pointer handlers should contain no layout reads, and input processing should remain under 100ms while scrolling.

### F7 · The hall keeps a global pointer listener after its renderer leaves view  `S2` `Performance` `S`

**Where:** `src/components/CheckpointHall.tsx:263-282`, `src/components/CheckpointHall.tsx:301-324`

**What the user experiences:** After leaving the Checkpoints stage, the Three.js scene is disposed, but moving the pointer anywhere on the page still reads the stage rect, marks the hall dirty, and wakes the GSAP ticker. This is invisible work that can make later sections less responsive.

**Why (root cause):** `IntersectionObserver` correctly calls `stopScene()` when `visible` becomes false, but the window-level `pointermove` listener is installed for the lifetime of the mounted lazy component and does not check `visible` or `sceneCleanup`.

**Fix:** Bail out before any layout read or ticker wake, then use the cached stage rect while active:

```ts
const pointer = (event: PointerEvent) => {
  if (!visible || !sceneCleanup) return;
  const rect = stageRect; // refreshed by ResizeObserver/resize
  targetMouseYaw = Math.max(-1, Math.min(1,
    (event.clientX - rect.left - rect.width / 2) / Math.max(1, rect.width / 2),
  )) * Math.PI / 45;
  dirty = true;
  gsap.ticker.wake();
};
```

**Trade-off / risk:** Mouse yaw no longer prewarms while the hall is offscreen; that is desirable because the renderer is also disposed there.

**Verify:** Scroll past the hall, move the pointer for several seconds, and confirm no hall ticker work or stage layout reads occur until the stage is visible again.

### F8 · Inactive Checkpoint zones remain keyboard-focusable  `S2` `A11y/Fallback` `M`

**Where:** `src/components/Experience.tsx:135-143`, `src/components/Experience.tsx:203-249`, `src/components/Experience.tsx:38-42`

**What the user experiences:** On the pinned gallery, Tab can enter an invisible station’s “OPEN LINK” or “NEXT” anchor. The station is visually absent and has `pointer-events:none`, but keyboard focus is not blocked by pointer-events, so the focus ring can appear off the active Z-pattern.

**Why (root cause):** `hideStation()` and `syncStations()` toggle opacity, transforms, and pointer events only. The anchors remain normal tab stops throughout the station’s hidden/exit phases.

**Fix:** Toggle `inert` alongside the visual interactivity state:

```ts
const setZoneState = (zone: HTMLElement, clickable: boolean) => {
  zone.inert = !clickable;
  gsap.set(zone, { pointerEvents: clickable ? 'auto' : 'none' });
};

// in hideStation: setZoneState(zone, false)
// in syncStations: setZoneState(zone, clickable)
```

Restore `zone.inert = false` in the media cleanup. Keep the HUD markers and the active station’s controls as the keyboard route through the gallery.

**Trade-off / risk:** Hidden station controls are no longer discoverable by sequential Tab, so the marker/Next navigation must remain operable and clearly labeled.

**Verify:** With the gallery pinned, tab repeatedly through the page; focus must only land on the active station’s visible controls or the visible HUD/skip controls.

### F9 · The Three.js gallery has no explicit start gesture  `S2` `A11y/Fallback` `M`

**Where:** `src/components/Experience.tsx:80-87`, `src/components/Experience.tsx:301-307`, `src/components/CheckpointHall.tsx:284-303`

**What the user experiences:** Scrolling near Checkpoints automatically requests the hall and creates a WebGL renderer as soon as the stage intersects. There is no “Enter gallery” choice for users who do not want the 3D view, despite `UX.md:76` requiring an explicit start gesture for interactive 3D.

**Why (root cause):** The IntersectionObserver directly calls `setHallRequested(true)`, and `CheckpointHall` starts its scene when visible and Dither is paused. The DOM cards remain available, but the WebGL mode is not opt-in.

**Fix:** Keep the stacked DOM content visible, but gate only the hall chunk/context behind a real button:

```tsx
{!hallStarted && (
  <button type="button" className="label checkpoint-start" onClick={() => setHallStarted(true)}>
    ENTER GALLERY
  </button>
)}
{hallStarted && hallRequested && <CheckpointHall {...hallProps} />}
```

Make the approach observer request the chunk only when `hallStarted` is true, and keep `Skip checkpoints` available without starting WebGL.

**Trade-off / risk:** Adds one intentional click on fine desktop and makes the 3D moment less automatic; it reduces surprise, context cost, and motion exposure while preserving the existing visual identity.

**Verify:** Entering Checkpoints without clicking must keep the DOM station list usable and create no Three.js context; clicking Enter must create the hall only after Dither pauses; Skip must work without entering.

### F10 · “Skip checkpoints” is invisible until keyboard focus  `S2` `A11y/Fallback` `XS`

**Where:** `src/components/Experience.tsx:301-315`, `src/index.css:201-203`

**What the user experiences:** Sighted mouse and touch users get no discoverable bypass around the long pinned gallery. The skip link is translated out and fully transparent until it receives focus.

**Why (root cause):** The CSS default is `opacity:0; transform:translateY(-150%)`; only `:focus-visible` restores it. That satisfies keyboard discovery but not the spec’s “visible skip path” requirement.

**Fix:** Keep it visibly available and reserve the focus rule for emphasis:

```css
/* before */
.skip-checkpoints { opacity: 0; transform: translateY(-150%); }

/* after */
.skip-checkpoints { opacity: 0.85; transform: translateY(0); }
.skip-checkpoints:focus-visible { opacity: 1; transform: translateY(0); }
```

**Trade-off / risk:** Adds one small label to the otherwise quiet stage; it is much less costly than trapping a user in a 7-station pin.

**Verify:** At the first Checkpoint station, confirm the bypass is visible and clickable with a mouse/touch, remains above the canvas, and still has a stronger focus state.

### F11 · The large Projects movement uses unsmoothed `scrub:true`  `S2` `Scroll` `XS`

**Where:** `src/components/Projects.tsx:107-114`

**What the user experiences:** High-velocity wheel input can make the card expansion and horizontal rail feel directly snapped to the wheel rather than gently catching up. The effect is most noticeable at the transition between the card and the first full panel.

**Why (root cause):** The master pinned timeline uses `scrub: true`. `UX.md:32` asks for `scrub: 0.5–1` for large movements, although `SCROLL.md:25` currently prescribes `true`; this is an explicit spec conflict worth resolving by feel.

**Fix:** Start with the UX token range:

```ts
// before
scrub: true,

// after
scrub: 0.7,
```

**Trade-off / risk:** Adds up to roughly 700ms of catch-up and can feel floatier on short wheel inputs. It must not become a second Lenis-like lag; compare both directions and keyboard scrolling.

**Verify:** At 1440×900 and 1024×768, fling through the expand/travel boundary and reverse direction; confirm the card never visibly lags more than the intended scrub window and anchors still land on the same panel.

### F12 · The nav does not implement the specified letter-scramble state  `S3` `Motion` `M`

**Where:** `src/components/Hero.tsx:8-10`, `src/index.css:98`, `src/hooks/usePortfolioMotion.ts:14-34`

**What the user experiences:** Hero nav items are plain text links with only a global color hover; they do not get the bounded GSAP letter-scramble described by `UX.md:64` and the audit brief.

**Why (root cause):** The nav renders literal text and `usePortfolioMotion` creates hero drift/statement triggers but no `.hero-nav` interaction. There is no scramble selector or helper in `src/`.

**Fix:** Add a small local helper inside the existing fine/no-preference media scope, keeping the final accessible name stable:

```tsx
<a href="#about" aria-label="About" data-scramble="About">
  <span aria-hidden="true">About</span>
</a>
```

```ts
// On pointerenter/focus, run a 600ms local rAF/GSAP helper that replaces only
// the aria-hidden span with random label glyphs, then restores the exact label.
// Do not animate the aria-label and do not attach it under reduced motion.
```

**Trade-off / risk:** Adds a deliberate interaction to a minimal nav and a small amount of code; keep it to ≤600ms, do not repeat continuously, and retain the plain label on touch/reduced motion.

**Verify:** Hover and focus every nav item on a fine pointer: scramble starts within one frame, settles by 600ms, holds on the final string, and screen readers always announce the stable `aria-label`.

### F13 · Project-art entrance timelines are not killed on unmount  `S3` `Performance` `S`

**Where:** `src/components/ProjectArt.tsx:10-23`, `src/lib/project-art-motion.ts:5-38`

**What the user experiences:** Usually nothing visible, but navigating across responsive/reduced-motion branches or unmounting a lazy art component mid-entrance can leave a GSAP timeline holding detached SVG nodes and continuing to tick.

**Why (root cause):** `createArtTimeline(node).play()` returns a timeline that is discarded. The effect cleanup disconnects only the IntersectionObserver.

**Fix:** Retain and kill the timeline in the existing cleanup:

```ts
let timeline: ReturnType<typeof createArtTimeline> | undefined;
const observer = new IntersectionObserver(entries => {
  if (played || !entries.some(entry => entry.isIntersecting)) return;
  played = true;
  timeline = createArtTimeline(node).play();
  observer.disconnect();
}, { threshold: 0.2 });

return () => { observer.disconnect(); timeline?.kill(); };
```

**Trade-off / risk:** If an art component is remounted, its entrance starts cleanly instead of retaining a detached animation; no visual change during normal viewing.

**Verify:** Start an art entrance, resize across the responsive breakpoint or unmount the component in DevTools, and confirm no GSAP tweens target detached SVG nodes.

### F14 · Global custom-cursor suppression has no editable-control exception  `S3` `Cursor` `XS`

**Where:** `src/index.css:265-268`

**What the user experiences:** Any future text input, textarea, select, or contenteditable control added to the page would lose its native cursor whenever the custom cursor becomes active. That conflicts with `UX.md:52`, even though this checkout currently has no editable control.

**Why (root cause):** `html.custom-cursor-active, html.custom-cursor-active * { cursor: none !important; }` applies to every descendant; the only exception is the loader.

**Fix:** Add a native-cursor exception:

```css
html.custom-cursor-active input,
html.custom-cursor-active textarea,
html.custom-cursor-active select,
html.custom-cursor-active [contenteditable="true"] {
  cursor: auto !important;
}
```

**Trade-off / risk:** None for the current page; editable controls keep their expected native affordance.

**Verify:** Add a temporary text input in DevTools, move over it after activating the custom cursor, and confirm the native I-beam remains visible and selection is unaffected.

## What's already good

- `src/components/SmoothScroll.tsx:11-22` uses the requested `lerp:0.1`, `autoRaf:false`, GSAP ticker integration, `ScrollTrigger.update`, and native fallback gating.
- The Projects master timeline is one pin with a computed expand-plus-travel distance, `invalidateOnRefresh`, a visible progress strip/markers, and inert first-panel links during the card phase (`src/components/Projects.tsx:107-151`, `src/components/Projects.tsx:256-263`).
- The Checkpoint hall has strong lifecycle hygiene: lazy approach loading, visibility-based scene creation/disposal, DPR capped at 1.5, context-loss fallback, and dirty-only rendering (`src/components/Experience.tsx:77-87`, `src/components/CheckpointHall.tsx:301-333`, `src/components/CheckpointHall.tsx:365-401`, `src/components/CheckpointHall.tsx:663-679`).
- Touch/reduced-motion fallbacks are intentionally stacked and native, and Dither stops its RAF when hidden, paused, reduced, or offscreen (`src/components/Projects.tsx:85-97`, `src/index.css:281-303`, `src/components/Dither.tsx:498-505`, `src/components/Dither.tsx:723-745`).
- Runtime hover checks found no measurable layout shifts across 57 desktop targets and no missing focus indicator in the tested 1440×900 and 1024×768 passes. CLS stayed below 0.001 in all four runs.
- The source uses scoped GSAP contexts/matchMedia cleanup rather than leaving global ScrollTriggers behind (`src/hooks/usePortfolioMotion.ts:14-34`, `src/hooks/useSideReveal.ts:27-145`, `src/components/Marquee.tsx:14-52`).

## Not verified

- The browser pass used system Chrome 156 through CDP, not Playwright, and its wide desktop environment reported `pointer:none`; this exposed F1 but is not a fine-pointer desktop simulation. A real mouse/trackpad pass is still required for Lenis, pinned Projects, cursor feel, and anchor timing.
- Frame-time/long-task values above used software SwiftShader WebGL. Verify the performance budget on a mid-range physical laptop and phone with real GPU/WebGL.
- Focus was tested in the browser harness, but screen-reader announcements, keyboard focus during a real fine-pointer pinned Projects run, and the Checkpoint hidden-zone behavior need assistive-technology verification.
- Exact 1280×720, 1366×768, and 1920×1080 Checkpoint text fit, light-theme contrast, context-loss fallback, and live font texture sharpness were not visually inspected.
- No `/cli` route or router was found in `src/`; nested-scroll, focus, and keyboard behavior for that route are not applicable to this checkout.
- `npm test` passed all 5 tests. `npm run typecheck`, `npm run lint`, and `npm run build` could not run because `tsc` and `eslint` are not installed in the current environment.

## Suggested order of work

1. Fix F1 first, then rerun the pointer-none and keyboard pass; it is the only tested path where a whole project subset is effectively unreachable.
2. Apply F3, F4, F5, F10, and F2 as the quick interaction/accessibility pass.
3. Fix F8 and decide F9 together so the Checkpoint hall has one coherent keyboard, skip, and start model.
4. Address F6 and F7, then repeat scroll/input traces on a real GPU; use the runtime table as a regression baseline, not a final hardware score.
5. Tune F11 against the explicit `UX.md`/`SCROLL.md` scrub conflict.
6. Finish the polish pass with F12, F13, and F14.
