// Uses an existing Playwright installation; no test/runtime dependency is added.
// PLAYWRIGHT_MODULE may point to its index.mjs. CHROME_PATH is optional.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const modulePath = process.env.PLAYWRIGHT_MODULE;
const { chromium } = await import(modulePath ? pathToFileURL(modulePath).href : 'playwright');
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined });
const output = 'artifacts/atmosphere';
await mkdir(output, { recursive: true });
const report = [];
try {
  for (const mobile of [false, true]) for (const theme of ['dark', 'light']) for (const reduced of [false, true]) {
    const context = await browser.newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 }, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile, colorScheme: theme, reducedMotion: reduced ? 'reduce' : 'no-preference' });
    await context.addInitScript(() => {
      window.__fx = { draws: 0, samples: [], sampleNext: true, renderer: '' };
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (...args) {
        const result = original.apply(this, args);
        if (args[0] === 'webgl2' && result && !result.__observed) {
          result.__observed = true;
          const ext = result.getExtension('WEBGL_debug_renderer_info');
          window.__fx.renderer = ext ? result.getParameter(ext.UNMASKED_RENDERER_WEBGL) : result.getParameter(result.RENDERER);
          const draw = result.drawArrays.bind(result);
          result.drawArrays = (...parameters) => {
            draw(...parameters); window.__fx.draws++;
            if (window.__fx.sampleNext && result.getParameter(result.FRAMEBUFFER_BINDING) === null) {
              const pixels = new Uint8Array(64 * 64 * 4);
              result.readPixels(0, 0, 64, 64, result.RGBA, result.UNSIGNED_BYTE, pixels);
              window.__fx.samples = Array.from(pixels);
              window.__fx.sampleNext = false;
            }
          };
        }
        return result;
      };
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(process.env.TEST_URL || 'http://127.0.0.1:5173/');
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => window.__fx.draws > 0);
    await page.waitForTimeout(400);
    const state = await page.evaluate(() => {
      const style = selector => getComputedStyle(document.querySelector(selector));
      const rect = element => { const r = element.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; };
      const canvas = document.querySelector('canvas');
      return {
        canvases: document.querySelectorAll('canvas').length, viewport: innerWidth, pageWidth: document.documentElement.scrollWidth,
        lines: [...document.querySelectorAll('.hero-line')].map(element => ({ ...rect(element), transform: getComputedStyle(element).transform })),
        label: rect(document.querySelector('.hero-role')), ratio: canvas.width / canvas.clientWidth,
        z: ['.ambient-layer', '.page-content', '.progress-bar', '.grain-overlay', '.cursor-dot'].map(selector => style(selector).zIndex),
        grainAnimation: style('.grain-overlay').animationName,
        grainPointer: style('.grain-overlay').pointerEvents, backgroundPointer: style('.ambient-layer').pointerEvents,
        draws: window.__fx.draws, renderer: window.__fx.renderer, samples: window.__fx.samples,
      };
    });
    assert.equal(state.canvases, 1);
    assert.equal(state.pageWidth, state.viewport);
    assert.ok(state.ratio <= 1.501);
    assert.deepEqual(state.z, ['0', '1', '50', '250', '300']);
    assert.equal(state.grainPointer, 'none'); assert.equal(state.backgroundPointer, 'none');
    for (const line of state.lines) {
      assert.ok(Math.abs(line.left - state.label.left) < 1, 'hero left alignment');
      assert.ok(line.right <= state.viewport - state.label.left + 1, 'hero fits');
      assert.ok(line.top >= 0 && line.bottom <= (mobile ? 844 : 900), 'hero visible');
      assert.ok(line.transform === 'none' || line.transform === 'matrix(1, 0, 0, 1, 0, 0)', 'hero drift starts at zero');
    }
    for (let i = 0; i < state.samples.length; i += 4) {
      assert.ok(Math.max(...state.samples.slice(i, i + 3)) - Math.min(...state.samples.slice(i, i + 3)) <= 2, 'neutral palette, including the specified off-white');
      assert.ok(state.samples[i] >= (theme === 'dark' ? 9 : 196) && state.samples[i] <= (theme === 'dark' ? 59 : 243), 'palette stays within contrast bounds');
    }
    if (reduced) {
      assert.equal(state.grainAnimation, 'none');
      await page.mouse.move(120, 260); await page.mouse.move(250, 380);
      await page.waitForTimeout(300);
      assert.equal(await page.evaluate(() => window.__fx.draws), state.draws, 'reduced motion ignores pointer');
    } else {
      assert.equal(state.grainAnimation, 'grain-shift');
      await page.waitForTimeout(100);
      assert.ok(await page.evaluate(() => window.__fx.draws) > state.draws, 'live background renders');
    }
    const id = `${mobile ? 'mobile' : 'desktop'}-${theme}-${reduced ? 'reduced' : 'motion'}`;
    await page.screenshot({ path: `${output}/${id}.png` });
    const opacities = {};
    for (const [selector, expected] of [['#about', 0.2], ['.marquee', 0.35], ['#projects', 0.12], ['#checkpoints', 0.12], ['.closing', 0.6]]) {
      await page.evaluate(selector => window.scrollTo(0, document.querySelector(selector).getBoundingClientRect().top + scrollY), selector);
      await page.waitForTimeout(400);
      const actual = await page.locator('.ambient-layer').evaluate(element => Number(getComputedStyle(element).opacity));
      opacities[selector] = actual;
      assert.ok(Math.abs(actual - expected) < 0.015, `${selector} opacity ${actual}`);
    }
    if (reduced) assert.equal(await page.evaluate(() => window.__fx.draws), state.draws, 'scroll only composites the static frame');
    // Exercise suspension independently of the current table's minimum 0.12.
    await page.locator('.ambient-layer').evaluate(element => { element.style.opacity = '0.05'; });
    await page.waitForTimeout(100);
    const atThreshold = await page.evaluate(() => window.__fx.draws);
    await page.waitForTimeout(200);
    assert.equal(await page.evaluate(() => window.__fx.draws), atThreshold, 'opacity threshold stops rendering');
    await page.locator('.ambient-layer').evaluate(element => { element.style.opacity = '0.6'; });
    await page.waitForTimeout(100);
    // Deterministic visibility-event contract (not an OS background-tab benchmark).
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, value: true }); document.dispatchEvent(new Event('visibilitychange')); });
    await page.waitForTimeout(100);
    const hiddenDraws = await page.evaluate(() => window.__fx.draws);
    await page.mouse.move(180, 140); await page.waitForTimeout(200);
    assert.equal(await page.evaluate(() => window.__fx.draws), hiddenDraws, 'hidden tab stops rendering');
    await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
    await page.waitForTimeout(100);
    if (!reduced) assert.ok(await page.evaluate(() => window.__fx.draws) > hiddenDraws, 'visible tab resumes');
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: theme === 'dark' ? 'light' : 'dark' });
    await page.waitForTimeout(300);
    const afterChange = await page.evaluate(() => window.__fx.draws);
    await page.mouse.move(70, 120); await page.waitForTimeout(250);
    assert.equal(await page.evaluate(() => window.__fx.draws), afterChange, 'live preference change settles to a static frame');
    assert.deepEqual(errors, []);
    report.push({ id, ...state, samples: undefined, opacities, errors });
    console.log(`PASS ${id}`);
    await context.close();
  }
} finally {
  await writeFile(`${output}/report.json`, JSON.stringify(report, null, 2));
  await browser.close();
}
