// Turns the EMS Readability single-line font (SIL Open Font License, Sheldon B. Michaels and Windell H. Oskay) into centre lines the cream can follow.
import { readFileSync, writeFileSync } from 'node:fs';
const x = readFileSync(`node_modules/hersheytext/svg_fonts/${process.argv[2] ?? 'EMSReadability'}.svg`, 'utf8'), out = {}, dec = (s) => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/&#(\d+);/g, (_, h) => String.fromCharCode(+h)).replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const keep = /^[ -~£éèêëáàâäçñóòôöúùûüíìîïÉÈÁÀÇÑÓÖÜ’‘“”–]$/;
for (const m of x.matchAll(/<glyph([^>]*)\/>/g)) {
  const u = dec(m[1].match(/unicode="([^"]*)"/)?.[1] ?? ''), d = m[1].match(/\sd="([^"]*)"/)?.[1] ?? '', a = +m[1].match(/horiz-adv-x="([^"]*)"/)?.[1]; if (!keep.test(u)) continue;
  const S = []; let cx = 0, cy = 0; for (const t of d.matchAll(/([A-Za-z])([^A-Za-z]*)/g)) { const n = (t[2].match(/-?[\d.]+/g) ?? []).map(Number), c = t[1]; if (c === 'M') { for (let i = 0; i < n.length; i += 2) { if (!i) S.push([]); S.at(-1).push([cx = n[i], cy = n[i + 1]]); } } else if (c === 'L') for (let i = 0; i < n.length; i += 2) S.at(-1).push([cx = n[i], cy = n[i + 1]]); else if (c === 'C') for (let i = 0; i < n.length; i += 6) { for (let k = 1; k <= 6; k++) { const t = k / 6, q = 1 - t; S.at(-1).push([q ** 3 * cx + 3 * q * q * t * n[i] + 3 * q * t * t * n[i + 2] + t ** 3 * n[i + 4], q ** 3 * cy + 3 * q * q * t * n[i + 1] + 3 * q * t * t * n[i + 3] + t ** 3 * n[i + 5]]); } cx = n[i + 4]; cy = n[i + 5]; } else throw c; }
  out[u] = [Math.round(a), ...S.map((s) => s.map(([p, q]) => [Math.round(p), Math.round(q)]).flat())];
}
writeFileSync(process.argv[3] ?? 'src/cake/font.json', JSON.stringify(out)); console.log(Object.keys(out).length, JSON.stringify(out).length, JSON.stringify(out.a));
