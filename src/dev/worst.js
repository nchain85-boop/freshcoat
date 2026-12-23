// Development only (vite serve): awkward but realistic data, and the switch at the bottom of the page.
// ?data=worst|empty|one|full|demo. Each state keeps its own saved data, so your real designs and orders are never touched.
import { DESIGNS } from '../designs.js';
import { ALLERGENS, TOPPINGS, isOpen, key, now, plus, timesFor, fromKey } from '../data.js';
const STATES = [['demo', 'Demo data'], ['worst', 'Worst case'], ['empty', 'Empty'], ['one', 'One'], ['full', 'Full diary']], q = new URLSearchParams(location.search);
const state = q.get('data') ?? sessionStorage.getItem('freshcoat-state') ?? 'demo', P = state === 'demo' ? 'freshcoat.' : `freshcoat-${state}.`; sessionStorage.setItem('freshcoat-state', state);
const save = (k, v) => localStorage.setItem(P + k, JSON.stringify(v)), of = (id) => structuredClone(DESIGNS.find((d) => d.id === id).design), pic = (id) => `cakes/${id}.webp`, all = ALLERGENS.map((a) => a.id);
const open = []; for (let i = 1; open.length < 80; i++) { const d = plus(now().day, i); if (isOpen(d)) open.push(key(d)); }
const words = (s, at = 'top') => ({ k: 'text', text: s, at, c: 7, w: 13, t: 0 }), ring = (o, n, p, t = 0) => Array.from({ length: n }, (_, i) => ({ k: 'rest', o, t, p: Math.round(p * 2000), th: Math.round(i / n * 12566), spin: i * 37 }));

const small = { ...of('first-coat'), items: [...of('first-coat').items.filter((i) => i.k === 'border'), words('Happy 40th Birthday Alexandra & Chris T.'), words('Congratulations on your new job, Oluwas!', 'front')] };
const grand = { size: 10, tiers: 2, flavour: 'pistachio', coat: 5, len: 612, items: [...of('the-extension').items.filter((i) => i.k === 'border'), ...ring('strawberry', 18, 0.9), ...ring('raspberry', 24, 0.78), ...ring('daisy', 8, 0.72, 1), ...ring('candle', 9, 0.4, 1), { k: 'rest', o: 'sprinkles', t: 1, p: 100, th: 0, spin: 3 }, { k: 'rest', o: 'strands', t: 1, p: 300, th: 5000, spin: 3 }] };
const NOTE = 'Hi! Three things:\n\n1. Grandad is allergic to strawberries, so none on his side please\n2. The photo is here: https://example.com/albums/family/2026/christmas/IMG_20261221_183022_HDR_portrait_edited.HEIC?shared=true\n3. Ring the second bell, the first one is broken\n\nThank you so much, we can’t wait to see it!!'.slice(0, 300);
const cake = (id, design, name, img) => ({ id, design, name, img }), own = 'Your own design';
const order = (n, date, name, more = {}) => ({ id: `FC-${1000 + n}`, date, time: timesFor(fromKey(date))[0], how: 'collect', area: '', name, allergies: [], clash: [], note: '', cakes: [cake('a', of('roses-for-nan'), 'Roses for Nan', pic('roses-for-nan'))], total: 72, placed: 1, status: 'new', ...more });
let past = plus(now().day, -1); while (!isOpen(past)) past = plus(past, -1); let old = plus(now().day, -40); while (!isOpen(old)) old = plus(old, -1);

const data = {
  worst: () => { save('design', small); save('basket', [cake('w1', small, own, pic('first-coat')), cake('w2', grand, own + ' 2', pic('the-extension')), cake('w3', of('still-drying'), 'Strawberry Gloss, your way', pic('still-drying'))]);
    save('draft', { how: 'deliver', area: 'BS8', allergy: 'yes', list: all, other: 'Strawberries and kiwi', name: 'Christopher Alexander Montgome', note: NOTE });
    save('orders', [order(1, key(old), 'Dana', { note: 'Collected weeks ago' }), order(2, open[0], 'Christopher Alexander Montgome', { note: NOTE, allergies: all, other: 'Strawberries and kiwi', clash: ['gluten', 'eggs', 'milk', 'nuts', 'soya'], how: 'deliver', area: 'BS8', total: 511.2, cakes: [cake('a', grand, own, pic('the-extension')), cake('b', small, own + ' 2', pic('first-coat')), cake('c', of('colour-chart'), 'Colour Chart, your way', pic('colour-chart'))] }), order(3, open[1], 'J'), order(4, open[3], '王秀英', { other: 'Latex' }), order(5, open[4], 'Đặng Thị Ngọc Hân', { allergies: ['sulphites', 'nuts'] }), order(6, open[2], 'نور الهدى'), order(7, open[5], '🦊 Fox', { note: '<b>Bold</b> & "quotes"' }), order(8, open[7], 'Seán O’Brien-Ó Súilleabháin')]); },
  empty: () => { save('orders', []); save('basket', []); }, one: () => { save('basket', [cake('o1', { size: 6, tiers: 1, flavour: 'vanilla', coat: 0, len: 1, items: ring('strawberry', 1, 0) }, own, pic('first-coat'))]); save('orders', [order(1, open[0], 'Jo')]); },
  full: () => { save('basket', Array.from({ length: 6 }, (_, i) => cake('f' + i, i % 2 ? grand : of(DESIGNS[i].id), i % 2 ? own : DESIGNS[i].name, pic(i % 2 ? 'the-extension' : DESIGNS[i].id)))); save('orders', open.slice(0, 40).map((k, i) => order(i + 1, k, 'Sam'))); },
};
if (state !== 'demo') { globalThis.freshcoatData = P; if (q.has('data') || !localStorage.getItem(P + 'seeded')) { for (const k of Object.keys(localStorage)) if (k.startsWith(P)) localStorage.removeItem(k); data[state]?.(); save('seeded', 1); } }
// The made-up diary: none, one a week ahead, or six cakes booked every open day. "Full" books the days themselves, so it also covers the studio's next free day.
if (state === 'empty') globalThis.freshcoatExamples = () => []; if (state === 'one') globalThis.freshcoatExamples = () => [];
if (state === 'full') globalThis.freshcoatExamples = (k) => isOpen(fromKey(k)) ? Array.from({ length: 6 }, (_, i) => ({ ...order(900 + i, k, ['Priya', 'Tom', 'Aoife', 'Leo', 'Ivy', 'Dev'][i]), id: `FC-${k.slice(5).replace('-', '')}${i + 1}`, example: true })) : [];

const bar = document.createElement('div'); bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Test data'); bar.id = 'test-data'; bar.style.cssText = 'position:fixed;left:50%;bottom:8px;translate:-50%;z-index:99;display:flex;gap:2px;padding:3px;background:#d6d6d6;border-radius:99px;font:500 12px/1 system-ui;white-space:nowrap';
bar.innerHTML = STATES.map(([k, n]) => `<button type="button" data-s="${k}" aria-pressed="${k === state}" style="border:0;border-radius:99px;padding:8px 10px;font:inherit;color:#222;cursor:pointer;background:${k === state ? '#fff' : 'none'}">${n}</button>`).join('');
bar.onclick = (e) => { const s = e.target.dataset.s; if (!s) return; const u = new URL(location.href); u.search = ''; u.searchParams.set('data', s); location.href = u; }; if (q.has('data') || state !== 'demo') document.body.append(bar);
const style = document.createElement('style'); style.textContent = '@media print{#test-data{display:none!important}}'; document.head.append(style);
