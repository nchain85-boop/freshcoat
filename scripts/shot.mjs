// node scripts/shot.mjs <url or path> <out> [w] [h] [full]
import { open, U, sleep } from './lib.mjs';
const [, , url, out, w = 1280, h = 800, full] = process.argv, b = await open(), p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +w < 600 ? 2 : 1, isMobile: +w < 600, hasTouch: +w < 600 });
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.type(), m.text().slice(0, 1500))); p.on('pageerror', (e) => console.log('PAGEERROR', e.stack.slice(0, 600)));
await p.goto(/^(http|file)/.test(url) ? url : U + url, { waitUntil: 'load' }); await sleep(2500); await p.screenshot({ path: out, fullPage: !!full }); await b.close();
