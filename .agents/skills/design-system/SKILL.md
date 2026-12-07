---
name: design-system
description: Use when adding or changing styling in the portfolio: colors, typography, spacing, a new component, or a token. Not for animation logic (see gsap-motion).
---

Read `DESIGN.md` for the full spec. The rules that cause most mistakes:

- Colors come from tokens (`--bg`, `--fg`, `--mu`, `--ln`) wired into the Tailwind theme. No hex values in components. No accent color; state is shown by inversion.
- Display type (Archivo, heavy, condensed, uppercase, tight leading and tracking) is for headings and statements only. Body is Inter 300. Mono is for metadata labels only.
- Display sizes are fluid `clamp()` values, not breakpoints.
- Sections are full-bleed with one idea per viewport; hairlines (`--ln`) separate list rows only.
- Dark is the default; light follows `prefers-color-scheme`. Check both when changing tokens.

New component checklist: uses only existing tokens, readable without hover, focus state visible, text contrast AA for anything that isn't a secondary label.

If a design need isn't covered by `DESIGN.md`, add it there in the same change.
