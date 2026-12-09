# Checkpoints Three.js hall — handoff

## Scope and implementation
- Replaced only the checkpoints raycaster with a lazy imperative Three.js hall (`three@0.187.0`). No R3F, postprocessing, drei or troika.
- Kept the checkpoint copy, chronological ordering, Z-zone DOM, HUD, anchors, gates, pinned scroll mapping and plain-list fallback.
- `src/components/CheckpointHall.tsx` builds the hall and 2048×1024 CanvasTextures, handles theme/font/resize changes, renders on demand, and disposes textures, materials, geometry and its WebGL context when offscreen.
- The far end now terminates in a full-width wall: a token-derived white center reveals through the 0.25-station terminal-light run, with the surrounding fog/background brightening toward `--inverse`.
- Dither exposes its pause state on `.ambient-layer`; the hall waits until that state is committed before creating a context. Its RAF is paused while the hall renders.
- Scroll redraw detection treats the initial `NaN` previous progress as uninitialized; each meaningful scroll change now marks the Three scene dirty. Regression coverage is in `tests/gallery-model.test.mjs`.
- Context-loss fallback first reverts the GSAP media/pin in `src/components/Experience.tsx`; this avoids React's `removeChild` error when switching to the stacked list.
- Pure camera/station mapping and tests are in `src/lib/gallery-model.ts` and `tests/gallery-model.test.mjs`.
- Optional ordered-dither and floor-reflection effects are both **off** in source. Review captures are in ignored `artifacts/checkpoints/`.

## Browser verification
The checks below were run against the earlier open-end implementation. They do not verify the terminal-wall visual change; that still needs a browser pass.
Tested in headless Chrome with SwiftShader; this confirms behavior and render submission, not real-hardware GPU performance.
- At 1920×1080 and 2560×1440, checked light/dark presentation and all seven station holds/cards/markers; screenshots are in `artifacts/checkpoints/stations/`. Both wall orientations were legible.
- During the hall there are two WebGL contexts (Dither plus Three), but Dither is paused before the hall renders; no overlapping draw calls were observed.
- With the pointer stationary, scrolling station 1 → 2 → 1 updated the active cards and increased hall draw calls in both directions. At each hold, draw counts stayed unchanged during idle checks.
- At 1440×900 in dark mode, the previous token-derived end glow was visible midway through the open-end run at canvas opacity ~0.5; this behavior has been replaced by the terminal wall. No browser console errors were observed in that earlier run.
- Scrolling to the page end moved the hall offscreen: its canvas disconnected, its retained WebGL context reported lost/disposed, and only the Dither context remained. Dither resumed (`data-render-paused="false"`).
- Real `WEBGL_lose_context` loss switched from the pinned stage to the seven-item stacked list, resumed Dither and left one WebGL context. No React removal error after the pin-revert fix.
- Reduced motion (1920px), narrow width (767px) and touch mobile (390px/coarse pointer) each showed all seven cards in the stacked fallback, with no hall canvas or pin.
- Optional-effect captures: `artifacts/checkpoints/ordered-dither.png` and `artifacts/checkpoints/floor-reflection.png`.
- Follow-up on dev-console warnings: the Projects ambient tween used a selector scoped to the Projects root, so `.ambient-layer` could not resolve; it now targets the actual element. The cursor now quick-tweens `scaleX`/`scaleY` rather than the composite `scale` property. A clean, unshimmed run reported no GSAP missing-target/reset warnings. The earlier `Illegal invocation` came from the test-only `matchMedia` shim. Context loss is guarded when `WEBGL_lose_context` is unavailable; a fresh run had the extension and fell back without `NotFoundError`.

## Measurements and limits
- Headless Chrome JavaScript-side render submission timings (not GPU completion):
  - 1920×1080: 23 samples, mean 0.865 ms, median 0.8 ms, p95 1.4 ms.
  - 2560×1440: 24 samples, mean 0.612 ms, median 0.6 ms, p95 1.0 ms.
- Seven 2048×1024 RGBA frame canvases use about 56 MiB of CPU backing; estimated GPU storage is ~74.7 MiB with mipmaps, plus ~1.33 MiB for the 512×512 wall texture. These are estimates, not observed allocations.
- Current build output for the lazy hall is 544.48 kB minified / 135.80 kB gzip; Vite warns it exceeds the 500 kB minified chunk threshold. Total production assets are about 350.67 kB gzip including HTML/CSS.
- No pre-swap production artifact was retained, so an exact total-bundle delta against the raycaster cannot be reported. Mid-range hardware and GPU completion timing were not tested.

## Final checks
Run from the repo root:
```sh
npm test
npm run typecheck
npm run lint
npm run build
```

All four checks passed after the terminal-wall update: 5 tests, typecheck, lint and production build. The build has only the expected lazy-hall chunk-size warning. The new wall appearance still needs browser verification. `npm install` previously reported 16 audit findings (10 moderate, 5 high, 1 critical); they were not addressed as part of this work.

Do not reset or overwrite unrelated working-tree changes. The checkpoint implementation/specs and the separate pre-existing `Projects.tsx` / `MOTION.md` work may be present in the surrounding history.
