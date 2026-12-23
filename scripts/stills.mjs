// Renders the site's pictures into public/: node scripts/stills.mjs [home|cakes|flavours|rest|bits|lengths] ...  Each kind runs on its own page, side by side.
import { mkdirSync, writeFileSync } from 'node:fs'; import { open, U } from './lib.mjs';
const kinds = process.argv.slice(2).length ? process.argv.slice(2) : ['home', 'coats', 'cakes', 'flavours', 'rest', 'bits'], N = +(process.env.N ?? 96), b = await open(), range = [...Array(12).keys()];
const LIST = {
  home: [['home/hero', 'villa(N)'], ['home/hero-m', 'villa(N,{w:390,h:430,ratio:2.2,look:[.4,3.6,0],dist:64,fov:19})'], ['home/strokes', 'strokes(N)'], ['home/turn', 'turn(N)'], ['home/strokes-s', 'strokes(N,.62)']],
  coats: range.map((i) => ['home/coat-' + (i + 1), `coat(N,${i},{ratio:1.15})`]),
  cakes: [['first-coat', '{zoom:.86}'], ['strawberry-gloss', '{}'], ['still-drying', '{pol:58}'], ['hedge-trimmer', '{zoom:.95}'], ['colour-chart', '{pol:58}'], ['roses-for-nan', '{pol:52}'], ['last-light', '{az:-.2,up:.7,zoom:.92}'], ['the-extension', '{az:.17}']].map(([id, o]) => ['cakes/' + id, `design(N,'${id}',${o})`]),
  flavours: ['vanilla', 'chocolate', 'lemon', 'pistachio', 'carrot', 'sesame'].map((id) => ['flavours/' + id, `slice(N,'${id}')`]),
  rest: [['bits/tins', 'tins(N)'], ['bits/bare', 'bare(N)']],
  bits: [...['round', 'star', 'petal', 'leaf', 'ruffle'].map((k) => ['bits/nozzle-' + k, `nozzle(N,'${k}')`]), ...['shells', 'stars', 'pearls', 'rope', 'ruffle', 'leaves'].map((k) => ['bits/border-' + k, `edge(N,'${k}')`]), ...['strawberry', 'raspberry', 'blueberry', 'cherry', 'daisy', 'viola', 'candle', 'sprinkles', 'strands'].map((k) => ['bits/' + k, `bit(N,'${k}')`])],
};
await Promise.all(kinds.map(async (k) => { const p = await b.newPage({ viewport: { width: 1500, height: 950 } }); p.on('pageerror', (e) => console.log(k, 'ERROR', e.stack.slice(0, 500))); p.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && console.log(k, m.text().slice(0, 500))); await p.goto(U + 'stills.html'); await p.waitForFunction(() => window.ready, null, { timeout: 20000 });
  if (k === 'lengths') { const r = await p.evaluate(() => lengths()); writeFileSync('src/designs.json', JSON.stringify(r)); console.log(r); return; } let kb = 0;
  for (const [f, call] of LIST[k]) { const s = await p.evaluate(`stills.${call.replace('N', N)}`), d = Buffer.from(s.split(',')[1], 'base64'); mkdirSync('public/' + f.split('/')[0], { recursive: true }); writeFileSync('public/' + f + '.webp', d); kb += d.length / 1024; } console.log(k, LIST[k].length, 'pictures', Math.round(kb), 'KB'); })); await b.close();
