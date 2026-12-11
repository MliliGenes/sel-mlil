# PROJECTS.md: pinned projects section

Replaces the project rows. One of two pinned sections where vertical scroll drives an overlapping stack of full-screen project panels. See `DESIGN.md` for the shared pin budget. Same visual language as today: display titles, mono metadata, hairlines, grayscale.

## 1. Behavior
- The section pins; after panel 01 expands from a centered card to full size, each following `100vw x 100svh` panel slides over the previous one from the right. Pin length is one viewport of expansion plus one viewport step per following panel, so scroll distance feels proportional to content. See `SCROLL.md` for the master timeline.
- ScrollTrigger with `pin`, `scrub: 0.7`, directional label snapping, `invalidateOnRefresh: true`, and cached viewport measurements recomputed on refresh.
- Overlap transitions follow scroll position directly, then settle on card, expanded or project-arrival labels after input pauses. Numbered markers and anchors provide precise jumps. Lenis drives smooth scrolling on fine pointers without reduced motion; see `SCROLL.md`.
- When the last panel is reached the section unpins and the page continues vertically.
- On entry panel 01 starts as a centered, uniform-scale card and expands to full size before overlap transitions begin. See `SCROLL.md` for the master timeline and card state.
- Panel-internal animations are triggered by the master timeline as each overlapping panel begins its slide, so fast scroll and direct anchors reveal content in time:
  - title words: mask reveal, `yPercent 110 -> 0`
  - thumbnail: opacity reveal inside the statically clipped frame
  - details: fade and rise 24px, staggered
  Reveals play once on first entry and are not scrubbed.

## 2. Anchors
- Every panel has an id from its slug (`#webserv`). The nav "Projects" link and the panel index markers are real `<a href="#slug">` elements.
- Clicking an anchor scrolls to that panel's position inside the pinned range using Lenis `scrollTo` and a computed pixel offset from the ScrollTrigger positions. Panel 01 targets the `expanded` label; never use `scrollIntoView` on the horizontal track. See `SCROLL.md`.
- Explicit project navigation writes its destination hash with `history.replaceState`; ordinary scrolling only changes the active marker, not the URL. Loading with a project hash scrolls to that panel once after assets and pin geometry are ready.
- Keyboard: when focus lands on an element inside an off-screen panel, scroll to that panel first (`focusin` handler). Tab order follows DOM order.
- In pinned mode, provide a visible "Skip projects" link that jumps past the section. Stacked layouts omit the pinned progress/skip controls and continue with normal vertical scrolling.

## 3. Panel anatomy (desktop)
Each panel is `100vw × 100svh`, split into two equal halves.

| Zone | Content |
|---|---|
| Left, top row | mono index `0N / NN` and mono repo path together on one line; the total is derived from the project list |
| Left, below row | one-line project title, top-left aligned; all panels share `clamp(3rem, 8vw, 15rem)` with no per-title fitting |
| Left, lower block | existing summary, optional details and highlights, stack tags and links, separated by a consistent fluid gap; bottom-align the whole block above the progress strip when its natural flow would leave excessive space below the links |
| Left, bottom | progress strip with one numbered anchor per project, active one highlighted, thin fill line scrubbed with progress; place `Skip projects` at the right of this row |
| Right half | thumbnail area flush to the viewport's right edge; the exact-square thumbnail is inset and centered like a card, with breathing room on every side; the area keeps a `1px solid var(--ln)` divider on its left |

Rules:
- Use the existing project descriptions as the summary. Do not write new copy. Details and highlights are optional fields; if empty, the block is omitted (no filler, no lorem).
- Keep optional content concise enough for the left half at `1366 × 768`; do not add scrolling inside a pinned panel. If the content cannot fit, shorten `details` first, then highlights.
- No hover-only content. Everything visible must be reachable by touch and keyboard.
- No decorative cards around the project copy; the thumbnail itself sits in a square, hairline-framed card. No shadows or radius.

## 4. Thumbnails
Component `ProjectThumb`: renders the real image if `thumb` is set, otherwise a placeholder.
- Desktop frame: `50vw × 100svh`, flush to the viewport edges, with `clamp(1rem, 1.5vw, 2rem)` of inset space. Center an exact `1:1` square within it, capped to the frame's inner width and height, so square images are never cropped. Give the square a `1px solid var(--ln)` frame; keep the area's left divider and opaque background.
- Stacked frame: full width above the text, padded around the exact `1:1` square with the same restrained hairline frame.
- Placeholder: centered mono label `THUMBNAIL / 0N`, plus a subtle pattern (diagonal hairlines or a static dither-like CSS pattern). No color, no gradients, no images.
- Real thumbnails: WebP, `1254×1254` (1:1), grayscale via CSS filter so every thumbnail matches the monochrome system. `loading="eager"`, `decoding="async"`, explicit width/height to avoid layout shift. The preloader loads and decodes all project thumbnails before revealing the page.
- Final project thumbnails are 1254×1254 WebP files in `public/projects_thumbnails/portfolio-thumbnails-v2/`; project data points to these assets directly.
- Motion: opacity reveal inside its overflow-hidden frame; cursor ring-fill on hover as with other interactive elements. On panel entry, `createArtTimeline` plays one-shot group animations marked with `data-anim` (transform and opacity only, no loops). Reduced motion, touch and stacked layouts show the final static artwork. The frame clips statically; animated `clip-path` would conflict with `DESIGN.md`'s transform-and-opacity-only rule.
- Replacing an artwork must need only the SVG file and its import; the optional `thumb` field remains the fallback for projects without inline art.

## 5. Data (typed, one place)
```ts
type Project = {
  slug: string;          // anchor id
  title: string;
  summary: string;       // existing description
  repo: string;          // e.g. "MliliGenes/42-webserv"
  links: { label: string; href: string }[];
  stack: string[];
  details?: string[];    // optional paragraphs
  highlights?: string[]; // optional, 2-4 short lines
  thumb?: string;        // optional path; placeholder when absent
};
```
Real repo URLs must be used for links (no placeholder links to the profile page).

## 6. Responsive and reduced motion
- Pin and horizontal movement only when `(min-width: 768px) and (pointer: fine)` and no `prefers-reduced-motion` (use `ScrollTrigger.matchMedia` / `gsap.matchMedia`).
- Otherwise the same panels stack vertically, each `min-height: 100svh`, thumbnail above text, reveals disabled or instant. Hide the pinned progress markers and skip link; anchors still work via normal scrolling.
- Tablets and touch devices get the stacked layout; no horizontal scroll hijacking on touch.

## 7. Performance
- Animate `transform` and `opacity` only on the stacked panels; `will-change: transform` on the panels only while pinned.
- The preloader decodes the mounted thumbnails and waits for local fonts before enabling the page. Startup combines pending refresh requests into one measurement pass; later image-size changes schedule another coalesced refresh.
- Ambient layers: the Dither background moves from 0.7 during the card phase to 0.12 at the expanded label, then stays at 0.12 through horizontal travel (`SCROLL.md`); the grain overlay is unchanged.

## 8. Acceptance
- Scrolling is smooth, with no jump when pinning starts or ends, and works after a window resize.
- Every anchor, including from the nav and from a direct URL hash, lands on the right panel.
- Tabbing through a panel's links brings that panel into view.
- Mobile and reduced-motion users see a working vertical layout.
- Replacing one placeholder with a real image requires no code change.
- Text contrast AA over both ambient layers.

## 9. Out of scope
Drag-to-scroll, wheel hijacking, per-panel background changes, video thumbnails, case-study subpages.
