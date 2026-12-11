---
name: ux-audit
description: Audit a web project's scrolling, hover, cursor and motion UX and propose concrete, prioritised improvements. Use this skill whenever the user asks to improve UX, polish interactions, review scroll feel, hover states, custom cursor, GSAP/ScrollTrigger animations, smooth scrolling, pinned sections, Three.js/WebGL interaction, "make it feel better", "find rough edges", or "scan for room for improvement" on a front-end project, even if they don't say "audit". Produces a UX_AUDIT.md report with file:line evidence and ready-to-apply fixes; does not edit code unless asked.
---

# UX Audit (scroll, hover, motion)

Scan a front-end repo (and optionally the running site), compare it with the project's `UX.md`, and write a prioritised list of improvements. The value is in **specific, evidenced, fixable findings**, not generic advice.

## Ground rules

1. **Read-only by default.** Produce `UX_AUDIT.md`. Do not modify source files until the user approves specific findings.
2. **Evidence or it doesn't count.** Every finding cites `path:line` (or a measured runtime observation). If you can't point at it, drop it.
3. **Respect the identity.** Type-led layout, simplicity, Dither background, grain, custom cursor, big typography are intentional. Propose refinements, not redesigns.
4. **Prioritise.** Max ~15 findings. Rank by user-visible impact ÷ effort. Group the cheapest as "Quick wins".
5. **One fix per finding**, concrete enough to apply (code snippet or exact value change). Mention a trade-off if there is one.
6. **Don't invent problems.** If an area is fine, say so in one line in "What's already good".

## Workflow

### 1. Orient (≈5 minutes)
- Read `UX.md` if it exists; otherwise use `references/scroll-checklist.md` and `references/hover-checklist.md` as the standard.
- Read `package.json` to learn the stack: smooth-scroll lib (Lenis, Locomotive, ScrollSmoother), GSAP + ScrollTrigger, R3F/Three, Tailwind, router.
- Map entry points: app shell, the scroll container, the cursor component, section components, shared animation utilities.

### 2. Static scan
Run the recipes in `references/scan-recipes.md` (ripgrep one-liners). They surface: ScrollTrigger configs, `scrub` values, pin spacing, hover CSS, `cursor: none`, reduced-motion handling, `will-change`, layout reads in handlers, listeners without cleanup, rAF loops without pause, missing focus styles.
Then **read the flagged files** rather than judging from grep hits alone.

### 3. Runtime pass (only if a URL or dev server is reachable)
Use Playwright if available. Follow `references/scan-recipes.md#runtime`. Capture:
- Scroll top → bottom at a steady wheel rate: frame times, long tasks, layout shifts.
- Hover every `a, button, [role=button], [data-cursor]`: does anything shift, flicker, or lack a focus twin?
- Tab through the page: does focus ever land off-screen?
- Viewports: 1440×900, 1024×768, 390×844; plus `prefers-reduced-motion: reduce` and a touch-emulated context.
If the runtime isn't available, say so in the report and rely on the static pass. Never fabricate measurements.

### 4. Classify
For each candidate issue assign:
- **Area:** Scroll · Hover · Cursor · Motion · Performance · A11y/Fallback
- **Severity:** 
  - **S1 Broken:** user can't proceed, content unreachable, focus lost, jank > 50 ms frames, layout jump
  - **S2 Rough:** noticeable and unpolished (laggy smoothing, dead scroll zones, hover flicker, inconsistent states)
  - **S3 Polish:** small refinements and consistency
- **Effort:** XS (<15 min) · S (<1 h) · M (half day) · L (day+)

### 5. Write `UX_AUDIT.md`
Use this template exactly:

```markdown
# UX Audit — <project> — <date>

**Scope:** <what was scanned: files, URL, viewports>  
**Method:** static scan · runtime (yes/no, tool)  
**Summary:** <3 sentences: overall feel, biggest theme, biggest opportunity>

## Quick wins (XS/S, do first)
1. <ID> <title> — <one line>

## Findings
### F1 · <title>  `S2` `Scroll` `S`
**Where:** `src/components/Projects.tsx:84`
**What the user experiences:** <plain-language>
**Why (root cause):** <code-level>
**Fix:**
```ts
// before → after, minimal
```
**Trade-off / risk:** <or "none">
**Verify:** <how to confirm it's better>

...

## What's already good
- <brief, specific>

## Not verified
- <anything you couldn't test and why>

## Suggested order of work
1. ...
```

### 6. Hand back
End your reply with a 5-line summary and ask which findings to implement. Don't start editing.

## Common pitfalls to check (non-exhaustive, details in references)
- `scrub: true` on large movements; no smoothing.
- Pinned section `end` far larger than content needs; no progress indicator.
- ScrollTrigger measured before fonts/canvas load (no `refresh()`).
- Smooth-scroll lib not integrated with ScrollTrigger ticker (double rAF, jitter).
- Hover transitions on `all`, on layout properties, or without `hover: hover` gating.
- Hover state without `:focus-visible` equivalent.
- Custom cursor: `cursor: none` global, no touch/reduced-motion disable, per-event style writes.
- Letter-scramble nav that never settles or breaks the accessible name.
- WebGL loops running offscreen or on hidden tabs; uncapped DPR.
- Click-to-start 3D scenes without skip/keyboard path.

## Reference files
- `references/scroll-checklist.md` — what good looks like for scroll, pin, scrub, anchors, smooth scrolling
- `references/hover-checklist.md` — hover, focus, cursor, hit areas, touch
- `references/scan-recipes.md` — ripgrep patterns and Playwright snippets
