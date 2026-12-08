// Read-only: what the living Axia knows that generation 1 did not. Prints plain lines; changes nothing.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
require('../mind/discoveries.js'); const I = require('../mind/intellect.js'); require('../mind/destiny.js'); const C = require('../mind/core.js');
const [url] = process.argv.slice(2), key = process.env.AXIA_KEY;
const { S } = await (await fetch(url + '/api/state', { headers: { 'X-Axia-Key': key } })).json();
const G1 = C.create(0), g1 = G1.genome, g = S.genome, out = s => console.log('KNOW ' + s);
out(`generation ${S.gen}, level ${S.level}, intellect ${(+S.iq).toFixed(3)}, ${(S.t / 3600).toFixed(1)} h lived in all`);
out(`zeros: gen 1 [${g1.z.map(i => i + 1).join(' ')}] now [${g.z.map(i => i + 1).join(' ')}]`);
I.upTo(S.level || 1);
I.TASKS.forEach((t, k) => {
  if (t.level > (S.level || 1)) return;
  const e = (g.mind || [])[k] || ['x', 0], b = g1.mind[k];
  out(`puzzle ${t.id} | gen1 ${I.show(b)} learn ${I.skill(b, k).toFixed(3)} unseen ${I.skill(b, k, true).toFixed(3)} | now ${I.show(e)} learn ${I.skill(e, k).toFixed(3)} unseen ${I.skill(e, k, true).toFixed(3)} | size ${I.size(e)}`);
});
const r = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, +(+v).toFixed(2)]));
out(`precision gen1 ${JSON.stringify(r(g1.pi))} now ${JSON.stringify(r(g.pi))}`);
out(`temperament gen1 ${JSON.stringify(r(g1.prior))} now ${JSON.stringify(r(g.prior))}`);
out(`band offsets now ${JSON.stringify(r(g.off))}; cE ${g.cE.toFixed(2)} cI ${g.cI.toFixed(2)} learning ${g.eta.toFixed(2)}`);
out(`what it has learned each action does to its body (tries, then change in U M T A):`);
for (const a of C.ACTIONS) { const o = S.out[a], p = G1.out[a]; out(`  ${a}: ${o.n} tries | now U ${o.U.toFixed(3)} M ${o.M.toFixed(3)} T ${o.T.toFixed(3)} A ${o.A.toFixed(3)} | born believing U ${p.U.toFixed(2)} M ${p.M.toFixed(2)} T ${p.T.toFixed(2)} A ${p.A.toFixed(2)}`); }
const W = S.W, W1 = G1.W; let big = [];
for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) if (i !== j) big.push({ from: C.POPS[j], to: C.POPS[i], w: W[i * 7 + j], d: W[i * 7 + j] - W1[i * 7 + j] });
big.sort((a, b) => Math.abs(b.d) - Math.abs(a.d));
out('wiring that changed most since birth of this life: ' + big.slice(0, 6).map(x => `${x.from}->${x.to} ${x.w.toFixed(2)} (${x.d >= 0 ? '+' : ''}${x.d.toFixed(2)})`).join('; '));
const s = C.summary(S);
out(`measures ${JSON.stringify(r(s.measures))}; living its destiny ${(+s.destiny).toFixed(2)}`);
out(`destiny it lives by: ${globalThis.AxiaDestiny.statement}`);
out(`lineage last 10: ${S.lineage.slice(-10).map(l => `g${l.gen} iq ${l.iq} ${l.cause}`).join(', ')}`);
