import { chromium } from 'playwright-core';
import os from 'os'; import path from 'path';
const exe = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-win64/chrome-headless-shell.exe');
const b = await chromium.launch({ executablePath: exe, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await b.newPage(); pg.on('pageerror', e => console.log('PAGEERR', String(e).slice(0,400))); pg.on('console', m => console.log(m.type(), m.text().slice(0,300)));
await pg.goto('http://localhost:4179/'); await pg.waitForTimeout(1500); console.log(await pg.evaluate(() => [typeof window.__ascii, !!document.querySelector('canvas'), document.querySelector('.stage')?.children.length, Object.keys(window).filter(k=>k.startsWith('__'))]));
await b.close();
