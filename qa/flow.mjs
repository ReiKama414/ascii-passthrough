import { chromium } from 'playwright-core';
import os from 'os'; import path from 'path'; import fs from 'fs';
const out = process.argv[2];
const exe = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-win64/chrome-headless-shell.exe');
const b = await chromium.launch({ executablePath: exe, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
const pg = await ctx.newPage();
const errs = []; pg.on('pageerror', e => errs.push(String(e)));
await pg.goto('http://localhost:5173/'); await pg.waitForTimeout(1200);
const st = () => pg.evaluate(() => window.__ascii.state());
await pg.screenshot({ path: `${out}/d1.png` });
// button click: find via projected position
const proj = (sel) => pg.evaluate((s) => { const e = window.__ascii; const o = s === 'button' ? e.button : s === 'knob' ? e.knob : e.tab; const v = o.getWorldPosition(new o.position.constructor()); v.project(e.camera); const r = e.renderer.domElement.getBoundingClientRect(); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }; }, sel);
let m0 = (await st()).mode; let q = await proj('button'); await pg.mouse.click(q.x, q.y); await pg.waitForTimeout(300);
console.log('button mode', m0, '->', (await st()).mode);
q = await proj('tab'); const i0 = (await st()).invert; await pg.mouse.click(q.x, q.y); await pg.waitForTimeout(300); console.log('tab invert', i0, '->', (await st()).invert); await pg.screenshot({ path: `${out}/d2_invert.png` });
await pg.mouse.click(q.x, q.y);
q = await proj('knob'); const c0 = (await st()).cols; await pg.mouse.move(q.x, q.y); await pg.mouse.down(); await pg.mouse.move(q.x + 120, q.y - 40, { steps: 8 }); await pg.mouse.up(); await pg.waitForTimeout(300);
console.log('knob cols', c0, '->', (await st()).cols, 'slider', await pg.locator('input[aria-label=Resolution]').inputValue().catch(()=>'n/a'));
// tour screenshots
await pg.click('.toggle'); await pg.waitForTimeout(500); await pg.getByRole('button', { name: 'Play tour' }).evaluate(e=>e.click()); await pg.click('.toggle');
for (let i = 0; i < 5; i++) { await pg.waitForTimeout(3900); await pg.screenshot({ path: `${out}/tour${i}.png` }); }
await pg.click('.toggle'); await pg.waitForTimeout(500); await pg.getByRole('button', { name: 'Stop tour' }).evaluate(e=>e.click());
// file import: image
const img = path.join(out, 'test.png'); await pg.screenshot({ path: img, clip: { x: 300, y: 100, width: 300, height: 300 } });
await pg.locator('input[type=file]').first().setInputFiles(img); await pg.waitForTimeout(800); console.log('import src', (await st()).source);
await pg.screenshot({ path: `${out}/d3_import.png` });
// tile import
await pg.locator('input[type=file]').nth(1).setInputFiles(img); await pg.waitForTimeout(600); await pg.screenshot({ path: `${out}/d4_tiles.png` });
// idle check: pause animation => loop must stop
await pg.locator('input[type=checkbox]').last().evaluate(e=>e.click()); await pg.waitForTimeout(1500); console.log('idle running', (await st()).running);
console.log('ERRS', errs);
await b.close();
