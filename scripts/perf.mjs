// Frame times for a heavily decorated cake: node scripts/perf.mjs [throttle]
import { open, U, sleep, PHONE, DESK } from './lib.mjs';
const b = await open(); for (const [n, o, slow] of [['laptop', { ...DESK, deviceScaleFactor: 1.5 }, 1], ['phone, processor slowed 4x', { ...PHONE, deviceScaleFactor: 3 }, 4]]) {
  const p = await (await b.newContext(o)).newPage(); await p.goto(U + (process.argv[2] ?? 'cream-test.html?s=heavy')); await p.waitForFunction(() => window.st); if (slow > 1) await (await p.context().newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: slow }); await sleep(1500);
  console.log(n, await p.evaluate(async () => { st.spin = 20; st.wake(); const t = []; let l = performance.now(); for (let i = 0; i < 150; i++) { await new Promise(requestAnimationFrame); const n = performance.now(); t.push(n - l); l = n; } t.sort((a, b) => a - b); return { median: t[75].toFixed(1), slowest5: t[142].toFixed(1), triangles: st.renderer.info.render.triangles, calls: st.renderer.info.render.calls, ratio: st.ratio }; })); await p.close(); }
await b.close();
