import { chromium } from 'playwright-core';
import path from 'path';
import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'public', 'og.png');
const b = await chromium.launch({ executablePath: process.env.EXE, args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1.6 });
const pg = await ctx.newPage();
await pg.goto('http://127.0.0.1:4179/', { waitUntil: 'networkidle' });
await pg.waitForTimeout(2000);
await pg.evaluate(async () => {
  const e = window.__ascii;
  if (!e) return;
  e.playShow(false);
  e.setSource('lotus');
  e.setParams({ cols: 40, mode: 3, glow: 1.25, density: 0.62, invert: false, charset: '.|+□◎', tilt: 1 });
  // close panel if open
  const btn = document.querySelector('.toggle');
  const panel = document.querySelector('#panel');
  if (panel?.classList.contains('open')) btn?.click();
});
await pg.waitForTimeout(900);
// gentle orbit for nicer card angle
await pg.mouse.move(640, 360);
await pg.mouse.down();
await pg.mouse.move(760, 300, { steps: 10 });
await pg.mouse.up();
await pg.waitForTimeout(500);
await pg.screenshot({ path: out, type: 'png' });
console.log('WROTE', out);
await b.close();
