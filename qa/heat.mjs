import { chromium } from 'playwright-core';
import os from 'os'; import path from 'path';
const exe = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-win64/chrome-headless-shell.exe');
const b = await chromium.launch({ executablePath: exe, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await (await b.newContext({ viewport: { width: 540, height: 800 } })).newPage();
await pg.goto('http://localhost:5173/'); await pg.waitForTimeout(800);
await pg.evaluate(() => { window.__ascii.showT = 12.2; }); await pg.waitForTimeout(500);
await pg.screenshot({ path: process.argv[2] }); await b.close();
