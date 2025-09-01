import { chromium, devices } from 'playwright-core';
import os from 'os'; import path from 'path';
const out = process.argv[2];
const exe = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-win64/chrome-headless-shell.exe');
const b = await chromium.launch({ executablePath: exe, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ ...devices['iPhone 13'], hasTouch: true });
const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(String(e)));
await pg.goto('http://localhost:5173/'); await pg.waitForTimeout(1500);
await pg.screenshot({ path: `${out}/m1.png` });
const cdp = await ctx.newCDPSession(pg);
const tp = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
await tp('touchStart', [{ x: 150, y: 400 }]); for (let i = 1; i <= 8; i++) await tp('touchMove', [{ x: 150 + i * 12, y: 400 + i * 4 }]); await pg.screenshot({ path: `${out}/m2_drag.png` }); await tp('touchEnd', []);
// pinch zoom
await tp('touchStart', [{ x: 120, y: 400 }, { x: 270, y: 400 }]); for (let i = 1; i <= 6; i++) await tp('touchMove', [{ x: 120 - i * 8, y: 400 }, { x: 270 + i * 8, y: 400 }]); await tp('touchEnd', []);
await pg.waitForTimeout(500);
console.log(JSON.stringify(await pg.evaluate(() => window.__ascii.state())));
await pg.tap('.toggle'); await pg.waitForTimeout(500); await pg.screenshot({ path: `${out}/m3_panel.png` });
console.log('ERRS', errs);
await b.close();
