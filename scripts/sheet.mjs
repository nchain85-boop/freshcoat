// A contact sheet: node scripts/sheet.mjs out.png columns width file...
import { readFileSync } from 'node:fs'; import { open } from './lib.mjs';
const [, , out, cols, w, ...files] = process.argv, b = await open(), p = await b.newPage({ viewport: { width: cols * w, height: 300 } });
await p.setContent(`<body style="margin:0;background:#c6d98b;display:grid;grid-template-columns:repeat(${cols},1fr);gap:4px;align-items:center;font:12px sans-serif">` + files.map((f) => `<div><img style="width:100%;display:block" src="data:image/${f.split('.').pop().replace('jpg', 'jpeg')};base64,${readFileSync(f, 'base64')}"></div>`).join('')); await p.evaluate(() => Promise.all([...document.images].map((i) => i.decode()))); await p.screenshot({ path: out, fullPage: true }); await b.close();
