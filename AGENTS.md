# Portfolio v2: Saad El Mlili

Personal portfolio. Type-led, scroll-driven, monochrome, and simple: big display type, GSAP scroll animations, a custom cursor. The voice is "I build things that work exactly as described." Every addition should earn its place.

Stack: React, Vite, TypeScript, Tailwind, GSAP + ScrollTrigger. Three.js only when a ticket calls for it (one canvas max).

`DESIGN.md` is the source of truth for tokens, type, scroll motion and cursor rules; `ANIMATION.md` is the source of truth for ambient layers and their performance requirements. Don't restate them elsewhere; update the relevant spec when a design decision changes.

## Skills (`.agents/skills/`)
- `design-system`: any styling, new component, or token change.
- `gsap-motion`: scroll animations, reveals, marquee, hover motion, the custom cursor.

## Working agreement
- Take a ticket from `tickets.md` end to end: implement, run the repo's build, lint and typecheck scripts (see `package.json`), fix what you broke, then report. You don't need approval to run these or the dev server.
- Stop and ask only for a design decision `DESIGN.md` doesn't cover, or before adding a dependency other than GSAP.
- Don't push, deploy, or touch Vercel settings; the owner does that.
- Done means: builds clean, works with `prefers-reduced-motion`, usable on touch (no hover-only content), no hardcoded colors.
