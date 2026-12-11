# CHECKPOINTS.md: pinned checkpoint stage

The checkpoints section is a pinned first-person grayscale Three.js gallery. `GALLERY.md` specifies its hall, frames, textures and camera; this file keeps the stage behavior, DOM content, Z layout, navigation and fallback rules. It replaces the two-sided timeline from `MOTION.md` section 5.

## 1. Rules this section follows
- **Three.js draws only the hall.** The checkpoint list, HUD, anchors, gating and scroll timing remain DOM/GSAP behavior. Fine desktop exposes an `ENTER GALLERY` action; the DOM stations, HUD and skip path remain usable without activating WebGL. Dither is faded to 0 and its RAF is paused before the hall creates a context; at most one WebGL canvas renders at a time. The Dither context may remain allocated but idle.
- **Second pinned section.** Allowed: projects and checkpoints, nothing else (update `DESIGN.md`). Put at least about 40vh of normal flow between the two pins, carrying the section label, so they don't run into each other. This approach space comes before the `#checkpoints` section; the full-bleed, 100svh stage is the first element in that section and pins as its top reaches the viewport top.
- Grayscale only, colors read from tokens (`--bg`, `--fg`, `--mu`, `--ln`, `--inverse`, `--on-inverse`), correct in dark and light.
- All checkpoint content stays in the DOM as a real ordered list; the canvas is decorative (`aria-hidden`).
- Gating: same as the card expand, `(min-width: 768px) and (pointer: fine)` and no `prefers-reduced-motion`, via `gsap.matchMedia`. Everywhere else, or if WebGL is unavailable/lost: the plain stacked single-column list, no hall canvas, no pin.

## 2. Data and order
- N stations = the number of checkpoint entries in the data (do not hardcode; the v1 page showed seven).
- Order stations chronologically by start date, oldest first, because walking forward is moving through time. Ties keep data order. Report any entry whose order changed.
- Each entry keeps its existing fields (type label, date, title, organization, description, bullets, tags, link). Do not edit copy.
- The year shown on each station's wall is the entry's start year.

## 3. Hall geometry (`GALLERY.md` §2)
- Replace the former one-cell corridor and alcove map with one straight hall, about 4 units wide and 3 units high, with stations about 10 units apart and alternating frames (first left); finish with the bright terminal wall and light transition defined in `GALLERY.md`.
- Each station holds at its existing Z anchor. Preserve the exact station ordering, Z-pattern content layout, and walk/turn/hold/push-in/turn-back/end-run timing in `GALLERY.md`; the renderer must not derive a second station order or alter the scroll zones.
- The hall is decorative and `aria-hidden`; all checkpoint content remains in the real chronological ordered list.

## 4. Rendering (`GALLERY.md` §3)
- Lazy-load the hall as its own chunk after the user activates `ENTER GALLERY` and the checkpoints section approaches. Do not create its WebGL context until Dither has committed its paused state. Cap DPR at 1.5 and render only when scroll progress, mouse yaw, theme, size or texture state changes, while the stage is in view. Keep the stage background visible until the canvas has completed its first render, then fade the canvas in.
- Dither must stop its RAF while the hall renders. The two canvas contexts can coexist, but only one may render at a time. Dispose Three.js textures, materials, geometries and renderer when the hall leaves view.
- On WebGL unavailability, setup failure or `webglcontextlost`, remove the hall and switch to the plain stacked list. Keep the vignette above the hall and below the DOM; the grain overlay stays on top.
- Frame texture creation, lighting, wall finish and grayscale contrast are specified in `GALLERY.md` §3. Do not reintroduce the raycaster, ray-step/shading code or UV helpers.

## 5. Scroll mapping (superseded by `GALLERY.md` §§4–5)
The former dwell/travel mapping and 70vh station distance are superseded. Use the gallery camera phases, `--station-scroll` length, terminal-light run, zone timing and hold-centered anchors in `GALLERY.md`.

## 6. Z-pattern stations (DOM)
- Desktop pinned mode uses a 12-column grid over the canvas. Every station keeps the same four zones; only the corridor alcove varies. Keep text out of the central corridor, and do not draw diagonal/Z guide lines.
- Top-left, columns 1–7: mono `0N / 0N` index, then the stage's largest text: the uppercase display title (target `clamp(2.5rem, 4.9vw, 5.9rem)`, at most three lines; keep its text within about 86% of the zone so the central corridor stays clear).
- Top-right, columns 8–12, right-aligned: date range in display numerals (target `clamp(2rem, 4.2vw, 5rem)`), with organization and type in mono beneath.
- Bottom-left, columns 1–6: summary and all detail bullets in body type.
- Bottom-right, columns 8–12, right-aligned: skills in mono, `OPEN LINK ↗` when a link exists, and `NEXT: <next year> ↓`. The final station uses `CONTINUE ↓` to leave the section.
- DOM order follows the Z: title, dates, summary/details, then skills/link/next. Preserve all existing copy; do not clamp, truncate or rewrite any field.
- The four zones enter with the shared side-reveal recipe from `MOTION.md`: title/details from the left, dates/actions from the right. Their gallery timings are in `GALLERY.md` §5. Inactive zones remain in the DOM and reading order at opacity 0 with `pointer-events: none`.
- Stacked fallback (touch, narrow and reduced motion) follows the same DOM/Z order as one column, with all copy visible and no canvas or pin.

## 7. HUD and navigation
- No separate top-left year readout; the date range is in the top-right date zone.
- The bottom progress strip is the only rule and the Z's bottom edge. It has one year marker per station, each a real `<a href="#cp-slug">`, with the active one highlighted and a thin line filling with progress, like the projects strip.
- `NEXT` uses the existing station anchor behavior; `CONTINUE` and the visible, keyboard-operable `Skip checkpoints` link use Lenis to leave for Closing.
- `Skip checkpoints` stays visibly available in the top-right corner for sighted mouse and touch users, and becomes fully opaque on keyboard focus.
- In the terminal-light run, fade a full-stage `--inverse` wash to solid white. Keep the pinned section's underlying surface white as it releases, remove any extra departure spacer, and continue directly into a white Closing surface with `--on-inverse` text. Reverse scrolling unwinds the wash with the gallery.
- Optional, low priority: a tiny Cub3D-style top-down minimap in a corner (hairlines, one dot for the camera and a view cone). Skip it if it adds clutter.
- Anchors: explicit `#cp-<slug>` activation scrolls (through `lenis.scrollTo`) to the middle of that station's gallery hold and updates the hash with `replaceState`; direct checkpoint hashes work as deep links after assets and pin geometry are ready. Ordinary scrolling and off-stage refreshes never rewrite the URL. Focus entering an off-screen station scrolls to its hold first (same approach as projects). A visible "Skip checkpoints" link jumps past the pinned section and sets `#closing`.

## 8. Acceptance
- Movement is smooth in both directions; scrolling back walks backward.
- No jump when the pin starts or ends; the terminal light resolves to a solid white screen and hands off directly to the high-contrast Closing section without a dark gap.
- Every anchor lands with the camera at that station and all four zones fully visible.
- At 1280×720, 1366×768 and 1920×1080, all four zones fit within 100svh without truncation or overlap; the Z order is immediately clear and contrast holds in dark and light themes.
- Years on the walls are crisp and in the right font (not a fallback); light and dark themes both work.
- Resize mid-scroll recomputes correctly.
- No jank on a mid-range laptop; no continuous render loop while the hall is idle, offscreen or hidden. Verify Dither is paused before Three renders, and that context loss falls back to the list.
- Plain stacked list works on touch, small screens and with reduced motion.
- Total scroll length of this section is reasonable (tune the per-station distance down if it feels long).

## 9. Supersedes
- `MOTION.md` section 5 (two-sided timeline): replaced by this file.
- `DESIGN.md`: "Max one pinned section: projects" becomes "Max two pinned sections: projects (`SCROLL.md`) and checkpoints (`CHECKPOINTS.md`)"; add this section to Scroll patterns.
- `ANIMATION.md`: Dither opacity behind Checkpoints is 0.

## 10. Out of scope
Image textures, sprites, WASD or free movement, collision, mouse-look beyond the small yaw, WebGL, sound.
