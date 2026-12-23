// What this device remembers: the design in progress, the basket and the test orders. Nothing leaves the browser.
import { priceOf, key, plus, now, isOpen, A_DAY, fromKey, long } from './data.js';
import { examplesOn } from './examples.js';
const P = import.meta.env.DEV && globalThis.freshcoatData || 'freshcoat.'; // test data has its own shelf
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(P + k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(P + k, JSON.stringify(v)); return true; } catch { return false; } };
const real = (d) => d && [6, 7, 8, 9, 10].includes(d.size) && Array.isArray(d.items) ? d : null;
/** Two cakes never share a name: the second “Your own design” becomes “Your own design 2”. */
const unique = (name, others) => { const has = (x) => others.some((b) => b.name === x); if (!has(name)) return name; const base = name.replace(/ \d+$/, ''); let i = 2; while (has(`${base} ${i}`)) i++; return `${base} ${i}`; };
export const store = {
  get design() { return real(read('design', null)); }, set design(d) { write('design', d); }, keep(d) { return write('design', d); },
  get basket() { return read('basket', []).filter((b) => real(b.design)); },
  /** Puts a cake in the basket, or replaces the one being edited. Returns false when the device has no room left. */
  add(design, name, img, id = null) { const b = this.basket, i = b.findIndex((x) => x.id === id); name = unique(name, b.filter((x) => x.id !== id)); const item = { id: i < 0 ? Date.now().toString(36) : id, design, name, img }; if (i < 0) b.push(item); else b[i] = item; const ok = write('basket', b); count(); return ok ? item.id : false; },
  rename(id, name) { const b = this.basket, x = b.find((x) => x.id === id); if (x) { x.name = unique(name, b.filter((y) => y !== x)); write('basket', b); } },
  remove(id) { write('basket', this.basket.filter((b) => b.id !== id)); count(); }, empty() { write('basket', []); count(); },
  get orders() { return read('orders', []); }, order(id) { return this.orders.find((o) => o.id === id); },
  place(o) { const all = this.orders, id = 'FC-' + (1001 + all.length); all.push({ ...o, id, placed: Date.now(), status: 'new' }); return write('orders', all) ? id : false; },
  /** Each cake in an order has its own status. */
  status(o, n = 0) { const s = read('status', {}); return s[`${o.id}/${n}`] ?? s[o.id] ?? o.status; }, mark(o, n, v) { write('status', { ...read('status', {}), [`${o.id}/${n}`]: v }); },
  get draft() { return read('draft', {}); }, set draft(d) { write('draft', d); },
};
export const totalOf = (list) => list.reduce((s, b) => s + priceOf(b.design).total, 0);
export const ordersOn = (k) => [...examplesOn(k), ...store.orders.filter((o) => o.date === k)].sort((a, b) => a.time - b.time);
export const slotsOn = (d) => isOpen(d) ? Math.max(0, A_DAY - ordersOn(key(d)).reduce((n, o) => n + o.cakes.length, 0)) : 0;
/** The first day with room for this many cakes and at least this much notice. */
export function nextFree(notice = 2, cakes = 1) { const { day } = now(); for (let i = notice; i < 90; i++) { const d = plus(day, i); if (slotsOn(d) >= cakes) return d; } return null; }
export const freeText = (notice, cakes) => { const d = nextFree(notice, cakes); return d ? long(d) : 'none in the next three months'; };
export function count() { const n = store.basket.length; for (const e of document.querySelectorAll('[data-count]')) { e.hidden = !n; e.textContent = n; e.parentElement.setAttribute('aria-label', n ? `Basket, ${n} ${n === 1 ? 'cake' : 'cakes'}` : 'Basket, empty'); } }
export { fromKey };
