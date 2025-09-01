import { chromium } from 'playwright-core';
import os from 'os'; import path from 'path';
const out = process.argv[2];
const exe = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-win64/chrome-headless-shell.exe');
const b = await chromium.launch({ executablePath: exe, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await (await b.newContext({ viewport: { width: 420, height: 560 } })).newPage();
const errs = []; pg.on('pageerror', e => errs.push(String(e)));
await pg.goto('http://localhost:5173/'); await pg.waitForTimeout(800);
let i = 0;
for (const id of ['bricks','weave','grid','diamonds','scales','chevron']) {
  await pg.evaluate((id) => { const e = window.__ascii; e.playShow(false); e.setParams({ cols: 12, mode: 4 }); e.usePack(id); }, id);
  await pg.waitForTimeout(500); await pg.screenshot({ path: `${out}/p${i++}.png` });
}
console.log(errs); await b.close();
