# DESIGN.md: Saad El Mlili portfolio v2

Type-led, scroll-driven, monochrome. Keep the v1 voice ("works exactly as described"); change the delivery from a dense text column to one big idea per viewport.

## Principles
1. **Type is the visual.** No images required; giant type does the work.
2. **Scroll is the interaction.** Motion is tied to scroll position or a direct user action, never decorative loops (the marquee is the one exception).
3. **One idea per viewport.** Sections are full-bleed and breathe.
4. **Monochrome.** Black, off-white, grays. State is shown by inversion, not color.
5. **Simple to build.** GSAP + ScrollTrigger, CSS variables, and Lenis for fine-pointer smooth scroll. Visual dependencies are limited to React Bits Dither and the ticket-authorized Three.js checkpoints hall.
6. **Texture over decoration.** A dithered background and a film-grain overlay add depth; both stay grayscale and never compete with the type.

## Color tokens
| Token | Dark (default) | Light (system pref) | Use |
|---|---|---|---|
| `--bg` | `#0a0a0a` | `#f2f2f0` | page |
| `--fg` | `#f2f2f0` | `#0a0a0a` | headings, active text |
| `--mu` | `#8a8a86` | `#6b6b67` | body secondary, labels |
| `--ln` | `#222222` | `#d6d6d2` | hairlines |
| `--inverse` | `#ffffff` | `#ffffff` | terminal light and Closing surface |
| `--on-inverse` | `--bg` | `--fg` | text on the inverse surface |
| `--loader-bg` | `#0a0a0a` | `#0a0a0a` | fixed preloader |
| `--loader-fg` | `#f2f2f0` | `#f2f2f0` | fixed preloader text |

No accent color. Hover and cursor states use `mix-blend-mode: difference` with white.

## Typography
| Role | Font | Spec |
|---|---|---|
| Display | Archivo (variable width) | wght 800, wdth 70 (condensed), uppercase, line-height 0.82-0.9, tracking -0.03em |
| Body | Inter | wght 300, 17px / 1.6 |
| Label | JetBrains Mono | 11-12px, uppercase, tracking 0.12em, `--mu` |

Display sizes (fluid): hero `clamp(4.5rem, 17vw, 17rem)`, section statement `clamp(2rem, 6vw, 6rem)`, row title `clamp(2.5rem, 8vw, 8rem)`.
Rules: display is always uppercase and always tight; never set body copy in Archivo; mono is metadata only.

## Layout
- Full-bleed sections, horizontal padding `clamp(1rem, 4vw, 4rem)`.
- Hero and closing section are `min-height: 100svh`; others size to content with generous vertical padding (`12vh`).
- Hairline (`--ln`) separates list rows only.

## Motion
| Token | Value |
|---|---|
| Ease out | `expo.out` (hero), `power3.out` (reveals) |
| Reveal duration | 0.9-1.1s, stagger 0.06-0.12s |
| Hover duration | 0.3-0.4s |
| Scrub | `scrub: true` for parallax, `scrub: 0.2` for progress |

Rules:
- Animate `transform` and `opacity` only.
- Smooth scrolling via Lenis on fine pointers without reduced motion; see `SCROLL.md` for its GSAP ticker integration and native-scroll fallback.
- Max two pinned sections: horizontal projects (`SCROLL.md`) and the checkpoint gallery (`CHECKPOINTS.md`, `GALLERY.md`). Keep about 40vh of normal flow between them; nothing else pins.
- Mask reveals: text is split into words, each inside an `overflow: hidden` wrapper, animated `yPercent: 110 -> 0`.
- `prefers-reduced-motion`: skip all animations, show final state, keep the static cursor.

## Scroll patterns (ScrollTrigger)
1. **Hero drift:** each hero line moves in opposite horizontal directions as you scroll out (scrub).
2. **Hero letter response:** on fine, hovering pointers without reduced motion, nearby letters lean toward the pointer individually within a circular falloff; line drift stays on the parent lines.
3. **Word-by-word statement:** words go from 15% to 100% opacity as the statement crosses the viewport (scrub).
4. **Velocity marquee:** outlined, oversized keyword strip that speeds up with scroll velocity and decays back to idle.
5. **Horizontal projects:** the pinned section begins with panel 01 as a centered card that scales up into the full panel, then vertical scroll moves the horizontal track. See `SCROLL.md`; it replaces the row list and stacks vertically on touch and with reduced motion.
6. **Checkpoint gallery:** a second pinned, grayscale Three.js hall generated from chronologically ordered checkpoint data, with typographic wall frames and a camera that turns to face each station. DOM station zones and anchors stay available in a 12-column Z-pattern. See `CHECKPOINTS.md` and `GALLERY.md`; touch, narrow, reduced-motion and WebGL-failure modes use a stacked list.
7. **Progress bar:** 2px bar at top, scaleX tied to page scroll.
8. **Side reveals:** About and Closing use the shared scrubbed scale and left/right entry recipe in `MOTION.md`; the closing heading uses two side reveals instead of the word scrub. Checkpoints use the zone recipe in `MOTION.md` and timing in `GALLERY.md`.

## Custom cursor
- Fine pointers only (`@media (pointer: fine)`); touch devices keep native behavior. Native cursor hidden only when the custom one is active.
- Two layers: 8px dot (follows instantly) and 44px ring (follows with lag, `quickTo` 0.5s).
- Both `mix-blend-mode: difference`, white, `pointer-events: none`.
- States: default; **link/row hover** = ring fills and scales to ~2.2x, inverting whatever text is beneath.
- Never block text selection or focus outlines; keep keyboard focus visible.

## Components
- **Preloader:** full-screen dark monochrome overlay using the same name source as the hero; hold the page until local fonts and the mounted project thumbnails are decoded, then build pin geometry and position any incoming anchor before fading away (skip the fade for reduced motion).
- **Hero:** two-line name, mono role line, scroll hint.
- **Statement:** large paragraph with word-scrub.
- **Marquee:** outlined display text (stroke only), infinite.
- **Project panel:** full-screen panel with mono index, display title, summary, optional details, mono tags, links and a thumbnail (placeholder until real art exists). Full anatomy in `PROJECTS.md`.
- **Checkpoints:** chronologically sorted DOM stations over a lazy Three.js gallery hall, arranged in a 12-column Z-pattern on fine desktop pointers; stacked, canvas-free stations elsewhere. Full behavior in `CHECKPOINTS.md` and `GALLERY.md`.
- **Closing:** giant call to action, links in mono.

## Widgets
- The hero uses a 130px circular `SCROLL / ABOUT / ` badge (2 repeats, 11px JetBrains Mono 400, 14s clockwise spin) linking to About; the closing section uses a matching `BACK TO TOP / ` badge spinning counterclockwise and returning to the page top. Each includes a centered arrow, a decorative ring, and a visible keyboard focus outline.
- Rings and text use `currentColor` from `--mu`, brightening to `--fg` on hover or focus. Neither badge is draggable or tilted. Reduced motion leaves the ring and lettering static; the rotating loop runs only while the badge is in view. Keep both badges out of project panels and let the grain overlay remain above them.
- `motion` is allowed only for the React Bits CircularText widget; all other site motion remains on GSAP and Lenis.

## Accessibility and performance
- Text contrast AA minimum (`--mu` on `--bg` is for secondary text only).
- Split-text wrappers keep the original text readable to screen readers (`aria-label` on the parent).
- The preloader reports thumbnail progress, keeps the page inert until its fade completes, and fails open on image errors; it waits for the mounted project thumbnails to decode before enabling scroll setup.
- No layout-affecting animation; no scroll hijacking.
- Load GSAP, ScrollTrigger and Lenis only for scroll motion; pin exact versions.

## Atmosphere
Ambient layers are specified in `ANIMATION.md`: a fixed Dither background whose opacity is scrubbed per section, and a grain overlay over the whole page. Rules here:
- Both are grayscale and use no accent color.
- At most one WebGL canvas renders at a time; the Dither background pauses while the checkpoints hall renders. Its context may remain allocated but idle during the hall; the Three.js renderer is disposed when the hall leaves view.
- Z-index scale: background 0, content 1, progress bar 50, easter-egg overlay 200, grain 250, cursor 300.
- Hero must be fully visible at scroll 0 (name not clipped by drift or by the layers).

## Out of scope for v2 (later)
Art strip with distortion, command palette. They plug into these tokens without changes.
