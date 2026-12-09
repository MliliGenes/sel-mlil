# Project artwork masters

These eight SVGs are original conceptual illustrations, not product screenshots.

- `source/` uses the fixed dark palette in `DESIGN.md` and backs the 1600 × 1000 WebP exports.
- `theme/` uses the CSS theme tokens (`--bg`, `--fg`, `--mu`, `--ln`) and matches the inline copies the app renders. The app imports its own copies from `src/assets/project-art/`.

Both sets are served by Vite, for example `/projects_thumbnails/source/webserv.svg` and `/projects_thumbnails/theme/webserv.svg`.

Edit the masters directly for one-off changes, or update the geometry in
`scripts/generate-project-thumbnails.mjs` and run it from the repository root:

```sh
node scripts/generate-project-thumbnails.mjs
```

Regeneration requires headless Google Chrome (to rasterize the SVGs faithfully),
ImageMagick's `convert` for WebP compression, and DejaVu Sans Mono. It overwrites
`source/`, `src/assets/project-art/` and the WebP exports. This is an optional
artwork workflow; the application build does not require Chrome or ImageMagick.

The artwork keeps its focal composition inside the central safe zone so it
survives both the full landscape card and the full-height desktop crop.
