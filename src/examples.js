// Example orders, so the baker's page is never empty. Each day always gets the same ones.
import { DESIGNS } from './designs.js';
import { fromKey, isOpen, now, timesFor, AREAS, FLAVOURS } from './data.js';
import { rand } from './cake/surface.js';
const NAMES = ['Priya', 'Callum', 'Marta', 'Dev', 'Aoife', 'Tom', 'Ngozi', 'Hannah', 'Yusuf', 'Bethan', 'Leo', 'Farah', 'Ivy', 'Mateusz', 'Grace', 'Sam', 'Keiko', 'Owen'];
const NOTES = ['It is a surprise, so please don’t ring the house.', 'The daisies are the important bit.', 'Could the box have a window?', 'Please leave the candles off, I have my own.', 'My son drew it first. This is close enough.', 'Going on a train, so a tight box please.', '', '', '', '', ''];
const TOP = ['Happy Birthday', 'Well done', 'Good luck', 'Welcome home', 'Happy Birthday'];
const days = {};
export function examplesOn(k) {
  if (import.meta.env.DEV && globalThis.freshcoatExamples) return globalThis.freshcoatExamples(k);
  if (days[k]) return days[k]; const d = fromKey(k); if (!isOpen(d)) return days[k] = [];
  const n = Number(k.replace(/-/g, '')), r = rand(n), left = Math.round((d - now().day) / 864e5), many = [2, 3, 0, 6, 3, 5, 1, 4][n * 7 % 8], times = timesFor(d);
  return days[k] = Array.from({ length: many }, (_, i) => {
    const x = DESIGNS[Math.floor(r() * DESIGNS.length)], name = NAMES[Math.floor(r() * NAMES.length)], size = x.design.tiers > 1 ? x.design.size : [6, 7, 8, 9][Math.floor(r() * 4)], flavour = r() < 0.5 ? x.design.flavour : FLAVOURS[Math.floor(r() * 6)].id, words = `${TOP[Math.floor(r() * TOP.length)]} ${NAMES[Math.floor(r() * NAMES.length)]}`;
    const design = { ...x.design, size, flavour, len: Math.round(x.design.len * size / x.design.size), items: x.id === 'roses-for-nan' ? x.design.items.map((t) => t.k === 'text' ? { ...t, text: words } : t) : x.design.items }, deliver = r() < 0.3, all = r(), allergies = all < 0.12 ? ['peanuts'] : all < 0.2 && flavour !== 'pistachio' && flavour !== 'carrot' ? ['nuts'] : all < 0.25 && flavour !== 'sesame' ? ['sesame'] : [];
    return { id: `FC-${k.slice(5).replace('-', '')}${i + 1}`, example: true, date: k, time: times[Math.floor(r() * times.length)], how: deliver ? 'deliver' : 'collect', area: deliver ? AREAS[Math.floor(r() * 8)] : '', name, allergies, note: NOTES[Math.floor(r() * NOTES.length)], cakes: [{ design, name: x.name, img: `cakes/${x.id}.webp` }], status: left <= 0 ? 'ready' : left === 1 ? 'baking' : left < 4 ? 'accepted' : 'new' };
  }).sort((a, b) => a.time - b.time);
}
