---
name: generate-svg
description: Create and revise editable SVG artwork from a brief or visual reference. Use for vector icons, logo variants, portfolio thumbnails, spot illustrations, and decorative paths, including matched sets and transparent exports.
---

# Generate SVG

1. Extract the subject, intended placement, display size, aspect ratio, palette, background, and requested variants. Adopt reversible defaults when the brief leaves details open. Use a 24-unit square for a UI icon or a 640 × 360 canvas for a landscape illustration. Preserve an existing design's viewBox when editing it.
2. Decide what must read at the smallest size. Name the silhouette, its identifying detail, and the space that separates them. For a reference, map major contours and negative spaces before adding detail. Read references/recipes.md for construction choices and ready-to-use briefs.
3. Write the SVG as editable XML. Start with assets/sprout.svg for a compact outlined icon. Use primitives for regular geometry and paths for organic contours. Place anchors at turns and extrema. Match incoming and outgoing handle directions at smooth joins. Put the primary silhouette down first, then add supporting details where they survive at display size.
4. Set xmlns and viewBox on the root. Use coherent groups, descriptive IDs prefixed per asset, and local references. Leave the canvas unpainted for transparent exports. Use currentColor for inline themeable marks. For a standalone asset with a fixed palette, use explicit colors. Keep reusable geometry in defs when it reduces duplication. For a paths-only request return the requested fragment or standalone SVG containing paths as specified.
5. Make variants from the same master geometry. Keep corresponding stroke widths, line caps, corner treatments, and optical margins consistent across a set. Deliver each requested asset separately. Preserve editable text when requested and identify any font dependency.
6. For meaningful standalone artwork include a descriptive title. For informative inline markup use role="img" and aria-labelledby referencing the title's unique ID. Hide purely decorative inline artwork with aria-hidden="true". For an HTML img embed, supply the appropriate alt text on the host element.
7. Run python3 scripts/check_svg.py path/to/file.svg from the skill folder for each standalone deliverable. For fragments, temporarily wrap them in an svg element carrying the intended viewBox and namespace. Preview at target size and at the smallest expected size using an available browser or renderer. Inspect edge clipping, lost counters, unintended overlaps, and contrast on the intended background. Revise and recheck. If rendering or code execution is unavailable, say which checks you performed.
8. Return the requested files, or a complete SVG code block when the agent has no file tools. Include integration notes only when embedding, fonts, or theme behavior needs an explicit choice.
