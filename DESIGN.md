# DESIGN.md: Saad El Mlili portfolio v2

Type-led, scroll-driven, monochrome. Keep the v1 voice ("works exactly as described"); change the delivery from a dense text column to one big idea per viewport.

## Principles
1. **Type is the visual.** No images required; giant type does the work.
2. **Scroll is the interaction.** Motion is tied to scroll position or a direct user action, never decorative loops (the marquee is the one exception).
3. **One idea per viewport.** Sections are full-bleed and breathe.
4. **Monochrome.** Black, off-white, grays. State is shown by inversion, not color.
5. **Simple to build.** GSAP + ScrollTrigger, CSS variables, no other animation libs.

## Color tokens
| Token | Dark (default) | Light (system pref) | Use |
|---|---|---|---|
| `--bg` | `#0a0a0a` | `#f2f2f0` | page |
| `--fg` | `#f2f2f0` | `#0a0a0a` | headings, active text |
| `--mu` | `#8a8a86` | `#6b6b67` | body secondary, labels |
| `--ln` | `#222222` | `#d6d6d2` | hairlines |

No accent color. Hover and cursor states use `mix-blend-mode: difference` with white.

The invariant white for cursor inversion is `--inverse: #ffffff` in both themes. Do not use `--fg` for difference blending: it becomes black in light mode. CSS owns the palette; Tailwind v4 maps the variables through `@theme inline` in `src/index.css` (no separate legacy config). Browser chrome and the web manifest do not maintain a second hardcoded palette.

## Typography
| Role | Font | Spec |
|---|---|---|
| Display | Archivo (variable width) | wght 800, wdth 70 (condensed), uppercase, line-height 0.82-0.9, tracking -0.03em |
| Body | Inter | wght 300, 17px / 1.6 |
| Label | JetBrains Mono | 11-12px, uppercase, tracking 0.12em, `--mu` |

Display sizes (fluid): hero `clamp(4.5rem, 17vw, 17rem)`, section statement `clamp(2rem, 6vw, 6rem)`, row title `clamp(2.5rem, 8vw, 8rem)`.
Rules: display is always uppercase and always tight; never set body copy in Archivo; mono is metadata only.

Fonts are self-hosted variable files in `public/fonts`, with their OFL licenses. Archivo retains its width axis; a condensed fallback alone does not implement `wdth: 70`. Preload Archivo, use `font-display: swap`, and refresh ScrollTrigger after `document.fonts.ready`.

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
- Max one pinned section; none required in v2.
- Mask reveals: text is split into words, each inside an `overflow: hidden` wrapper, animated `yPercent: 110 -> 0`.
- `prefers-reduced-motion`: skip all animations and show final state. The fine-pointer cursor follows instantly with no lag or scaling; its fill state changes immediately. Touch and forced-colors modes retain the native cursor. The progress bar updates directly without a tween.

## Scroll patterns (ScrollTrigger)
1. **Hero drift:** each hero line moves in opposite horizontal directions as you scroll out (scrub). The mask buys horizontal room with `padding-inline: 12%` plus a matching negative margin, so layout is unchanged but the clip edge never meets the drift (or the cursor lean).
2. **Word-by-word statement:** words go from 15% to 100% opacity as the statement crosses the viewport (scrub).
3. **Velocity marquee:** outlined, oversized keyword strip that speeds up with scroll velocity and decays back to idle.
4. **Row reveals:** list rows rise 60px and fade in once, when they hit 88% of the viewport.
5. **Progress bar:** 2px bar at top, scaleX tied to page scroll.

Marquee implementation values: 36px/s idle, capped at 360px/s; add `abs(scroll velocity) × 0.08` to idle speed and decay over 0.35s. Keep a visible pause/resume button, pause work offscreen or in a hidden tab, and render one wrapped static copy for reduced motion. Duplicated moving copies are hidden from assistive technology; the region has the original keywords as its accessible name. Hero drift is ±12% of each line's width. All media-query changes must clean up existing animations and listeners before rebuilding.

## Custom cursor
- Fine pointers only (`@media (pointer: fine)`); touch devices keep native behavior. Native cursor hidden only when the custom one is active.
- Two layers: 8px dot (follows instantly) and 44px ring (follows with lag, `quickTo` 0.5s).
- Both `mix-blend-mode: difference`, white, `pointer-events: none`.
- States: default; **link/row hover** = ring fills and scales to ~2.2x, inverting whatever text is beneath.
- Never block text selection or focus outlines; keep keyboard focus visible.

## Grain
A single static noise layer over every page. It is texture, not motion, so it does not conflict with principle 2 — nothing about it animates.

- `position: fixed`, full viewport, `z-index: 40`: above content, below the progress bar (50), cursor (90) and skip link (100).
- `pointer-events: none`, `aria-hidden`. Nothing is ever behind it for input purposes.
- Strength is the token `--grain-opacity: 0.06`; tile `--grain-size: 160px`.
- Source is an SVG data-URI: `feTurbulence` (fractalNoise, `baseFrequency 0.85`, 3 octaves, `stitchTiles`) run through a `feColorMatrix` that takes luminance and forces alpha to 1. Two traps, both measured: SVG filters default to `color-interpolation-filters: linearRGB`, which centres the noise at 186 rather than 128, and a noisy alpha channel makes the grain patchy. The filter therefore sets `color-interpolation-filters="sRGB"` and outputs opaque mid-grey. Still monochrome, still no accent colour.
- **Blend mode is theme-aware**: `lighten` on dark, `darken` on light. This is not a style preference — it was measured. On `#0a0a0a`, `soft-light` and `overlay` are proportional to the backdrop and collapse to a max delta of 1/255 even at 40% opacity, i.e. genuinely invisible; `multiply` and `screen` only register in one theme each. `lighten`/`darken` give a symmetric ~11/255 peak and ~1.35 rms in both themes at 0.06.
- Known cost, accepted deliberately: the blend lifts the dark page background by roughly 7/255 (`#0a0a0a` renders nearer `#111`). That haze is inherent to getting grain onto near-black — a zero-haze blend cannot produce variation there. Contrast stays far above AA in both themes; measured text contrast remains >13:1.
- No dependency and no canvas: this deliberately does not spend the single WebGL budget, which stays reserved for the deferred shader.
- Hidden entirely under `forced-colors`, where blending and backgrounds are overridden by the OS palette anyway.

## Hero cursor lean
Fine pointers only (`pointer: fine` + `hover: hover`), inside the no-preference branch. Each name line eases toward the pointer — ±24px on x, ±12px on y, `power3.out` over `0.35s` — and returns to rest on `pointerleave`.

- Implemented with `gsap.quickTo` on `x`/`y`. GSAP keeps these channels separate from the drift's `xPercent`, so the scroll scrub and the lean compose rather than overwrite each other.
- Pointer events are filtered to `pointerType === 'mouse'`, so a touch that lands on the hero never triggers it.
- Touch devices and reduced motion get no lean at all. The name is fully readable without it — this is pure enhancement, never hover-only content.

## Components
- **Hero:** two-line name, mono role line, scroll hint.
- **Statement:** large paragraph with word-scrub.
- **Marquee:** outlined display text (stroke only), infinite.
- **Project row:** mono index, display title, short description, mono tags. Hover shifts the title right 24px and triggers the cursor state.
- **Closing:** giant call to action, links in mono.

Foundation content mapping: preserve the original statement, all six bio paragraphs, all seven projects, and all seven checkpoints present in this checkout. The marquee uses the original badge words (build, design, ship, think, feel). The closing reuses “Nothing less. Nothing more.” with the existing social destinations instead of inventing contact copy or an email address. Credits reflect the active stack and fonts.

The bio uses Inter with a two-column desktop layout and one column on narrow screens. Checkpoints use quieter Inter headings (400, `clamp(1.25rem, 2.5vw, 2rem)`), date/type labels, and full summaries/details; project names retain the large display scale. Both are always readable without hover. Visible section headings match the native anchor navigation. Normalize same-year date ranges to one year and label outgoing links with their actual destination.

## Accessibility and performance
- Text contrast AA minimum (`--mu` on `--bg` is for secondary text only).
- Split-text wrappers keep the original text readable to screen readers (`aria-label` on the parent).
- No layout-affecting animation; no scroll hijacking.
- Load GSAP and ScrollTrigger only; pin exact versions.

The statement's specified 15% initial opacity is a temporary contrast exception, not an AA text color. The same complete sentence is always present at full contrast in the hero, and reduced motion shows every word at full opacity. The scrub reaches full opacity while the statement remains in view. Use full-opacity `--fg` for long-form body text; `--mu` is reserved for secondary text and metadata.

Provide a skip link and visible keyboard outlines. Focusing a link inside an unrevealed row must immediately reveal that row. CSS defaults to visible content; only the no-preference motion branch applies hidden starting states. Revert scoped GSAP contexts, observers, ticker callbacks, and event listeners on unmount and preference changes.

## Out of scope for v2 (later)
Shader grid background, art strip with distortion, command palette. They plug into these tokens without changes.
