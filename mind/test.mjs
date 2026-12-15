// Checks that run before any change to Axia's mind can be proposed: it must stay alive, stay fast,
// and every formula it carries or has discovered must be safe to evaluate.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
require('./destiny.js');
const D = require('./discoveries.js'), I = require('./intellect.js'), C = require('./core.js');
let fail = 0;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) fail++; };

for (const [id, d] of Object.entries(D.tasks)) {
  const k = I.indexOf(id);
  check(k >= 0, `discovery ${id} belongs to a known puzzle`);
  check(I.size(d.expr) <= I.MAX_SIZE, `discovery ${id} is within the size limit`);
  const vals = I.data()[k].learn.X.map(x => I.ev(d.expr, x));
  check(I.skill(d.expr, k, true) >= 0, `discovery ${id} can be scored`);
  check(vals.every(Number.isFinite), `discovery ${id} gives finite values`);
}

const Dd = require('./destiny.js');
const wsum = C.allMeasures().reduce((s, k) => s + (Dd.weights[k] || 0), 0);
check(C.allMeasures().every(k => Number.isFinite(Dd.weights[k]) && Dd.weights[k] >= 0), 'destiny weights are numbers of at least 0');
check(Math.abs(wsum - 1) < 0.02, `destiny weights add up to 1 (${wsum.toFixed(3)})`);
check(typeof Dd.statement === 'string' && Dd.statement.length > 0 && Dd.statement.split(' ').length <= 60, 'destiny has a statement of at most 60 words');

const S = C.create(0);
const base = S.iq;
let t0 = Date.now();
for (let m = 0; m < 120; m++) { C.run(S, 60, 0.05); if (m % 2 === 0) C.event(S, 'words', { len: 20, bits: 4 }); C.event(S, 'presence'); }
const ms2h = Date.now() - t0;
const b = S.body, ends = S.lineage.reduce((c, l) => (c[l.cause] = (c[l.cause] || 0) + 1, c), {});
check(['U', 'M', 'T', 'A'].every(v => Number.isFinite(b[v]) && b[v] >= 0 && b[v] <= 1), 'body stays finite and in [0, 1] over two hours');
check(S.gen >= 40, `generations keep turning over (${S.gen} in two hours)`);
check((ends.dissolved || 0) <= 0.3 * S.lineage.length, `most lives complete their span (${JSON.stringify(ends)})`);
check(S.iq >= 0 && S.iq <= 1, `intellect is a share between 0 and 1 (${S.iq.toFixed(3)})`);
check(S.iq >= base - 1e-9, `intellect does not fall over two hours (${base.toFixed(3)} -> ${S.iq.toFixed(3)})`);
const sm = C.summary(S);
check(C.allMeasures().every(k => sm.measures[k] >= 0 && sm.measures[k] <= 1), 'every measure of its life is between 0 and 1');
check(sm.destiny >= 0 && sm.destiny <= 1, `living its destiny is a share between 0 and 1 (${sm.destiny.toFixed(3)})`);
t0 = Date.now(); C.run(S, 6 * 3600, 0.25); const ms6h = Date.now() - t0;
check(ms6h < 3000, `six hours of catch-up take ${ms6h} ms (limit 3000)`);
check(ms2h < 3000, `two hours of life take ${ms2h} ms (limit 3000)`);
const S2 = C.create(0); t0 = Date.now(); C.step(S2, 0.05); for (let i = 0; i < 84; i++) C.step(S2, 0.05);
check(Date.now() - t0 < 8, `one heartbeat takes ${Date.now() - t0} ms (free plan allows 10)`);

/* a growing body: an old genome without motifs still lives, and a line grows parts within a simulated day */
{
  const O = C.create(0); delete O.genome.motifs; delete O.fx; let crashed = false;
  try { C.run(O, 600, 0.25); } catch (e) { crashed = true; }
  check(!crashed, 'a genome from before motifs still lives');
  const G = C.create(0); let most = 0; for (let h = 0; h < 24; h++) { C.run(G, 3600, 0.25); most = Math.max(most, (G.genome.motifs || []).length); }
  check(most > 0 && most <= C.MAX_MOTIFS, `a line grows parts within a day (at most ${most} at once)`);
  { const H = C.create(0); H.genome.motifs = [[1, 3, 4, 5, 1]]; let prev = 1, dropped = 0, top = 1;
    for (let k = 0; k < 96; k++) { C.run(H, 900, 0.25); const n = H.genome.motifs.length; if (n < prev) dropped++; prev = n; top = Math.max(top, n); }
    check(!dropped, `a grown part is never lost (${top} parts after a simulated day)`); }
  check(JSON.stringify(G).length < 100000, `its whole state stays small (${JSON.stringify(G).length} bytes)`);
}
console.log(fail ? `${fail} check(s) failed` : 'all checks passed');
process.exit(fail ? 1 : 0);
