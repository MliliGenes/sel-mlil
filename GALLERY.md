# GALLERY.md: the checkpoints hall

The checkpoints stage keeps its pin, gating, fallback, anchors, DOM cards, HUD, Z layout and navigation in `CHECKPOINTS.md`. This file specifies only the Three.js hall renderer and its geometry, textures and camera. It supersedes `CHECKPOINTS.md` sections 3–5 where they describe the former 2D raycaster.

## 1. Decisions
- One straight gallery hall, not separate rooms. Frames alternate between the two long walls, first on the left; each camera stop faces its own panel.
- Typographic frames only: a large start year and small station number. No project images or new copy.
- The chronologically sorted `stations` list is the only source for frame id/side, DOM card, HUD marker, camera stop, anchor and active index. They all follow the same scrubbed progress value.
- Keep the Z layout unchanged. The date range remains in the top-right DOM zone; the frame shows only its start year.
- Default pacing remains about 100vh per station (`--station-scroll`), plus the existing 0.25-station terminal-light run.

## 2. Hall geometry
- Build the scene imperatively in the lazy-loaded Three.js component; no React Three Fiber, drei, troika or postprocessing dependency.
- Hall width is about 4 world units, wall height about 3, and length is derived from N chronological stations. Place station centers 10 units apart, starting around Z=7; first frame is on the left and subsequent sides alternate.
- Add floor, ceiling, two uninterrupted long walls, low baseboards and narrow ceiling trim. Keep plain surfaces dim and use a subtle procedural hairline finish. Close the far end with one full-width terminal wall at `stationCenter(last) + 6.75` world units, facing back down the hall. Use the existing end-run progress to reveal a bright white center that grades softly toward the wall edges; derive white from the `--inverse` token and blend edge pixels from `--bg`. Keep the wall unlit so it remains bright without bloom, and do not add another renderer or WebGL context.
- Frames are real panels about 2.4 units wide by 1.4 high, centered at eye height (Y≈1.5), mounted on the alternating walls. Their Z centers are station centers, so left and right panels never face one another at a stop. Add thin physical trim geometry around each panel.
- Each panel faces into the hall: orient the left panel toward +X and right panel toward −X, with the same unmirrored local texture orientation on both walls. A single plane and one continuous UV set per station provide the whole panel; no cell seams or texture flips are involved.

## 3. Frames, materials and light
- Create one 2048×1024 canvas per station. Fill with `--bg`, draw a restrained inset border and inner rule, render the large centered start year in the loaded Archivo display font near `--fg`, and place the mono station number in the upper-left. Do not add other text.
- Use `CanvasTexture` with mipmaps, `SRGBColorSpace`, clamp-to-edge wrapping and anisotropy requested at 8 or higher. Regenerate all frame canvases after `document.fonts.ready` / font loading and when CSS theme tokens change. The canvas is opaque and frame colors remain crisp and exempt from fog.
- Read `--bg`, `--fg`, `--mu`, `--ln` and `--inverse` from computed CSS tokens for both themes. No hard-coded scene colors. Use a low ambient fill, a no-shadow spotlight aimed at each frame, and fog toward `--bg`. The lit year is the brightest object before the end run; unframed walls stay low-contrast enough for the overlaid DOM copy.
- The wall finish is a small procedural grayscale texture; the floor, ceiling and trims remain plain and quiet. Keep the existing radial vignette over the canvas and below the DOM/HUD.

## 4. Camera and scroll mapping
One ScrollTrigger pin, `scrub: 1`, length = N × `--station-scroll` (default 100vh) plus a 0.25-station-scroll terminal-light run. The shared pure mapping in `src/lib/gallery-model.ts` converts the existing progress units to world-space camera positions. DOM zones, HUD, progress, anchors and renderer continue to share that same progress; do not derive station state from raw scroll separately.

| Range within a station | Camera |
|---|---|
| 0–30% | Walk to this station's stop, opposite its frame, about 2.4 units from the frame wall |
| 30–45% | Turn toward the frame through 90 degrees (`power2.inOut`) |
| 45–70% | Hold on the frame while pushing about 0.3 units closer |
| 70–85% | Turn back to face down the hall (`power2.inOut`) |
| 85–100% | Walk toward the next stop |

- Position is still during the turns; only the small push moves the camera in the hold. Yaw is zero while walking.
- The terminal-light run is 0.25 station units: move forward toward the wall, reveal its white center, and shift the surrounding fog/background toward `--inverse`. End two world units before the wall; the DOM exit wash in `CHECKPOINTS.md` resolves the final view to solid white as the pin releases. Reverse scrolling unwinds the camera and light.
- Use `PerspectiveCamera`, FOV about 50 degrees, and a smooth mouse yaw of at most 4 degrees. No snapping or overshoot; reverse scroll exactly reverses the mapping.
- Anchors land at 57.5% of the station, the middle of the hold where the complete Z is visible.

## 5. Render policy and fallback
- Lazy-load the hall chunk after the user activates `ENTER GALLERY` and as the section approaches. Create its WebGL renderer only after Dither's paused prop has committed; Dither is faded to zero and its RAF is stopped while the hall renders.
- Render on scroll progress, yaw, theme, texture or size changes only, and only while the stage is visible. Cap DPR at 1.5. There may be two allocated contexts (Dither remains idle and the hall renderer is active), but never two rendering canvases at once.
- Dispose Three.js geometries, materials, textures, render targets and renderer when leaving view. On unavailable WebGL, setup error or `webglcontextlost`, dispose partial resources and fall back to the plain list from `CHECKPOINTS.md`.
- Optional review effects live behind local variables, both default `false`: (a) ordered-dither/pixelation postprocess, (b) flipped, faded fake floor reflections under the frames. Capture each independently; return both flags to `false` afterward. Neither may add a renderer/context.

## 6. Z zones
The four zones keep their existing side-reveal recipe and positions from `CHECKPOINTS.md` / `MOTION.md`: title 30–42%, dates 36–48%, description 42–56%, actions 50–64%. The final zone settles by 57.5% so hold-centered anchors expose the complete Z; exits run in reverse order during 70–85%. Inactive zones stay in the DOM at opacity 0 and with pointer events disabled.

## 7. Acceptance and review
- At every station, the correctly oriented frame faces the camera; text reads normally on both walls, with no seams by construction. At the end-run endpoint, the terminal wall is the final view, bright in both themes, with no gap around the hall. Check dark/light themes and regenerate after fonts load.
- The year remains crisp at 2560px output. Record the hall chunk gzip size, total-bundle delta, estimated texture memory, render milliseconds at 1920 and 2560, WebGL contexts during the hall, and Dither/hall render coexistence.
- Confirm no continuous idle render loop, no jank on a mid-range laptop, reduced-motion/touch stacked fallback, and a plain-list fallback after context loss.

## 8. Out of scope
Rooms, image/art frames, free movement, collision, audio, helper rendering dependencies, and any change to station copy or the Z-zone layout.
