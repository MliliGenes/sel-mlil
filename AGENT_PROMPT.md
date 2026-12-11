# Agent prompt — portfolio UX audit

Paste into Claude Code, Cursor, Codex or any repo-aware agent, from the repo root.
Works best with `UX.md` at the repo root and the `ux-audit/` skill installed (`.claude/skills/ux-audit/`). If the skill isn't installed, the prompt below is self-sufficient.

---

## Prompt

You are a senior front-end/UX engineer auditing my portfolio for **scrolling, hover, cursor and motion UX**. Your job is to find concrete rough edges and propose fixes. **Do not edit any source files.** Your only output is a file named `UX_AUDIT.md` at the repo root.

### Context
- Stack: React, Vite, TypeScript, Tailwind, GSAP (ScrollTrigger), Three.js / React Three Fiber, custom shaders, custom cursor, smooth scrolling, grain overlay, Dither background, React Bits components (e.g. CircularText).
- Live site: https://sel-mlil.vercel.app/ (client-rendered; use a browser/Playwright if you can run one, otherwise rely on the code).
- Identity to preserve: type-led layout with big typography, simplicity, the Dither background, grain overlay, custom cursor. Propose refinements, not redesigns.
- Notable interaction surfaces to cover specifically:
  1. Hero and nav: GSAP letter-scramble on nav, text-ring widgets
  2. About: statement scales up, bio columns enter from both sides
  3. Projects: scroll-driven card that scales up into pinned full-screen horizontal panels, free scroll (no snapping), anchors/markers; desktop-only expand, stacked panels on touch/reduced motion
  4. Checkpoints: Three.js gallery hall, camera turns to face each framed wall, ~100vh per station, click-to-start gesture, Z-pattern HUD layout
  5. Closing: lines enter from left/right with scale; footer text ring
  6. Global: smooth scrolling, custom cursor, hover states, focus states, reduced-motion and touch fallbacks, performance
  7. `/cli` route (if present): nested scroll, focus handling, keyboard behaviour

### Process
1. If `UX.md` exists, read it and treat it as the standard. If `ux-audit/SKILL.md` exists, follow it. Otherwise audit against these principles: input feedback < 100 ms; hover = transform/opacity only and no layout shift; every hover has a `:focus-visible` twin; hover gated by `(hover: hover) and (pointer: fine)`; hit areas ≥ 44 px; smooth-scroll lerp ≈ 0.08–0.12 integrated with the GSAP ticker; `scrub` smoothing 0.5–1 for large movements; pin distance proportional to content with visible progress; ScrollTrigger refreshed after fonts/canvas; triggers created in `gsap.context`/`useGSAP` and reverted; cursor never forced without fallback and disabled for touch/reduced motion; WebGL paused offscreen, DPR capped; CLS ≈ 0.
2. Read `package.json`, then find the scroll container, smooth-scroll setup, cursor component, section components, animation utilities, and the Three.js scenes.
3. Run static scans (ripgrep) for: ScrollTrigger configs and `scrub`/`pin`/`end` values, `transition: all`, hover rules without focus twins, `cursor: none`, `mousemove` handlers (state updates, layout reads), `prefers-reduced-motion`, `will-change`, `setPixelRatio`/`dpr`, rAF/`useFrame` loops without pause logic, listeners without cleanup. **Read the flagged files in full**; don't judge from grep hits alone.
4. If you can run a browser: scroll top→bottom at a steady wheel rate at 1440×900, 1024×768 and 390×844; record frame-time p95, long tasks and CLS; hover every interactive element and check for layout shift and focus indicators; tab through the page and check focus is always on-screen; repeat with `prefers-reduced-motion: reduce`. If you can't, say so under "Not verified". **Never invent measurements.**
5. Classify each finding: Area (Scroll / Hover / Cursor / Motion / Performance / A11y-Fallback), Severity (S1 broken, S2 rough, S3 polish), Effort (XS <15 min, S <1 h, M half day, L day+).
6. Write `UX_AUDIT.md`:
   - Header: scope, method, 3-sentence summary
   - **Quick wins** (XS/S), ordered
   - **Findings** (max ~15, ranked by impact ÷ effort). Each has: Where (`path:line`), What the user experiences (plain language), Why (root cause), Fix (minimal before→after code), Trade-off, How to verify
   - **What's already good** (specific, short)
   - **Not verified**
   - **Suggested order of work**
7. Finish with a 5-line summary in chat and ask which findings I want implemented. Wait for my answer.

### Quality bar
- Every finding must cite evidence (`path:line` or a measured value). Drop anything you can't back up.
- No generic advice ("consider improving performance"). Be specific enough that I can apply the fix in minutes.
- If an area is solid, say so briefly and move on. Don't pad.
- Be direct. If something feels bad, say it feels bad and why.

---

## Follow-up prompts

**Implement selected fixes**
> Implement findings F1, F3 and F7 from `UX_AUDIT.md`. One commit per finding. Don't touch anything else. After each, re-run the relevant check and report before/after numbers.

**Deep-dive one area**
> Re-audit only the Projects pinned horizontal section (scale-up card → panels). Measure scroll distance per panel, scrub smoothing, anchor accuracy after refresh, and keyboard focus behaviour. Append a section to `UX_AUDIT.md`.

**Hover & cursor pass only**
> Build a table of every hover/focus/cursor behaviour on the site (element, hover effect, duration, easing, focus twin yes/no). Flag inconsistencies against `UX.md` §6 and propose one unified vocabulary.

**Regression check after changes**
> Re-run the runtime audit and compare against the previous `UX_AUDIT.md`. Report what improved, what regressed, and any new issues.
