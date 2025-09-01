import { chromium } from 'playwright-core';
import os from 'os'; import path from 'path';
const out = process.argv[2];
const exe = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-win64/chrome-headless-shell.exe');
const b = await chromium.launch({ executablePath: exe, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await (await b.newContext({ viewport: { width: 360, height: 640 } })).newPage();
const errs = []; pg.on('pageerror', e => errs.push(String(e)));
await pg.goto('http://localhost:5173/');
// deterministic: step the show clock manually
await pg.waitForTimeout(800);
for (let i = 0; i < 24; i++) {
  await pg.evaluate((t) => { const e = window.__ascii; e.showT = t; }, i * 1.15 + 0.3);
  await pg.waitForTimeout(350);
  await pg.screenshot({ path: `${out}/s${String(i).padStart(2, '0')}.png` });
}
console.log('ERRS', errs); await b.close();
