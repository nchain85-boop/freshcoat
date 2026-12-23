// Everything the bakery sells and how it works, in one place. All of it is invented.
export const CREAMS = [
  ['Primer White', '#fffdf7'], ['Butter', '#f8e2a0'], ['Pistachio', '#b9cd84'], ['Strawberry Milk', '#f5bab6'], ['Matcha', '#83994a'], ['Blackcurrant', '#6d3a66'],
  ['Apricot Undercoat', '#f4b27c'], ['Cherry Gloss', '#ab1a35'], ['Cornflower', '#8fa8da'], ['Cocoa Stain', '#6a412f'], ['Caramel Varnish', '#cf9857'], ['Wet Slate', '#53545c'],
].map(([name, hex], i) => ({ i, no: String(i + 1).padStart(2, '0'), name, hex }));

export const ALLERGENS = [['celery', 'Celery'], ['gluten', 'Cereals containing gluten'], ['crustaceans', 'Crustaceans'], ['eggs', 'Eggs'], ['fish', 'Fish'], ['lupin', 'Lupin'], ['milk', 'Milk'], ['molluscs', 'Molluscs'], ['mustard', 'Mustard'], ['nuts', 'Tree nuts'], ['peanuts', 'Peanuts'], ['sesame', 'Sesame'], ['soya', 'Soya'], ['sulphites', 'Sulphur dioxide and sulphites']].map(([id, name]) => ({ id, name }));
export const allergen = (id) => ALLERGENS.find((a) => a.id === id).name;

const f = (id, name, extra, has, line, under, parts, cut) => ({ id, name, extra, has, line, under, parts, cut });
/** cut: sponge colour, then what goes between the layers, then the coat and what sits on top. */
export const FLAVOURS = [
  f('vanilla', 'Vanilla and strawberry jam', 0, ['gluten', 'eggs', 'milk'], 'The white wall. Goes with everything.', 'Vanilla sponge, strawberry jam, vanilla cream', 'Wheat flour, butter, eggs, sugar, milk, strawberries, vanilla.', { sponge: '#f1cf8d', fill: ['jam', '#a5162c', 'cream', '#fbf3e2'], coat: 0, top: 'strawberry' }),
  f('chocolate', 'Chocolate and cherry', 4, ['gluten', 'eggs', 'milk', 'soya'], 'Dark, and takes two coats of cherries.', 'Cocoa sponge, sour cherries, chocolate cream', 'Wheat flour, butter, eggs, sugar, milk, cocoa, dark chocolate (soya), cherries.', { sponge: '#4f2b1c', fill: ['jam', '#5a0718', 'cream', '#7c4f3a'], coat: 9, top: 'cherry' }),
  f('lemon', 'Lemon curd', 2, ['gluten', 'eggs', 'milk'], 'Sharp enough to strip paint. In a good way.', 'Lemon sponge, lemon curd, lemon cream', 'Wheat flour, butter, eggs, sugar, milk, lemons.', { sponge: '#f5da86', fill: ['jam', '#f2b705', 'cream', '#fbf0c4'], coat: 1, top: 'daisy' }),
  f('pistachio', 'Pistachio and raspberry', 6, ['gluten', 'eggs', 'milk', 'nuts'], 'Yes, it matches the walls.', 'Pistachio sponge, raspberries, pistachio cream', 'Wheat flour, butter, eggs, sugar, milk, pistachios, almonds, raspberries.', { sponge: '#b5b86a', fill: ['jam', '#b3123c', 'cream', '#cfdca0'], coat: 2, top: 'raspberry' }),
  f('carrot', 'Carrot and walnut', 3, ['gluten', 'eggs', 'milk', 'nuts'], 'Counts as a vegetable if nobody checks.', 'Carrot and walnut sponge, soft cheese cream', 'Wheat flour, eggs, rapeseed oil, sugar, carrots, walnuts, soft cheese, cinnamon.', { sponge: '#b8692a', fill: ['cream', '#fbf1dd', 'cream', '#fbf1dd'], coat: 0, top: 'viola' }),
  f('sesame', 'Black sesame and honey', 5, ['gluten', 'eggs', 'milk', 'sesame'], 'Looks like wet cement. Tastes like toast and honey.', 'Black sesame sponge, honey, sesame cream', 'Wheat flour, butter, eggs, sugar, milk, black sesame seeds, honey.', { sponge: '#605b59', fill: ['jam', '#d58a12', 'cream', '#d9d3c6'], coat: 11, top: 'blueberry' }),
];
export const flavourOf = (id) => FLAVOURS.find((x) => x.id === id) ?? FLAVOURS[0];

export const SIZES = [6, 7, 8, 9, 10], SERVES = { 6: 10, 7: 14, 8: 20, 9: 26, 10: 34 }, TOP_SERVES = { 4: 5, 5: 7, 6: 10 };
const BASE = { 6: 42, 7: 52, 8: 64, 9: 78, 10: 94 };
export const TOPPINGS = [
  { id: 'strawberry', name: 'Strawberry', many: 'strawberries', price: 0.8, has: [], kind: 'Fruit' }, { id: 'raspberry', name: 'Raspberry', many: 'raspberries', price: 0.4, has: [], kind: 'Fruit' }, { id: 'blueberry', name: 'Blueberry', many: 'blueberries', price: 0.3, has: [], kind: 'Fruit' }, { id: 'cherry', name: 'Cherry', many: 'cherries', price: 0.8, has: [], kind: 'Fruit' },
  { id: 'daisy', name: 'Daisy', many: 'daisies', price: 1.2, has: [], kind: 'Edible flowers' }, { id: 'viola', name: 'Viola', many: 'violas', price: 1.2, has: [], kind: 'Edible flowers' },
  { id: 'sprinkles', name: 'Sprinkles', many: 'handfuls of sprinkles', one: 'handful of sprinkles', price: 1, has: ['gluten'], kind: 'Sprinkles' }, { id: 'strands', name: 'Chocolate strands', many: 'handfuls of chocolate strands', one: 'handful of chocolate strands', price: 1, has: ['milk', 'soya'], kind: 'Sprinkles' },
  { id: 'candle', name: 'Candle', many: 'candles', price: 0.5, has: [], kind: 'Candles' },
];
export const toppingOf = (id) => TOPPINGS.find((x) => x.id === id);
export const countOf = (id, n) => { const t = toppingOf(id); return n === 1 ? `1 ${t.one ?? t.name.toLowerCase()}` : `${n} ${t.many}`; };
export const money = (n) => { n = Math.round(n * 100) / 100; return '£' + n.toLocaleString('en-GB', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2 }); };
/** a, b and c */
export const listed = (l) => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`;
/** Allergens as they read in a sentence. Every flour here is wheat. */
export const said = (ids) => listed(ids.map((a) => a === 'gluten' ? 'wheat (gluten)' : allergen(a).toLowerCase()));

const FREE = 50;
export const PIPING = `First ${FREE} inches of piping included, then £1.50 for every 10 inches`;
export const tally = (d) => { const n = {}; for (const i of d.items) if (i.k === 'rest') n[i.o] = (n[i.o] ?? 0) + 1; return n; };
/** The price of a design, line by line. d.len is the inches of cream piped on it. */
export function priceOf(d) {
  const fl = flavourOf(d.flavour), lines = [[`${d.size} inch cake, one tier`, BASE[d.size]]]; if (d.tiers > 1) lines.push(['Second tier', 38]); if (fl.extra) lines.push([`${fl.name} sponge`, fl.extra * d.tiers]);
  const len = Math.round(d.len ?? 0), over = Math.ceil(Math.max(0, len - FREE) / 10) * 1.5; if (len) lines.push([over ? `Piping, ${len} inches (first ${FREE} included)` : `Piping, ${len} inches (included)`, over]);
  const n = tally(d); for (const t of TOPPINGS) if (n[t.id]) lines.push([countOf(t.id, n[t.id]).replace(/^\d+ (.)/, (m, c) => m.replace(c, c)), n[t.id] * t.price]);
  return { lines, total: Math.round(lines.reduce((s, l) => s + l[1], 0) * 100) / 100 };
}
export const holds = (d) => [...new Set([...flavourOf(d.flavour).has, ...Object.keys(tally(d)).flatMap((k) => toppingOf(k).has)])].sort((a, b) => allergen(a).localeCompare(allergen(b)));
export const topOf = (size) => Math.max(4, size - 3 - (size > 9 ? 1 : 0));
export const servesOf = (d) => SERVES[d.size] + (d.tiers > 1 ? TOP_SERVES[topOf(d.size)] : 0);
export const sizeText = (d) => d.tiers > 1 ? `Two tiers, ${d.size} and ${topOf(d.size)} inch` : `One tier, ${d.size} inch`;
export const creamsOf = (d) => [...new Set([d.coat, ...d.items.filter((i) => i.c != null).map((i) => i.c)])];
export const wordsOn = (d) => d.items.filter((i) => i.k === 'text').map((i) => i.text);

/* ---------- opening times and the baking diary ---------- */
export const PLACE = { street: '14 Emulsion Row', town: 'Bristol', phone: '0117 496 0142' };
/** Minutes after midnight, 0 is Sunday. */
export const HOURS = { 0: null, 1: null, 2: [540, 1020], 3: [540, 1020], 4: [540, 1020], 5: [540, 1080], 6: [540, 960] };
export const A_DAY = 6, DELIVERY = 8, AREAS = ['BS1', 'BS2', 'BS3', 'BS4', 'BS5', 'BS6', 'BS7', 'BS8'];
export const noticeOf = (d) => d.tiers > 1 ? 5 : 2;
const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const key = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const fromKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const plus = (d, n) => { const x = new Date(d); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() + n); return x; };
export const long = (d) => `${DAY[d.getDay()]} ${d.getDate()} ${MONTH[d.getMonth()]}`, short = (d) => `${DAY[d.getDay()].slice(0, 3)} ${d.getDate()} ${MONTH[d.getMonth()].slice(0, 3)}`, monthOf = (d) => `${MONTH[d.getMonth()]} ${d.getFullYear()}`;
export const clock = (m) => { const h = Math.floor(m / 60), q = m % 60; return (h % 12 || 12) + (q ? ':' + String(q).padStart(2, '0') : '') + (h < 12 ? 'am' : 'pm'); };
/** The shop is shut on Sundays, Mondays, Christmas, Boxing Day and New Year's Day. */
export const isOpen = (d) => !!HOURS[d.getDay()] && !['12-25', '12-26', '01-01'].includes(key(d).slice(5));
/** The date and time in Bristol, wherever the visitor is. */
export const now = (at = new Date()) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(at).map((x) => [x.type, Number(x.value)])); return { day: new Date(p.year, p.month - 1, p.day, 12), min: p.hour * 60 + p.minute }; };
export function openLine(at) { const { day, min } = now(at), h = HOURS[day.getDay()]; if (isOpen(day) && min >= h[0] && min < h[1]) return `Open today until ${clock(h[1])}`; for (let i = 0; i < 9; i++) { const d = plus(day, i); if (isOpen(d) && (i || min < HOURS[d.getDay()][0])) return `Closed now, opens ${i === 0 ? 'today' : i === 1 ? 'tomorrow' : DAY[d.getDay()]} at ${clock(HOURS[d.getDay()][0])}`; } return 'Closed'; }
export const timesFor = (d) => { const [a, b] = HOURS[d.getDay()], out = []; for (let m = a + 60; m <= b - 60; m += 60) out.push(m); return out; };
