# ANIMATION.md: ambient layers (background + grain)

Scope: the continuous, always-on visual layers behind and over the page. Scroll reveals, hover motion and the cursor stay in `DESIGN.md`. Everything here is grayscale and must keep the page simple: texture, not spectacle.

## 1. Layer stack (z-index scale)
| Layer | z-index | Notes |
|---|---|---|
| Background effect (Dither) | 0 | fixed, full viewport, `pointer-events: none` |
| Page content | 1 | sections sit on top |
| Progress bar | 50 | |
| Easter-egg overlay | 200 | |
| Grain overlay | 250 | over everything, including the egg overlay |
| Custom cursor | 300 | always on top |

Use these values as tokens (`--z-bg`, `--z-grain`, ...), not literals.

## 2. Background: React Bits Dither
**Why this one:** it's monochrome by nature, reads as texture rather than decoration, and reacts to the cursor, which fits "distorted, monochromatic, textured" and the custom cursor. The v1 shader grid is retired in favor of it.

**Install:** `npx shadcn@latest add @react-bits/Dither-TS-TW` (TypeScript + Tailwind variant). The code is copied into the repo, so we own it and may patch it. Check which dependencies it adds (it is WebGL based), pin exact versions, and list them in the final report.

**Placement:** one fixed canvas behind all sections. The checkpoints hall owns a separate, lazy Three.js canvas only while that section is in view. Dither must be paused before the hall creates its WebGL context and remains paused while the hall renders; dispose the hall renderer when it leaves view. At most one WebGL canvas renders at a time.

**Look (intent; map to the component's actual props):**
| Intent | Value |
|---|---|
| Color | grayscale only; wave color about `#3a3a3a` on dark, inverted on light |
| Palette steps | 4 |
| Pixel size | 3 (4 on coarse pointers or low-power devices) |
| Wave speed | very slow; it should read as breathing, not flowing |
| Wave amplitude / frequency | low amplitude, medium frequency; avoid visible repetition |
| Cursor reaction | on, radius about 0.3 of the viewport |

**Cursor reaction:** it must follow the window pointer, not canvas hover (the canvas is `pointer-events: none`). If the component only listens on its own element, patch the local copy to read `pointermove` from `window`.

**Scroll behavior:** the background's opacity is driven by scroll (ScrollTrigger, `scrub`), so it is loud in the hero, quiet behind text, and returns at the end.
| Section | Opacity |
|---|---|
| Hero | 1 |
| About (body copy) | 0.2 |
| Marquee | 0.35 |
| Projects | 0.7 while panel 01 is a card, easing to 0.12 by the end of expansion, then 0.12 through horizontal travel (`SCROLL.md`) |
| Checkpoints | 0 behind the Three.js gallery, then resume the section-driven fade into Closing (`CHECKPOINTS.md`, `GALLERY.md`) |
| Closing | 0.6 |

Checkpoints set Dither to 0 for the gallery, then restore the section-driven value as the pin releases into Closing (`CHECKPOINTS.md`, `GALLERY.md`). Transition toward each value over the preceding 75% of the viewport, reaching it at that section's top; do not let adjacent transitions skip the marquee's 0.35 target. Refresh positions after fonts load and viewport changes. Reduced motion uses direct scroll-position opacity feedback without smoothing; the canvas image itself stays static.

Opacity behind body text must never push contrast below AA. Check at the highest value that sits behind text.

**Performance (all required):**
- Lazy-load the component (`React.lazy` + `Suspense`); first paint must not wait for WebGL. Fallback is a flat `--bg`.
- Cap device pixel ratio at 1.5.
- Stop rendering when the tab is hidden, or when the layer's opacity is at or below 0.05.
- `prefers-reduced-motion`: render a single static frame, no animation, no cursor reaction.
- If a mid-range laptop can't hold 60fps with it on, raise the pixel size before removing the effect.

**Alternative if Dither fails the performance test:** React Bits Dot Grid, same placement and opacity rules. Don't use both.

## 3. Grain overlay
**Purpose:** unify everything (type, Dither, cursor) with a fine film grain and soften the pure-black flatness.

**Spec**
- One fixed element, `inset: 0`, `pointer-events: none`, `aria-hidden`, `z-index: var(--z-grain)`.
- Implementation: a small tiled noise texture generated with an inline SVG `feTurbulence` filter (fractal noise, `baseFrequency` about 0.8, 2 octaves, desaturated to gray), used as a data-URI background tile of 200-256px. No canvas, no JavaScript.
- Opacity token `--grain-opacity`: about `0.07` dark, `0.10` light. Blend: `screen`/normal on dark, `multiply` on light. Tune by eye, but never above `0.12`.
- Animation: jump the tile's `background-position` in discrete steps (`steps(8)` over about 1s, about 8 fps). Film grain should flicker, not slide smoothly.
- `prefers-reduced-motion`: static grain, no animation.

**Alternative:** React Bits `Noise` (canvas-based) is not the default; it costs more per frame. Use it only if the SVG approach can't be made to look right.

**Interaction with Dither:** if the two produce moiré, change the grain tile size first, then Dither's pixel size. Check at 1x and 2x DPR.

## 4. Tokens
| Token | Value |
|---|---|
| `--grain-opacity` | 0.07 dark / 0.10 light |
| `--grain-step` | 1s / 8 steps |
| `--fx-opacity-*` | per-section values from section 2 |
| `--z-*` | scale from section 1 |

## 5. Acceptance
- At most one WebGL canvas renders at a time. During the checkpoints hall, Dither is faded out and its RAF is paused before Three.js renders; two contexts may be allocated, but they must not render concurrently.
- Hero reads clearly at scroll 0 with the name fully visible and not clipped.
- Text contrast AA in every section with both layers at their highest opacity.
- 60fps scroll on a mid-range laptop; no jank on a phone.
- Reduced motion shows static background and static grain.
- Grain covers the entire page, including the easter-egg overlay, and never blocks clicks or the cursor.
- Light and dark themes both checked.

## 6. Out of scope
Per-section different backgrounds, color, audio, background reacting to scroll speed. Later, if ever.

## Implementation mapping and reconciliations

Installed using the requested `npx shadcn@latest add @react-bits/Dither-TS-TW` (installer resolved to 4.24.1). This registry version is native WebGL2, not Three.js/React Three Fiber, and added **zero dependencies**. It already reads window pointer events. Keep the copied source in `src/components/Dither.tsx`; do not add a second renderer.

| Intent | Actual props / local behavior |
|---|---|
| Grayscale | `waveColor` reads `--fx-wave`: `#3a3a3a` dark / `#c5c5c5` light; `backgroundColor` reads `--bg` |
| Four bounded steps | `colorNum={4}`, `ditherMode="bayer"`, and a four-entry `palette` interpolated between those token colors |
| Pixel size | `pixelSize={3}`, raised to 4 for coarse pointers or reported low-memory/low-core devices |
| Breathing | `waveSpeed={0.015}`, `waveAmplitude={0.18}`, `waveFrequency={3}` |
| Pointer | `enableMouseInteraction`, `mouseRadius={0.3}`, `mouseEffect="erase"`, `mouseStrength={0.5}`, `trail={0.2}` |
| No extra spectacle | `intro={false}`, `clickRipple={false}` |
| Reduced motion | `disableAnimation`, pointer disabled, and a patched single-frame scheduler; redraw only when size/theme requires a fresh static image |
| Render suspension | Added `paused` prop for the opacity threshold; cancel RAF when hidden, paused, offscreen or context-lost |
| DPR | Local renderer clamp of 1.5 while respecting lower device DPR |

The explicit palette matters: upstream's non-palette path quantizes linear RGB and can produce values beyond the intended wave gray. A bounded palette makes the contrast calculation reliable. The local scheduler also fixes upstream reduced-motion pointer wakeups, handles live preference changes, and releases GPU resources/listeners on cleanup. Project card expansion temporarily raises the layer to 0.7, then scrubs it to 0.12 by the expanded label as defined in `SCROLL.md`.

Grain uses a 233px seamless SVG tile (within the specified range), grayscale turbulence, the specified theme opacity/blend modes, and eight discrete background-position steps per second. Its CSS animation is the explicit exception to the interaction-only transform/opacity rule. There is no easter-egg overlay in this checkout; its reserved token is still 200, below grain and cursor.

Contrast: the original muted label color fails AA over the strongest ambient combination. `--atmosphere-mu` derives a safer text color without replacing the original palette tokens. Conservative bounds at Dither opacity 1, even allowing extreme grain samples independently behind text and background, are at least 4.9:1 for secondary text and 8.1:1 for body text across the two themes. This is stricter than the body sections' 0.2/0.12 opacities. The statement's former 15% opacity also failed AA and is corrected in `DESIGN.md`.

Validation scripts live in `scripts/verify-atmosphere.mjs` and `scripts/benchmark-atmosphere.mjs`. They use an existing Playwright installation supplied through `PLAYWRIGHT_MODULE`, with optional `CHROME_PATH` and `TEST_URL`; they add no project dependency. Reports and screenshots go to ignored `artifacts/atmosphere/`. Headless viewport emulation is not a substitute for a physical-phone check.
