# Scan recipes

Run from the repo root. Prefer `rg` (ripgrep); fall back to `grep -rnE`.
Adjust `src/` to the real source dir.

## Stack discovery
```bash
cat package.json | rg -n '"(gsap|lenis|@studio-freight/lenis|locomotive-scroll|three|@react-three/(fiber|drei)|framer-motion|motion|react-router|tailwindcss|ogl|reactbits)"'
rg -n --files src | rg -i '(cursor|scroll|smooth|scene|hero|about|project|checkpoint|closing|nav|footer)'
```

## Smooth scroll + GSAP integration
```bash
rg -n 'new Lenis|Lenis\(|ScrollSmoother|locomotive' src
rg -n 'ScrollTrigger\.update|lagSmoothing|gsap\.ticker\.add|\.raf\(' src
rg -n 'registerPlugin' src
```
Flag: Lenis present but no `ScrollTrigger.update`, or `requestAnimationFrame` loop separate from `gsap.ticker`.

## ScrollTrigger configs
```bash
rg -n -A12 'ScrollTrigger\.create|scrollTrigger\s*:' src
rg -n 'scrub\s*:\s*true' src
rg -n 'pin\s*:|pinSpacing|anticipatePin|invalidateOnRefresh|end\s*:\s*[`"\x27]\+=' src
rg -n 'markers\s*:\s*true' src
rg -n 'ScrollTrigger\.refresh|document\.fonts\.ready' src
rg -n 'gsap\.context|useGSAP|\.revert\(\)|kill\(\)' src
rg -n 'matchMedia' src
```
Compute for each pin: `end` distance ÷ number of beats. Note anything > ~150vh/beat or < ~60vh/beat.

## Hover & focus CSS
```bash
rg -n 'transition\s*:\s*all|transition-all' src
rg -n ':hover|hover:' src --glob '*.{css,scss,tsx,jsx}' | rg -v 'hover:hover'
rg -n '@media\s*\(\s*hover\s*:\s*hover' src
rg -n 'focus-visible|focus:' src
rg -n 'outline\s*:\s*(none|0)|outline-none' src
rg -n 'hover:(w-|h-|p-|m-|top-|left-|font-)' src      # layout-affecting hover utilities
```
For every `:hover` rule, check there's a `:focus-visible` twin in the same selector or file.

## Cursor
```bash
rg -n 'cursor\s*:\s*none|cursor-none' src
rg -n 'mousemove|pointermove' src
rg -n 'data-cursor' src
rg -n 'getBoundingClientRect|offsetWidth|offsetHeight|clientWidth' src   # inspect those inside move/scroll handlers
rg -n 'pointer:\s*(fine|coarse)|hover:\s*none' src
```
Flag: `mousemove` handlers that call `setState`; layout reads inside them; no coarse-pointer guard.

## Reduced motion & fallbacks
```bash
rg -n 'prefers-reduced-motion|reducedMotion|useReducedMotion' src
rg -n 'webglcontextlost|WebGLRenderer|failIfMajorPerformanceCaveat' src
```
If zero hits for reduced motion in a project with scrub/pin/cursor: S1/S2 finding.

## Performance smells
```bash
rg -n 'will-change' src
rg -n 'setPixelRatio|dpr=' src                  # want a cap (<= 2)
rg -n 'useFrame' src                            # check for per-frame allocations, setState
rg -n 'addEventListener\((\x27|")(scroll|resize|mousemove)' src   # check passive + cleanup
rg -n 'visibilitychange|IntersectionObserver' src                  # pause logic present?
rg -n 'backdrop-filter|mix-blend-mode|filter\s*:\s*blur' src     # costly full-screen effects
```

## A11y smells
```bash
rg -n 'aria-label|aria-hidden|role=' src
rg -n 'skip|main-content' src
rg -n '<(div|span)[^>]*onClick' src             # clickable non-buttons
rg -n 'tabIndex' src
```

## Runtime
Requires Playwright (`npx playwright install chromium`). Target = deployed URL or `http://localhost:5173`.

```ts
// audit.spec.ts — run with: npx playwright test audit.spec.ts
import { test, expect, devices } from '@playwright/test';

const URL = process.env.URL ?? 'http://localhost:5173';
const viewports = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'laptop',  width: 1024, height: 768 },
  { name: 'mobile',  width: 390,  height: 844, hasTouch: true },
];

for (const vp of viewports) {
  test(`scroll + hover audit ${vp.name}`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: vp, hasTouch: vp.hasTouch });
    const page = await ctx.newPage();
    await page.addInitScript(() => {
      (window as any).__long = [];
      (window as any).__cls = 0;
      new PerformanceObserver(l => (window as any).__long.push(...l.getEntries().map(e => e.duration)))
        .observe({ type: 'longtask', buffered: true });
      new PerformanceObserver(l => l.getEntries().forEach((e: any) => { if (!e.hadRecentInput) (window as any).__cls += e.value; }))
        .observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto(URL, { waitUntil: 'networkidle' });

    // Scroll top → bottom in steady wheel steps, measure frame gaps
    const total = await page.evaluate(() => document.documentElement.scrollHeight);
    const frames: number[] = [];
    await page.evaluate(() => {
      (window as any).__f = []; let last = performance.now();
      const loop = (t: number) => { (window as any).__f.push(t - last); last = t; requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    });
    for (let y = 0; y < total; y += 120) { await page.mouse.wheel(0, 120); await page.waitForTimeout(16); }
    const f: number[] = await page.evaluate(() => (window as any).__f);
    const p95 = f.sort((a, b) => a - b)[Math.floor(f.length * 0.95)];
    console.log(vp.name, { frames: f.length, p95FrameMs: p95, longTasks: await page.evaluate(() => (window as any).__long), cls: await page.evaluate(() => (window as any).__cls) });

    // Hover every interactive element (desktop only): check for layout shift & missing focus style
    if (!vp.hasTouch) {
      await page.evaluate(() => window.scrollTo(0, 0));
      const targets = await page.$$('a, button, [role=button], [data-cursor]');
      for (const el of targets) {
        const before = await el.boundingBox();
        if (!before) continue;
        await el.scrollIntoViewIfNeeded().catch(() => {});
        await el.hover({ timeout: 1000 }).catch(() => {});
        await page.waitForTimeout(250);
        const after = await el.boundingBox();
        if (after && (Math.abs(after.width - before.width) > 1 || Math.abs(after.height - before.height) > 1))
          console.log('LAYOUT SHIFT ON HOVER', await el.evaluate(n => n.outerHTML.slice(0, 120)));
        await el.focus().catch(() => {});
        const ring = await el.evaluate(n => { const s = getComputedStyle(n); return s.outlineStyle !== 'none' || s.boxShadow !== 'none'; });
        if (!ring) console.log('NO FOCUS INDICATOR', await el.evaluate(n => n.outerHTML.slice(0, 120)));
      }
    }
    await ctx.close();
  });
}

test('reduced motion', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.screenshot({ path: 'audit-reduced-motion.png', fullPage: false });
  console.log('cursor follower present:', await page.locator('[data-cursor-follower], .cursor, #cursor').count());
});
```
Interpret: p95 frame > 20 ms (60 Hz) = S2, > 50 ms = S1; CLS > 0.1 = S1; any "LAYOUT SHIFT ON HOVER" = S2 (S1 on primary nav/CTA).
Also tab through with `page.keyboard.press('Tab')` ×40, and after each press assert the active element is within the viewport via `boundingBox()`.
