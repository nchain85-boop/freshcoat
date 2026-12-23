// The live cake on the home page: a plain coat, two borders, and the visitor's own piping.
import { $, $$, on } from './ui.js'; import { Stage, ground, canDraw } from './cake/stage.js'; import { Cake } from './cake/cake.js'; import { Piper } from './piping.js'; import { startWith } from './designs.js';
export function start(first, sorry) {
  if (!canDraw()) return sorry(); const box = $('#stage'), st = new Stage($('canvas', box)), cake = new Cake(st), g = ground(5.05), base = [{ k: 'border', b: 'shells', at: 'foot', c: 0, w: 34, t: 0 }, { k: 'border', b: 'stars', at: 'rim', c: 0, w: 36, t: 0 }]; let own = [], coat = first, colour = 3; g.position.y = -0.51; st.scene.add(g);
  const design = () => ({ ...startWith(), coat, items: [...base, ...own] }), set = () => { cake.set(design()); st.shade = st.dirty = true; st.wake(); }; set();
  const frame = () => st.frame(4, cake.tall, 60, 0.4); st.onresize = frame; frame(); st.look({ az: 0, pol: 60 }, true);
  const piper = new Piper(st, cake, { tool: () => ({ mode: 'pipe', nozzle: 'star', colour, width: 27, wheel: false }), stroke: (items) => { own.push(...items); set(); $('#wipe').hidden = false; } });
  for (const c of $$('#dots .dot')) on(c, 'click', () => { colour = +c.dataset.c; for (const x of $$('#dots .dot')) x.setAttribute('aria-pressed', x === c); });
  on($('#wipe'), 'click', () => { own = []; set(); $('#wipe').hidden = true; $('#dots .dot').focus({ preventScroll: true }); });
  st.onlost = () => box.classList.remove('live'); requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add('live')));
  window.home = { st, cake, piper, coat: (c) => { coat = c; set(); }, design: () => ({ ...design(), len: cake.length }) }; window.st = st;
}
