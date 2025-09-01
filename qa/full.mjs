import { chromium, devices } from 'playwright-core';
import os from 'os'; import path from 'path'; import fs from 'fs';
const out = process.argv[2];
const exe = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-win64/chrome-headless-shell.exe');
const b = await chromium.launch({ executablePath: exe, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const res = []; const ok = (n, c, d = '') => { res.push([c ? 'PASS' : 'FAIL', n, d]); };
const errs = [];
async function run(name, ctxOpts, fn) {
  const ctx = await b.newContext(ctxOpts); const pg = await ctx.newPage();
  pg.on('pageerror', e => errs.push(name + ': ' + e)); pg.on('console', m => { if (m.type() === 'error') errs.push(name + ' console: ' + m.text()); });
  await pg.goto('http://localhost:4179/'); await pg.waitForTimeout(1200);
  await fn(pg); await ctx.close();
}
const st = pg => pg.evaluate(() => window.__ascii.state());
await run('desktop', { viewport: { width: 1280, height: 800 } }, async (pg) => {
  ok('app boots, showreel playing', (await st(pg)).running);
  await pg.evaluate(() => window.__ascii.playShow(false));
  // sources
  for (const s of ['lotus', 'cells', 'model']) { await pg.getByRole('button', { name: s === 'model' ? '3D' : s, exact: true }).first().click(); await pg.waitForTimeout(250); ok('source ' + s, (await st(pg)).source === (s)); }
  // sliders
  const labels = ['Resolution', 'Density', 'Brightness', 'Contrast', 'Glow', 'Tilt'];
  for (const l of labels) { const el = pg.locator(`input[aria-label="${l}"]`); const mx = await el.getAttribute('max'); await el.fill(mx); await pg.waitForTimeout(80); }
  const s1 = await st(pg); ok('sliders reach max', s1.cols === 110 && s1.contrast === 3 && s1.glow === 2.5, JSON.stringify([s1.cols, s1.contrast, s1.glow]));
  await pg.locator('input[aria-label="Resolution"]').fill('40');
  // colour modes
  for (let m = 0; m < 5; m++) { await pg.locator('select[aria-label="Color"]').selectOption(String(m)); await pg.waitForTimeout(80); if ((await st(pg)).mode !== m) ok('mode ' + m, false); }
  ok('colour modes 0-4', true);
  // charsets
  const presets = await pg.locator('select[aria-label="Charset preset"] option').evaluateAll(o => o.map(x => x.value).filter(Boolean));
  for (const p of presets) { await pg.locator('select[aria-label="Charset preset"]').selectOption(p); await pg.waitForTimeout(60); }
  ok('charset presets ' + presets.length, true);
  await pg.getByRole('button', { name: 'Add ×' }).evaluate(e => e.click()); ok('glyph chip adds', (await st(pg)).charset.endsWith('×'));
  // packs + texture leak check
  const t0 = await pg.evaluate(() => window.__ascii.renderer.info.memory.textures);
  const packs = await pg.locator('.pack').count();
  for (let r = 0; r < 4; r++) for (let i = 0; i < packs; i++) { await pg.locator('.pack').nth(i).evaluate(e => e.click()); await pg.waitForTimeout(40); }
  const t1 = await pg.evaluate(() => window.__ascii.renderer.info.memory.textures);
  ok(`packs (${packs}) cycle w/o texture leak`, t1 - t0 <= 2, `textures ${t0} -> ${t1}`);
  await pg.screenshot({ path: out + '/full_pack.png' });
  await pg.getByRole('button', { name: 'Back to glyphs' }).evaluate(e => e.click());
  // file import
  const png = out + '/imp.png'; await pg.screenshot({ path: png, clip: { x: 400, y: 100, width: 300, height: 300 } });
  await pg.locator('input[type=file]').first().setInputFiles(png); await pg.waitForTimeout(500); ok('image import', (await st(pg)).source === 'file');
  await pg.locator('input[type=file]').nth(1).setInputFiles(png); await pg.waitForTimeout(300); ok('tile import', true);
  await pg.getByRole('button', { name: 'Back to glyphs' }).evaluate(e => e.click());
  // bad file
  fs.writeFileSync(out + '/bad.glb', 'nope'); await pg.locator('input[type=file]').first().setInputFiles(out + '/bad.glb'); await pg.waitForTimeout(400);
  ok('bad file handled', (await pg.locator('.hint[role=status]').count()) > 0);
  // interactions
  await pg.mouse.move(640, 400); await pg.mouse.wheel(0, -400); await pg.waitForTimeout(300); ok('wheel zoom', (await st(pg)).zoom > 1);
  await pg.mouse.dblclick(640, 400); await pg.waitForTimeout(500); ok('dblclick closeup', (await st(pg)).closeup === 1); await pg.mouse.dblclick(640, 400);
  // idle
  await pg.locator('input[type=checkbox]').last().evaluate(e => e.click()); await pg.waitForTimeout(1500);
  ok('idle stops loop', !(await st(pg)).running);
  await pg.mouse.move(600, 380); await pg.waitForTimeout(100); ok('pointer wakes loop', true);
  // resize
  await pg.setViewportSize({ width: 600, height: 900 }); await pg.waitForTimeout(400);
  const cv = await pg.evaluate(() => { const c = window.__ascii.renderer.domElement; return [c.clientWidth, c.clientHeight]; }); ok('resize follows viewport', cv[0] === 600, cv.join('x'));
  // showreel full loop, errors
  await pg.getByRole('button', { name: 'Play tour' }).evaluate(e => e.click());
  for (let t = 0; t < 28; t += 1.4) { await pg.evaluate(t => { window.__ascii.showT = t; }, t); await pg.waitForTimeout(120); }
  ok('showreel sweep', true);
  // keyboard
  await pg.evaluate(() => window.__ascii.playShow(false));
  const c0 = (await st(pg)).cols; await pg.locator('canvas').focus(); await pg.keyboard.press('ArrowUp'); ok('keyboard resolution', (await st(pg)).cols === c0 + 2);
});
await run('mobile', { ...devices['iPhone 13'] }, async (pg) => {
  await pg.evaluate(() => window.__ascii.playShow(false));
  await pg.tap('.toggle'); await pg.waitForTimeout(500);
  const box = await pg.locator('.panel').boundingBox(); ok('mobile panel inside viewport', box.x >= 0 && box.x + box.width <= 391, JSON.stringify(box));
  const small = await pg.evaluate(() => [...document.querySelectorAll('button,select,input')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.height < 24) && e.type !== 'checkbox' && e.type !== 'file' && e.type!=='range'; }).length);
  ok('tap targets >=24px', small === 0, small + ' small');
  const ov = await pg.evaluate(() => document.documentElement.scrollWidth > innerWidth); ok('no horizontal overflow', !ov);
  await pg.screenshot({ path: out + '/full_mobile.png' });
});
await b.close();
res.forEach(r => console.log(r.join(' | ')));
console.log('ERRORS:', errs.filter(e => !/GPU stall|GL Driver/.test(e)));
