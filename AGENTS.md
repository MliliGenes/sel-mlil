# Portfolio v2: Saad El Mlili

Personal portfolio. Type-led, scroll-driven, monochrome, and simple: big display type, GSAP scroll animations, a custom cursor. The voice is "I build things that work exactly as described." Every addition should earn its place.

Stack: React, Vite, TypeScript, Tailwind, GSAP + ScrollTrigger. Three.js is used by the lazy-loaded checkpoints hall. At most one WebGL canvas renders at a time; Dither pauses while the hall is active.

`DESIGN.md` is the source of truth for tokens, type, scroll motion, cursor rules and widget rules; `PROJECTS.md` is the source of truth for project data and panel anatomy; `ANIMATION.md` is the source of truth for ambient layers and their performance requirements; `SCROLL.md` supersedes conflicting project-scroll behavior and defines Lenis and the pinned projects timeline; `MOTION.md` defines the shared side-reveal recipe; `CHECKPOINTS.md` defines pinned-stage behavior, station order, Z layout, fallbacks and navigation; `GALLERY.md` supersedes its sections 3–5 and defines the hall map, frames, camera, station pin length, anchors and zone timing. Don't restate them elsewhere; update the relevant spec when a design decision changes.

## Skills (`.agents/skills/`)
- `design-system`: any styling, new component, or token change.
- `gsap-motion`: scroll animations, reveals, marquee, hover motion, the custom cursor.

## Working agreement
- Take a ticket from `tickets.md` end to end: implement, run the repo's build, lint and typecheck scripts (see `package.json`), fix what you broke, then report. You don't need approval to run these or the dev server.
- Stop and ask only for a design decision `DESIGN.md` doesn't cover, or before adding a dependency not explicitly authorized by the ticket.
- Don't push, deploy, or touch Vercel settings; the owner does that.
- Done means: builds clean, works with `prefers-reduced-motion`, usable on touch (no hover-only content), no hardcoded colors.
