// Small helpers every page uses.
import { count } from './store.js';
import { CREAMS } from './data.js';
export const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)];
/** Text made safe to put in HTML. */
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
/** Keeps a customer's line breaks, but never more than one empty line. */
export const tight = (s) => String(s ?? '').replace(/\r/g, '').replace(/\n\s*\n+/g, '\n\n').trim();
export const on = (e, n, f) => e.addEventListener(n, f);
export const chip = (c, pressed) => `<button type="button" class="chip" data-c="${c.i}" aria-pressed="${!!pressed}" style="--c:${c.hex};--i:${c.i}"><i></i><b>${c.no}</b><span>${c.name}</span></button>`;
/** Ink or white, whichever reads better on this colour. */
export const inkOn = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), l = 0.2126 * r + 0.7152 * g + 0.0722 * b; return (l + 0.05) / 0.0655 > 1.05 / (l + 0.05) ? '#14241f' : '#ffffff'; };
export const creamList = (ids) => ids.map((i) => `<span class="cream"><i style="--c:${CREAMS[i].hex}"></i>${CREAMS[i].no} ${CREAMS[i].name}</span>`).join('');
count(); addEventListener('storage', count); addEventListener('pageshow', count);
