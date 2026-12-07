import { pathToFileURL } from 'node:url';
import { mkdir, writeFile } from 'node:fs/promises';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined });
const results = [];
try {
  for (const [width, height, dpr] of [[1440, 900, 1], [1440, 900, 2], [390, 844, 2]]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: dpr, isMobile: width < 600, hasTouch: width < 600, colorScheme: 'dark', reducedMotion: 'no-preference' });
    await page.goto(process.env.TEST_URL || 'http://127.0.0.1:5173/');
    await page.waitForSelector('canvas');
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1500);
    const result = await page.evaluate(() => new Promise(resolve => {
      const deltas = [];
      let first;
      let previous;
      const max = document.documentElement.scrollHeight - innerHeight;
      const frame = timestamp => {
        first ??= timestamp;
        if (previous !== undefined) deltas.push(timestamp - previous);
        previous = timestamp;
        const elapsed = timestamp - first;
        window.scrollTo(0, Math.round(max * Math.min(elapsed / 6000, 1)));
        if (elapsed < 6000) requestAnimationFrame(frame);
        else {
          const sorted = [...deltas].sort((a, b) => a - b);
          resolve({ fps: deltas.length / (elapsed / 1000), p95ms: sorted[Math.floor(sorted.length * 0.95)], worstMs: sorted.at(-1), framesOver25ms: deltas.filter(value => value > 25).length, frames: deltas.length });
        }
      };
      requestAnimationFrame(frame);
    }));
    results.push({ width, height, dpr, ...result });
    console.log(results.at(-1));
    await page.close();
  }
} finally {
  await mkdir('artifacts/atmosphere', { recursive: true });
  await writeFile('artifacts/atmosphere/performance.json', JSON.stringify(results, null, 2));
  await browser.close();
}
