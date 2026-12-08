# CHECKPOINTS.md: raycast corridor

The checkpoints section becomes a first-person walk down a grayscale corridor, rendered with a tiny Wolfenstein-style raycaster (the same DDA idea as Cub3D). Scrolling moves the camera forward through time; each checkpoint is a station. It replaces the two-sided timeline from `MOTION.md` section 5.

## 1. Rules this section follows
- **2D canvas only, no WebGL.** The one-WebGL-canvas rule (Dither) still holds.
- **Second pinned section.** Allowed: projects and checkpoints, nothing else (update `DESIGN.md`). Put at least about 40vh of normal flow between the two pins, carrying the section label, so they don't run into each other.
- Grayscale only, colors read from tokens (`--bg`, `--fg`, `--mu`, `--ln`), correct in dark and light.
- All checkpoint content stays in the DOM as a real ordered list; the canvas is decorative (`aria-hidden`).
- Gating: same as the card expand, `(min-width: 768px) and (pointer: fine)` and no `prefers-reduced-motion`, via `gsap.matchMedia`. Everywhere else: the plain stacked single-column list, no canvas, no pin.

## 2. Data and order
- N stations = the number of checkpoint entries in the data (do not hardcode; the v1 page showed seven).
- Order stations chronologically by start date, oldest first, because walking forward is moving through time. Ties keep data order. Report any entry whose order changed.
- Each entry keeps its existing fields (type label, date, title, organization, description, bullets, tags, link). Do not edit copy.
- The year shown on each station's wall is the entry's start year.

## 3. Corridor
- A grid map generated from N: a straight corridor one cell wide. Every station is an alcove (one or two cells deep) on a wall, alternating left, right, left, ... with about 8 cells between stations. Entry 1 is on the left.
- The end of the corridor is a plain wall, brighter than the others (the "door"); as the section ends, the canvas fades out while it unpins.
- Camera: starts at the corridor entrance looking down it, field of view about 66 degrees.
- Mouse adds a small smoothed yaw (at most about 4 degrees each way). No other controls, no collision.

## 4. Rendering
- Internal resolution low: width about a quarter of the viewport, clamped to 320-640px, height from the aspect ratio. CSS scales it to fill the stage with `image-rendering: pixelated`.
- Per-column DDA raycasting. Wall brightness falls off with distance (distance fog toward `--bg`), and walls facing one axis are slightly darker than the other for depth.
- Floor and ceiling: flat `--bg`.
- Walls: procedural texture of thin vertical hairlines (no images).
- Alcove back walls carry the year, drawn into a small offscreen texture in the display font (Archivo condensed, heavy) and sampled by the raycaster. Redraw the textures when fonts finish loading and when the theme changes.
- Render only when something changed (scroll progress or yaw) and only while the section is in view, driven by the GSAP ticker. Budget: under 2ms per frame. Adaptive: if frames run slow for a second, lower the internal resolution one step.
- The stage background is opaque `--bg`; the Dither layer is faded to 0 behind this section (`ANIMATION.md`). The grain overlay stays on top.

## 5. Scroll mapping (no snap)
- One ScrollTrigger pin with `scrub: 1`. Pin length is N stations times about 70vh of scroll per station.
- Camera position along the corridor is a piecewise function of scroll progress: at each station there is a dwell (the camera holds still, about 40% of that station's scroll range), then a travel to the next station eased with `power2.inOut`. Holding comes from the mapping, not from snapping.
- Lenis already smooths scroll input; verify the camera doesn't feel floaty or laggy on direction changes.

## 6. Cards (DOM)
- Each entry's card sits on the same side as its alcove (left or right) over the canvas, in the content layer.
- Inactive cards: opacity 0 and `pointer-events: none`, still in the DOM and in reading order (not `display: none`, not `visibility: hidden`), so assistive tech can read them.
- Active card: enters with the shared recipe from `MOTION.md` (scale 0.88 to 1 and the 10vw offset from its own side) as the camera arrives at the dwell, holds during the dwell, and plays the exit as the camera leaves.
- Links in a card are clickable only while it is active.

## 7. HUD and navigation
- Top-left mono readout: current year and `0N / 0N` index.
- Bottom: a progress strip with one marker per station (year labels), each a real `<a href="#cp-slug">`, with the active one highlighted and a thin line filling with progress, like the projects strip.
- Optional, low priority: a tiny Cub3D-style top-down minimap in a corner (hairlines, one dot for the camera and a view cone). Skip it if it adds clutter.
- Anchors: `#cp-<slug>` scroll (through `lenis.scrollTo`) to that station's dwell center, update the hash with `replaceState`, and work as a deep link on load. Focus entering an off-screen card scrolls to its station first (same approach as projects). A visible "Skip checkpoints" link jumps past the pinned section (visible on keyboard focus).

## 8. Acceptance
- Movement is smooth in both directions; scrolling back walks backward.
- No jump when the pin starts or ends; the transition into Closing is clean.
- Every anchor lands with the camera at that station and its card fully visible.
- Years on the walls are crisp and in the right font (not a fallback); light and dark themes both work.
- Resize mid-scroll recomputes correctly.
- Under 2ms per frame on a mid-range laptop; no WebGL context created by this section.
- Plain stacked list works on touch, small screens and with reduced motion.
- Total scroll length of this section is reasonable (tune the per-station distance down if it feels long).

## 9. Supersedes
- `MOTION.md` section 5 (two-sided timeline): replaced by this file.
- `DESIGN.md`: "Max one pinned section: projects" becomes "Max two pinned sections: projects (`SCROLL.md`) and checkpoints (`CHECKPOINTS.md`)"; add this section to Scroll patterns.
- `ANIMATION.md`: Dither opacity behind Checkpoints is 0.

## 10. Out of scope
Image textures, sprites, WASD or free movement, collision, mouse-look beyond the small yaw, WebGL, sound.
